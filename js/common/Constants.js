/**
 * @file: /Users/zwl/Desktop/test2/js/common/Constants.js
 * @description: 业务与视听常量配置 (v1.3: 升级 Schema 1.3、穿墙模式、连击 Combo、4款皮肤、里程碑成就)
 */
export const SCHEMA_VERSION = '1.3';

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
