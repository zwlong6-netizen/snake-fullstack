/**
 * @file: /Users/zwl/Desktop/test2/tests/storage.test.js
 * @description: 存储适配器与业务服务单元测试：数据持久化、JSON 解析异常容错、排行榜排序截断、防崩溃降级
 */
import { LocalStorageAdapter, STORAGE_KEYS, DEFAULT_PREFERENCES } from '../js/infrastructure/storage/LocalStorageAdapter.js';
import { InMemoryStorageAdapter } from '../js/infrastructure/storage/InMemoryStorageAdapter.js';
import { ScoreboardService } from '../js/application/ScoreboardService.js';
import { PreferenceService } from '../js/application/PreferenceService.js';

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

  // 2. LocalStorageAdapter 读写与默认值
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);

    // 偏好默认值
    const prefs = adapter.getPreferences();
    assert.strictEqual(prefs.theme, 'classic', '默认主题为 classic');
    assert.strictEqual(prefs.difficulty, 'normal', '默认难度为 normal');
    assert.strictEqual(prefs.soundEnabled, true, '默认开启声音');

    // 修改并保存偏好
    adapter.savePreferences({ theme: 'neon', soundEnabled: false });
    const updated = adapter.getPreferences();
    assert.strictEqual(updated.theme, 'neon', '保存后主题更新为 neon');
    assert.strictEqual(updated.soundEnabled, false, '保存后声音开关更新');
    assert.strictEqual(updated.difficulty, 'normal', '未覆盖字段保留默认值');

    // 最高分存取
    assert.strictEqual(adapter.getHighScore(), 0, '初始最高分为 0');
    adapter.saveHighScore(150);
    assert.strictEqual(adapter.getHighScore(), 150, '保存最高分 150 成功');

    // 排行榜初始为空
    assert.deepStrictEqual(adapter.getLeaderboard(), [], '初始排行榜为空');
  }

  // 3. LocalStorageAdapter 容错防御（JSON 损坏自愈）
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);

    // 模拟用户手动损坏 preferences JSON
    mock.setItem(STORAGE_KEYS.PREFERENCES, '{bad json syntax...');
    const safePrefs = adapter.getPreferences();
    assert.strictEqual(safePrefs.theme, DEFAULT_PREFERENCES.theme, 'JSON 损坏时自动自愈恢复默认值');

    // 模拟损坏 leaderboard JSON
    mock.setItem(STORAGE_KEYS.LEADERBOARD, 'not-an-array');
    const safeLb = adapter.getLeaderboard();
    assert.deepStrictEqual(safeLb, [], '排行榜数据格式异常时重置为空数组');
  }

  // 4. PreferenceService 偏好用例服务测试
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);
    const prefService = new PreferenceService(adapter);

    prefService.setTheme('retro');
    assert.strictEqual(prefService.theme, 'retro', '主题设置为 retro');

    prefService.setDifficulty('hard');
    assert.strictEqual(prefService.difficulty, 'hard', '难度设置为 hard');

    prefService.setLastPlayerName('GuanYu');
    assert.strictEqual(prefService.lastPlayerName, 'GuanYu', '保存上次昵称 GuanYu');
  }

  // 5. ScoreboardService 排行榜用例与 Top 10 排序截断测试
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);
    const sbService = new ScoreboardService(adapter);

    // 初始状态
    assert.strictEqual(sbService.highScore, 0, '初始最高分为 0');
    assert.strictEqual(sbService.isEligibleForLeaderboard(0), false, '0 分不可上榜');
    assert.strictEqual(sbService.isEligibleForLeaderboard(10), true, '正分在不足 10 条时均可上榜');

    // 填入 10 条记录
    for (let i = 1; i <= 10; i++) {
      sbService.submitRecord({
        playerName: `P${i}`,
        score: i * 20,
        difficulty: 'normal'
      });
    }

    assert.strictEqual(sbService.leaderboard.length, 10, '榜单满 10 条');
    assert.strictEqual(sbService.highScore, 200, '历史最高分同步为 200');
    assert.strictEqual(sbService.leaderboard[0].score, 200, '榜首得分为 200 (降序首位)');
    assert.strictEqual(sbService.leaderboard[9].score, 20, '榜尾得分为 20');

    // 入榜门槛测试：分数 15 不高于榜尾 20
    assert.strictEqual(sbService.isEligibleForLeaderboard(15), false, '低于榜尾得分不能入榜');
    assert.strictEqual(sbService.isEligibleForLeaderboard(50), true, '高于榜尾得分可以入榜');

    // 提交新记录挤掉榜尾
    const submitted = sbService.submitRecord({
      playerName: 'Hero',
      score: 110,
      difficulty: 'hard'
    });
    assert.strictEqual(submitted, true, '提交成功');
    assert.strictEqual(sbService.leaderboard.length, 10, '榜单保持截断为 10 条');
    // 检查第 10 名现得分（原 20 应已被挤出，现末尾应为 40）
    assert.strictEqual(sbService.leaderboard[9].score, 40, '原末位已被挤出');

    // 清空测试
    sbService.clear();
    assert.strictEqual(sbService.highScore, 0, '清空后最高分重置为 0');
    assert.strictEqual(sbService.leaderboard.length, 0, '清空后排行榜为空');
  }
}
