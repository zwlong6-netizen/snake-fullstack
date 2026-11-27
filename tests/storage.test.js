/**
 * @file: /Users/zwl/Desktop/test2/tests/storage.test.js
 * @description: 存储适配器与应用服务单元测试 (v1.1: 增补 Schema 1.0->1.1 自动迁移、bgmEnabled 字段兼容)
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

  // 2. LocalStorageAdapter 读写与默认值 (v1.1)
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);

    // 偏好默认值
    const prefs = adapter.getPreferences();
    assert.strictEqual(prefs.version, SCHEMA_VERSION, `版本为 ${SCHEMA_VERSION}`);
    assert.strictEqual(prefs.theme, 'neon', 'v1.1 默认推荐主题为 neon');
    assert.strictEqual(prefs.difficulty, 'normal', '默认难度为 normal');
    assert.strictEqual(prefs.soundEnabled, true, '默认开启声音');
    assert.strictEqual(prefs.bgmEnabled, true, 'v1.1 默认开启 BGM');

    // 修改并保存偏好
    adapter.savePreferences({ theme: 'classic', bgmEnabled: false });
    const updated = adapter.getPreferences();
    assert.strictEqual(updated.theme, 'classic', '保存后主题更新为 classic');
    assert.strictEqual(updated.bgmEnabled, false, '保存后 BGM 开关更新');
    assert.strictEqual(updated.soundEnabled, true, '未覆盖字段保留原值');

    // 最高分存取
    assert.strictEqual(adapter.getHighScore(), 0, '初始最高分为 0');
    adapter.saveHighScore(150);
    assert.strictEqual(adapter.getHighScore(), 150, '保存最高分 150 成功');

    // 排行榜初始为空
    assert.deepStrictEqual(adapter.getLeaderboard(), [], '初始排行榜为空');
  }

  // 3. Schema 1.0 -> 1.1 自动迁移与无损回写测试 (重点！)
  {
    const mock = new MockStorageBackend();
    // 注入一份旧版 v1.0 的本地存储数据 (无 bgmEnabled, version='1.0')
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

    assert.strictEqual(upgradedPrefs.version, '1.1', '版本号自动平滑升级至 1.1');
    assert.strictEqual(upgradedPrefs.bgmEnabled, true, '自动补齐 bgmEnabled 属性并默认开启');
    assert.strictEqual(upgradedPrefs.theme, 'classic', '保留旧版用户的主题偏好');
    assert.strictEqual(upgradedPrefs.difficulty, 'hard', '保留旧版用户的难度设置');
    assert.strictEqual(upgradedPrefs.lastPlayerName, 'OldHero', '保留旧版历史昵称');

    // 检查持久化物理回写
    const rawSaved = JSON.parse(mock.getItem(STORAGE_KEYS.PREFERENCES));
    assert.strictEqual(rawSaved.version, '1.1', '升级后已自动持久化回写至存储介质');
    assert.strictEqual(rawSaved.bgmEnabled, true, '物理介质中包含 bgmEnabled');
  }

  // 4. LocalStorageAdapter 容错防御（JSON 损坏自愈）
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

  // 5. PreferenceService 偏好用例服务 (BGM 操作)
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);
    const prefService = new PreferenceService(adapter);

    assert.strictEqual(prefService.bgmEnabled, true, '初始 BGM 状态为 true');
    prefService.setBgmEnabled(false);
    assert.strictEqual(prefService.bgmEnabled, false, '成功关闭 BGM');

    prefService.setTheme('retro');
    assert.strictEqual(prefService.theme, 'retro', '主题设置为 retro');

    prefService.setLastPlayerName('GuanYu');
    assert.strictEqual(prefService.lastPlayerName, 'GuanYu', '保存上次昵称 GuanYu');
  }

  // 6. ScoreboardService 排行榜用例与 Top 10 排序截断测试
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

    // 提交新记录挤掉榜尾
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
