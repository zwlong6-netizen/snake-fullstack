/**
 * @file: /Users/zwl/Desktop/test2/js/common/Constants.js
 * @description: 业务与视听常量配置 (v1.2: 升级 Schema 1.2、昼夜主题及特殊道具枚举)
 */
export const SCHEMA_VERSION = '1.2';

export const STORAGE_KEYS = Object.freeze({
  PREFERENCES: 'snake_game_v1_preferences',
  LEADERBOARD: 'snake_game_v1_leaderboard',
  HIGHSCORE:   'snake_game_v1_highscore'
});

export const DEFAULT_PREFERENCES = Object.freeze({
  version: SCHEMA_VERSION,
  theme: 'day', // v1.2 默认推荐白天明亮模式
  difficulty: 'normal',
  soundEnabled: true,
  bgmEnabled: true,
  lastPlayerName: 'Player 1'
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
