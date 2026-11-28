/**
 * @file: /Users/zwl/Desktop/test2/js/common/Constants.js
 * @description: 业务与视听常量配置 (v2.0: 升级 Schema 2.0、Roguelike 肉鸽技能词条与等级阈值)
 */
export const SCHEMA_VERSION = '2.0';

export const STORAGE_KEYS = Object.freeze({
  PREFERENCES: 'snake_game_v1_preferences',
  LEADERBOARD: 'snake_game_v1_leaderboard',
  HIGHSCORE:   'snake_game_v1_highscore',
  ACHIEVEMENTS: 'snake_game_v1_achievements'
});

export const SKINS = Object.freeze({
  NEON: 'neon',         // 赛博霓虹 (高光漫反射)
  RAINBOW: 'rainbow',   // 七彩彩虹 (光谱滚动渐变)
  MECHA: 'mecha',       // 机甲重炮 (硬朗切角双色装甲与红眼)
  GHOST: 'ghost'        // 虚空幽灵 (半透明呼吸与浅蓝空洞)
});

/**
 * Roguelike 战术技能定义池
 */
export const ROGUELIKE_SKILLS = Object.freeze({
  MAGNET: {
    id: 'magnet_aura',
    name: '磁力领域',
    icon: '🧲',
    type: 'PASSIVE',
    tag: '被动增益',
    desc: '展开范围 2 格的引力力场，自动吸附拾取周围食物与道具'
  },
  SHIELD: {
    id: 'energy_shield',
    name: '能量护盾',
    icon: '🛡️',
    type: 'PASSIVE',
    tag: '生存保命',
    desc: '获得 1 层能量护盾抵挡致命撞击，碎盾触发 1 秒无敌与冲击波'
  },
  PHASE: {
    id: 'phase_shift',
    name: '相位折跃',
    icon: '👻',
    type: 'ACTIVE',
    tag: '主动战术',
    desc: '按 [空格] 激活 1.5 秒虚化冲刺，无视身体自咬阻挡 (冷却 15s)'
  },
  MIDAS: {
    id: 'midas_touch',
    name: '点石成金',
    icon: '💎',
    type: 'PASSIVE',
    tag: '财富收益',
    desc: '高维炼金共振，特殊道具与高分金苹果生成概率提升 200%'
  },
  OVERCLOCK: {
    id: 'overclock',
    name: '超频充能',
    icon: '⚡',
    type: 'PASSIVE',
    tag: '得分爆发',
    desc: '每次进食后触发 5 步超频状态，期间全量步进得分额外 +50%'
  }
});

/**
 * 等级经验阶梯配置 (Lv.1 -> Lv.10)
 */
export const LEVEL_EXP_TABLE = Object.freeze([
  0,    // Lv.1 初始
  30,   // Lv.1 -> Lv.2
  70,   // Lv.2 -> Lv.3
  120,  // Lv.3 -> Lv.4
  180,  // Lv.4 -> Lv.5
  250,  // Lv.5 -> Lv.6
  330,  // Lv.6 -> Lv.7
  420,  // Lv.7 -> Lv.8
  520,  // Lv.8 -> Lv.9
  650   // Lv.9 -> Lv.10 (Max)
]);

export const ACHIEVEMENTS_DEF = Object.freeze({
  first_blood: {
    id: 'first_blood',
    name: '初出茅庐',
    desc: '单局首次吃到任意食物',
    icon: '🍎'
  },
  combo_master: {
    id: 'combo_master',
    name: '连击大师',
    desc: '单局内达成 4 连击及以上 FEVER 狂热模式',
    icon: '🔥'
  },
  portal_traveler: {
    id: 'portal_traveler',
    name: '量子行者',
    desc: '在穿墙模式下单局穿越网格边缘达到 5 次',
    icon: '🌀'
  },
  thousand_club: {
    id: 'thousand_club',
    name: '千分王者',
    desc: '单局累计总得分突破 1000 分',
    icon: '👑'
  },
  slender_snake: {
    id: 'slender_snake',
    name: '极速蜕变',
    desc: '单局身体长度突破 15 节',
    icon: '🐍'
  },
  golden_fever: {
    id: 'golden_fever',
    name: '点石成金',
    desc: '单局成功捕获限时金苹果',
    icon: '⭐'
  },
  // v2.0 肉鸽专属成就
  rogue_survivor: {
    id: 'rogue_survivor',
    name: '绝境生还',
    desc: '单局成功触发 1 次护盾碎裂免死或相位折跃避险',
    icon: '🛡️'
  },
  deck_master: {
    id: 'deck_master',
    name: '战术大师',
    desc: '单局内等级达到 Lv.4 并解锁 3 项作战技能',
    icon: '🃏'
  }
});

export const DEFAULT_PREFERENCES = Object.freeze({
  version: SCHEMA_VERSION,
  theme: 'day', // 默认推荐白天明亮模式
  difficulty: 'normal',
  soundEnabled: true,
  bgmEnabled: true,
  lastPlayerName: 'Player 1',
  portalMode: false, // 穿墙环形模式
  skin: SKINS.NEON   // 个性化蛇身皮肤
});

export const TICK_INTERVAL_MS = Object.freeze({
  easy: 180,
  normal: 120,
  hard: 75
});

/**
 * 食物与道具类型枚举
 */
export const FoodType = Object.freeze({
  APPLE: 'apple',         // 普通红苹果 (常驻, +1节, 标准分)
  GOLDEN: 'golden',       // 金苹果 (限时 80 ticks, +1节, 3倍分)
  SPEED_UP: 'speed_up',   // 烈火加速果 (常驻, +1节, 移速+35% 持续40 ticks)
  SLOW_DOWN: 'slow_down', // 寒冰减速果 (常驻, +1节, 移速-35% 持续40 ticks)
  SHRINK: 'shrink'        // 缩身剪刀果 (常驻, 身长减3节保底3, 标准分)
});
