/**
 * @file: /Users/zwl/Desktop/test2/tests/storage.test.js
 * @description: 存储适配器与应用服务单元测试 (v1.3: Schema 1.0/1.1/1.2->1.3 自动无损升级、成就服务契约)
 */
import { LocalStorageAdapter, STORAGE_KEYS, DEFAULT_PREFERENCES } from '../js/infrastructure/storage/LocalStorageAdapter.js';
import { InMemoryStorageAdapter } from '../js/infrastructure/storage/InMemoryStorageAdapter.js';
import { ScoreboardService } from '../js/application/ScoreboardService.js';
import { PreferenceService } from '../js/application/PreferenceService.js';
import { AchievementService } from '../js/application/AchievementService.js';
import { SCHEMA_VERSION, SKINS } from '../js/common/Constants.js';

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

  // 2. LocalStorageAdapter 读写与默认值 (v1.3)
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);

    const prefs = adapter.getPreferences();
    assert.strictEqual(prefs.version, SCHEMA_VERSION, `版本为 ${SCHEMA_VERSION}`);
    assert.strictEqual(prefs.theme, 'day', 'v1.3 默认推荐主题为 day');
    assert.strictEqual(prefs.difficulty, 'normal', '默认难度为 normal');
    assert.strictEqual(prefs.soundEnabled, true, '默认开启声音');
    assert.strictEqual(prefs.bgmEnabled, true, '默认开启 BGM');
    assert.strictEqual(prefs.portalMode, false, '默认关闭穿墙模式');
    assert.strictEqual(prefs.skin, SKINS.NEON, '默认皮肤为 neon');

    adapter.savePreferences({ theme: 'night', bgmEnabled: false, portalMode: true, skin: SKINS.RAINBOW });
    const updated = adapter.getPreferences();
    assert.strictEqual(updated.theme, 'night', '保存后主题更新为 night');
    assert.strictEqual(updated.bgmEnabled, false, '保存后 BGM 开关更新');
    assert.strictEqual(updated.portalMode, true, '保存后穿墙模式更新');
    assert.strictEqual(updated.skin, SKINS.RAINBOW, '保存后皮肤更新为 rainbow');
    assert.strictEqual(updated.soundEnabled, true, '未覆盖字段保留原值');

    // 最高分与排行榜基础
    assert.strictEqual(adapter.getHighScore(), 0, '初始最高分为 0');
    adapter.saveHighScore(150);
    assert.strictEqual(adapter.getHighScore(), 150, '保存最高分 150 成功');

    assert.deepStrictEqual(adapter.getLeaderboard(), [], '初始排行榜为空');
  }

  // 3. Schema 自动无损平滑升级 (1.0 -> 1.3 & 1.1 -> 1.3 & 1.2 -> 1.3)
  {
    const mock = new MockStorageBackend();
    // 模拟远古 1.0 数据
    mock.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify({
      version: '1.0',
      theme: 'retro',
      difficulty: 'hard',
      soundEnabled: false,
      lastPlayerName: 'Veteran'
    }));

    const adapter = new LocalStorageAdapter(mock);
    const upgraded = adapter.getPreferences();

    assert.strictEqual(upgraded.version, '2.0', '旧版 1.0 自动升级至 2.0');
    assert.strictEqual(upgraded.bgmEnabled, true, '自动补齐 bgmEnabled');
    assert.strictEqual(upgraded.portalMode, false, '自动补齐 portalMode');
    assert.strictEqual(upgraded.skin, SKINS.NEON, '自动补齐默认皮肤 neon');
    assert.strictEqual(upgraded.theme, 'retro', '保留旧版用户的主题偏好');
    assert.strictEqual(upgraded.difficulty, 'hard', '保留旧版用户的难度设置');
    assert.strictEqual(upgraded.lastPlayerName, 'Veteran', '保留旧版历史昵称');

    // 检查持久化回写
    const rawStored = JSON.parse(mock.getItem(STORAGE_KEYS.PREFERENCES));
    assert.strictEqual(rawStored.version, '2.0', '持久化物理回写为 2.0');

    // 模拟 1.2 数据无损升级
    mock.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify({
      version: '1.2',
      theme: 'night',
      difficulty: 'easy',
      soundEnabled: true,
      bgmEnabled: false,
      lastPlayerName: 'Pro'
    }));
    const upgraded12 = adapter.getPreferences();
    assert.strictEqual(upgraded12.version, '2.0', '旧版 1.2 自动升级至 2.0');
    assert.strictEqual(upgraded12.bgmEnabled, false, '保留用户既有 BGM 静音偏好');
    assert.strictEqual(upgraded12.portalMode, false, '补齐 portalMode');
    assert.strictEqual(upgraded12.skin, SKINS.NEON, '补齐 skin');

    // 模拟 1.3 数据升级至 2.0
    mock.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify({
      version: '1.3',
      theme: 'night',
      difficulty: 'normal',
      soundEnabled: true,
      bgmEnabled: true,
      portalMode: true,
      skin: SKINS.GHOST,
      lastPlayerName: 'RogueOne'
    }));
    const upgraded13 = adapter.getPreferences();
    assert.strictEqual(upgraded13.version, '2.0', '旧版 1.3 自动升级至 2.0');
    assert.strictEqual(upgraded13.portalMode, true, '保留 1.3 的 portalMode');
    assert.strictEqual(upgraded13.skin, SKINS.GHOST, '保留 1.3 的 skin 偏好');

  }

  // 4. 容错兜底与格式自愈
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);

    // 4.1 写入损坏的 JSON
    mock.setItem(STORAGE_KEYS.PREFERENCES, '{invalid_json}');
    const fallbackPrefs = adapter.getPreferences();
    assert.strictEqual(fallbackPrefs.version, '2.0', 'JSON 损坏时自动自愈恢复默认值');

    // 4.2 排行榜写入非法数据
    mock.setItem(STORAGE_KEYS.LEADERBOARD, 'not-an-array');
    const fallbackList = adapter.getLeaderboard();
    assert.deepStrictEqual(fallbackList, [], '排行榜数据格式异常时重置为空数组');
  }

  // 5. PreferenceService 用例服务与皮肤/穿墙支持
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);
    const prefService = new PreferenceService(adapter);

    assert.strictEqual(prefService.theme, 'day', '初始主题为 day');
    assert.strictEqual(prefService.portalMode, false, '初始穿墙为 false');
    assert.strictEqual(prefService.skin, SKINS.NEON, '初始皮肤为 neon');

    // 切换穿墙
    prefService.setPortalMode(true);
    assert.strictEqual(prefService.portalMode, true, '成功启用穿墙模式');

    // 切换皮肤
    prefService.setSkin(SKINS.MECHA);
    assert.strictEqual(prefService.skin, SKINS.MECHA, '成功切换机甲皮肤');

    // 非法皮肤拒绝
    prefService.setSkin('alien_skin');
    assert.strictEqual(prefService.skin, SKINS.MECHA, '非法皮肤名称被忽略');

    // 昼夜切换
    const toggled = prefService.toggleDayNight();
    assert.strictEqual(toggled, 'night', '昼夜切换返回 night');
    assert.strictEqual(prefService.theme, 'night', '主题更新为 night');
  }

  // 6. AchievementService 离线成就服务测试
  {
    const mock = new MockStorageBackend();
    const adapter = new LocalStorageAdapter(mock);
    const achService = new AchievementService(adapter);

    const all = achService.getAllAchievements();
    assert.strictEqual(all.length, 8, '系统注册 8 项里程碑成就 (含2项Roguelike成就)');
    assert.strictEqual(achService.isUnlocked('first_blood'), false, '初始未解锁');

    // 首次解锁
    const unlockedFirst = achService.unlock('first_blood');
    assert.ok(unlockedFirst, '首次达成解锁返回 true');
    assert.strictEqual(achService.isUnlocked('first_blood'), true, '状态变为已解锁');

    // 重复解锁幂等
    const unlockedAgain = achService.unlock('first_blood');
    assert.strictEqual(unlockedAgain, false, '重复解锁幂等返回 false');

    // 检查持久化
    const savedAch = adapter.getAchievements();
    assert.ok(savedAch.includes('first_blood'), '成就成功持久化至存储适配器');

    // 基于 Session 状态自动判定成就
    const mockSession = {
      totalFoodEaten: 2,
      comboCount: 4,
      maxComboInSession: 4,
      portalMode: true,
      teleportCount: 6,
      score: 1200,
      goldenEaten: 1,
      snake: { length: 16 }
    };

    const newlyUnlocked = achService.checkSessionAchievements(mockSession);
    assert.ok(newlyUnlocked.includes('combo_master'), '达成连击大师');
    assert.ok(newlyUnlocked.includes('portal_traveler'), '达成量子行者');
    assert.ok(newlyUnlocked.includes('thousand_club'), '达成千分王者');
    assert.ok(newlyUnlocked.includes('slender_snake'), '达成极速蜕变');
    assert.ok(newlyUnlocked.includes('golden_fever'), '达成点石成金');
    assert.strictEqual(achService.unlockedIds.length, 6, '全部 6 项成就全部达成');
  }
}
