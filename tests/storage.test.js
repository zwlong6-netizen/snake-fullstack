/**
 * @file: /Users/zwl/Desktop/test2/tests/storage.test.js
 * @description: 存储适配器与应用服务单元测试 (v1.2: 增补 Schema 1.0/1.1->1.2 自动无损升级、昼夜主题切换持久化)
 */
import { LocalStorageAdapter, STORAGE_KEYS, DEFAULT_PREFERENCES } from '../js/infrastructure/storage/LocalStorageAdapter.js';
import { InMemoryStorageAdapter } from '../js/infrastructure/storage/InMemoryStorageAdapter.js';
import { ScoreboardService } from '../js/application/ScoreboardService.js';
import { PreferenceService } from '../js/application/PreferenceService.js';
import { SCHEMA_VERSION } from '../js/common/Constants.js';

class MockStorageBackend {
  constructor() {
    this.map = new Map();
  }
  getItem(k) {
    return this.map.has(k) ? this.map.get(k) : null;
  }
  setItem(k, v) {
    this.map.set(k, String(v));
  }
  removeItem(k) {
    this.map.delete(k);
  }
  clear() {
    this.map.clear();
  }
}

export async function runStorageTests(assert) {
  // 1. InMemoryStorageAdapter 基础契约
  {
    const mem = new InMemoryStorageAdapter();
    mem.setItem('k1', 'val1');
    assert.strictEqual(mem.getItem('k1'), 'val1', '内存存储读写正常');
    mem.removeItem('k1');
    assert.strictEqual(mem.getItem('k1'), null, '移除后返回 null');
  }

  // 2. LocalStorageAdapter 读写与默认值 (v1.2)
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);

    const prefs = adapter.getPreferences();
    assert.strictEqual(prefs.version, SCHEMA_VERSION, `版本为 ${SCHEMA_VERSION}`);
    assert.strictEqual(prefs.theme, 'day', 'v1.2 默认推荐主题为 day');
    assert.strictEqual(prefs.difficulty, 'normal', '默认难度为 normal');
    assert.strictEqual(prefs.soundEnabled, true, '默认开启声音');
    assert.strictEqual(prefs.bgmEnabled, true, '默认开启 BGM');

    adapter.savePreferences({ theme: 'night', bgmEnabled: false });
    const updated = adapter.getPreferences();
    assert.strictEqual(updated.theme, 'night', '保存后主题更新为 night');
    assert.strictEqual(updated.bgmEnabled, false, '保存后 BGM 开关更新');
    assert.strictEqual(updated.soundEnabled, true, '未覆盖字段保留原值');

    assert.strictEqual(adapter.getHighScore(), 0, '初始最高分为 0');
    adapter.saveHighScore(150);
    assert.strictEqual(adapter.getHighScore(), 150, '保存最高分 150 成功');

    assert.deepStrictEqual(adapter.getLeaderboard(), [], '初始排行榜为空');
  }

  // 3. Schema 1.0 -> 1.2 自动无损平滑迁移测试
  {
    const mock = new MockStorageBackend();
    const oldV1Prefs = {
      version: '1.0',
      theme: 'classic',
      difficulty: 'hard',
      soundEnabled: false,
      lastPlayerName: 'OldHero'
    };
    mock.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(oldV1Prefs));

    const adapter = new LocalStorageAdapter(mock);
    const upgradedPrefs = adapter.getPreferences();

    assert.strictEqual(upgradedPrefs.version, '1.2', '旧版 1.0 自动升级至 1.2');
    assert.strictEqual(upgradedPrefs.bgmEnabled, true, '自动补齐 bgmEnabled');
    assert.strictEqual(upgradedPrefs.theme, 'classic', '保留旧版用户的主题偏好');
    assert.strictEqual(upgradedPrefs.difficulty, 'hard', '保留旧版用户的难度设置');
    assert.strictEqual(upgradedPrefs.lastPlayerName, 'OldHero', '保留旧版历史昵称');

    const rawSaved = JSON.parse(mock.getItem(STORAGE_KEYS.PREFERENCES));
    assert.strictEqual(rawSaved.version, '1.2', '持久化物理回写为 1.2');
  }

  // 4. Schema 1.1 -> 1.2 自动无损平滑迁移测试
  {
    const mock = new MockStorageBackend();
    const oldV11Prefs = {
      version: '1.1',
      theme: 'neon',
      difficulty: 'normal',
      soundEnabled: true,
      bgmEnabled: false,
      lastPlayerName: 'V11Hero'
    };
    mock.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(oldV11Prefs));

    const adapter = new LocalStorageAdapter(mock);
    const upgradedPrefs = adapter.getPreferences();

    assert.strictEqual(upgradedPrefs.version, '1.2', '旧版 1.1 自动升级至 1.2');
    assert.strictEqual(upgradedPrefs.bgmEnabled, false, '保留用户既有 BGM 静音偏好');
    assert.strictEqual(upgradedPrefs.theme, 'neon', '保留 neon 风格');
  }

  // 5. LocalStorageAdapter 容错防御（JSON 损坏自愈）
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);

    mock.setItem(STORAGE_KEYS.PREFERENCES, '{bad json syntax...');
    const safePrefs = adapter.getPreferences();
    assert.strictEqual(safePrefs.theme, DEFAULT_PREFERENCES.theme, 'JSON 损坏时自动自愈恢复默认值');

    mock.setItem(STORAGE_KEYS.LEADERBOARD, 'not-an-array');
    const safeLb = adapter.getLeaderboard();
    assert.deepStrictEqual(safeLb, [], '排行榜数据格式异常时重置为空数组');
  }

  // 6. PreferenceService 昼夜模式与 BGM 切换测试 (v1.2)
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);
    const prefService = new PreferenceService(adapter);

    assert.strictEqual(prefService.theme, 'day', '初始主题为 day');
    const toggledToNight = prefService.toggleDayNight();
    assert.strictEqual(toggledToNight, 'night', '昼夜切换返回 night');
    assert.strictEqual(prefService.theme, 'night', '主题更新为 night');

    const toggledToDay = prefService.toggleDayNight();
    assert.strictEqual(toggledToDay, 'day', '再次切换返回 day');
    assert.strictEqual(prefService.theme, 'day', '主题更新回 day');

    prefService.setBgmEnabled(false);
    assert.strictEqual(prefService.bgmEnabled, false, '成功关闭 BGM');
  }

  // 7. ScoreboardService 排行榜用例与 Top 10 排序截断测试
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);
    const sbService = new ScoreboardService(adapter);

    for (let i = 1; i <= 10; i++) {
      sbService.submitRecord({
        playerName: `P${i}`,
        score: i * 20,
        difficulty: 'normal'
      });
    }

    assert.strictEqual(sbService.leaderboard.length, 10, '榜单满 10 条');
    assert.strictEqual(sbService.highScore, 200, '历史最高分同步为 200');

    sbService.submitRecord({
      playerName: 'Hero',
      score: 110,
      difficulty: 'hard'
    });
    assert.strictEqual(sbService.leaderboard.length, 10, '榜单保持截断为 10 条');
    assert.strictEqual(sbService.leaderboard[9].score, 40, '原末位已被挤出');

    sbService.clear();
    assert.strictEqual(sbService.highScore, 0, '清空后最高分重置为 0');
    assert.strictEqual(sbService.leaderboard.length, 0, '清空后排行榜为空');
  }
}
