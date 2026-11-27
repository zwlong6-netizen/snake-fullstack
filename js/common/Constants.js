/**
 * @file: /Users/zwl/Desktop/test2/js/common/Constants.js
 * @description: 业务与视听常量配置 (v1.1)
 */
export const SCHEMA_VERSION = '1.1';

export const STORAGE_KEYS = Object.freeze({
  PREFERENCES: 'snake_game_v1_preferences',
  LEADERBOARD: 'snake_game_v1_leaderboard',
  HIGHSCORE:   'snake_game_v1_highscore'
});

export const DEFAULT_PREFERENCES = Object.freeze({
  version: SCHEMA_VERSION,
  theme: 'neon', // v1.1 默认推荐赛博霓虹
  difficulty: 'normal',
  soundEnabled: true,
  bgmEnabled: true, // v1.1 增补
  lastPlayerName: 'Player 1'
});

export const TICK_INTERVAL_MS = Object.freeze({
  easy: 180,
  normal: 120,
  hard: 75
});
