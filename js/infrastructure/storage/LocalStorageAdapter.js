/**
 * @file: /Users/zwl/Desktop/test2/js/infrastructure/storage/LocalStorageAdapter.js
 * @description: 本地存储适配器，具备 JSON 异常兜底、Schema 结构防御合并及降级保护
 */
import { InMemoryStorageAdapter } from './InMemoryStorageAdapter.js';

export const STORAGE_KEYS = Object.freeze({
  PREFERENCES: 'snake_game_v1_preferences',
  LEADERBOARD: 'snake_game_v1_leaderboard',
  HIGHSCORE:   'snake_game_v1_highscore'
});

export const DEFAULT_PREFERENCES = Object.freeze({
  version: '1.0',
  theme: 'classic',
  difficulty: 'normal',
  soundEnabled: true,
  lastPlayerName: 'Player 1'
});

export class LocalStorageAdapter {
  /**
   * @param {Object} [storageBackend] 默认为全局 localStorage，可注入测试 mock
   */
  constructor(storageBackend = null) {
    this._memoryFallback = new InMemoryStorageAdapter();
    this._isFallbackActive = false;

    if (storageBackend) {
      this._backend = storageBackend;
    } else {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          // 连通性测试，探测 Safari 无痕模式或配额限制
          const testKey = '__storage_probe__';
          window.localStorage.setItem(testKey, '1');
          window.localStorage.removeItem(testKey);
          this._backend = window.localStorage;
        } else {
          this._backend = this._memoryFallback;
          this._isFallbackActive = true;
        }
      } catch (e) {
        console.warn('[LocalStorageAdapter] localStorage 不可用，降级为内存存储模式', e);
        this._backend = this._memoryFallback;
        this._isFallbackActive = true;
      }
    }
  }

  get isFallbackActive() {
    return this._isFallbackActive;
  }

  _safeGetRaw(key) {
    try {
      return this._backend.getItem(key);
    } catch (e) {
      console.warn(`[LocalStorageAdapter] 读取 key=${key} 失败，尝试降级读取`, e);
      return this._memoryFallback.getItem(key);
    }
  }

  _safeSetRaw(key, value) {
    try {
      this._backend.setItem(key, value);
    } catch (e) {
      console.warn(`[LocalStorageAdapter] 写入 key=${key} 失败，降级至内存存储`, e);
      this._isFallbackActive = true;
      this._memoryFallback.setItem(key, value);
    }
  }

  _safeRemoveRaw(key) {
    try {
      this._backend.removeItem(key);
    } catch (e) {
      this._memoryFallback.removeItem(key);
    }
  }

  /**
   * 读取偏好设置并校验防御合并
   * @returns {Object}
   */
  getPreferences() {
    const raw = this._safeGetRaw(STORAGE_KEYS.PREFERENCES);
    if (!raw) {
      return { ...DEFAULT_PREFERENCES };
    }
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null) {
        return { ...DEFAULT_PREFERENCES };
      }
      return Object.assign({}, DEFAULT_PREFERENCES, parsed);
    } catch (e) {
      console.warn('[LocalStorageAdapter] 用户偏好 JSON 损坏，已重置为默认值', e);
      this.savePreferences(DEFAULT_PREFERENCES);
      return { ...DEFAULT_PREFERENCES };
    }
  }

  /**
   * 保存偏好设置
   * @param {Object} prefs 
   */
  savePreferences(prefs) {
    const safePrefs = Object.assign({}, DEFAULT_PREFERENCES, prefs);
    this._safeSetRaw(STORAGE_KEYS.PREFERENCES, JSON.stringify(safePrefs));
  }

  /**
   * 读取历史最高分
   * @returns {number}
   */
  getHighScore() {
    const raw = this._safeGetRaw(STORAGE_KEYS.HIGHSCORE);
    if (!raw) return 0;
    const val = parseInt(raw, 10);
    return isNaN(val) || val < 0 ? 0 : val;
  }

  /**
   * 保存历史最高分
   * @param {number} score 
   */
  saveHighScore(score) {
    const num = Math.max(0, Math.floor(Number(score) || 0));
    this._safeSetRaw(STORAGE_KEYS.HIGHSCORE, String(num));
  }

  /**
   * 读取排行榜数据（Top 10）
   * @returns {Array}
   */
  getLeaderboard() {
    const raw = this._safeGetRaw(STORAGE_KEYS.LEADERBOARD);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      // 数据条目校验与过滤
      return parsed
        .filter(item => item && typeof item.score === 'number' && typeof item.playerName === 'string')
        .slice(0, 10);
    } catch (e) {
      console.warn('[LocalStorageAdapter] 排行榜 JSON 损坏，重置为空列表', e);
      this.saveLeaderboard([]);
      return [];
    }
  }

  /**
   * 保存排行榜（最多 10 条）
   * @param {Array} list 
   */
  saveLeaderboard(list) {
    if (!Array.isArray(list)) list = [];
    const validTop10 = list.slice(0, 10);
    this._safeSetRaw(STORAGE_KEYS.LEADERBOARD, JSON.stringify(validTop10));
  }

  /**
   * 清空排行榜数据并重置最高分
   */
  clearLeaderboard() {
    this._safeRemoveRaw(STORAGE_KEYS.LEADERBOARD);
    this._safeSetRaw(STORAGE_KEYS.HIGHSCORE, '0');
  }
}
