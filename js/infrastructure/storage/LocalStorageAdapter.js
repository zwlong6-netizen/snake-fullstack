/**
 * @file: /Users/zwl/Desktop/test2/js/infrastructure/storage/LocalStorageAdapter.js
 * @description: 本地存储适配器，具备 JSON 异常兜底、Schema 1.0->1.1->1.2->1.3 自动迁移与成就持久化
 */
import { InMemoryStorageAdapter } from './InMemoryStorageAdapter.js';
import { STORAGE_KEYS, DEFAULT_PREFERENCES, SCHEMA_VERSION, SKINS } from '../../common/Constants.js';

export { STORAGE_KEYS, DEFAULT_PREFERENCES };

export class LocalStorageAdapter {
  constructor(storageBackend = null) {
    this._memoryFallback = new InMemoryStorageAdapter();
    this._isFallbackActive = false;

    if (storageBackend) {
      this._backend = storageBackend;
    } else {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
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
      console.warn(`[LocalStorageAdapter] 读取 key=${key} 失败，降级读取`, e);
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
   * 读取偏好设置，并执行 Schema 1.0 / 1.1 / 1.2 -> 1.3 自动无损升级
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

      let upgraded = false;

      // 检查版本与字段完整性进行平滑升级
      if (parsed.version !== SCHEMA_VERSION) {
        parsed.version = SCHEMA_VERSION;
        upgraded = true;
      }

      // v1.1 增补 bgmEnabled
      if (typeof parsed.bgmEnabled === 'undefined') {
        parsed.bgmEnabled = true;
        upgraded = true;
      }

      // v1.2 主题合法性与映射 (day / night / classic / neon / retro)
      const validThemes = ['day', 'night', 'neon', 'classic', 'retro'];
      if (!validThemes.includes(parsed.theme)) {
        parsed.theme = 'day';
        upgraded = true;
      }

      // v1.3 穿墙模式支持
      if (typeof parsed.portalMode === 'undefined') {
        parsed.portalMode = false;
        upgraded = true;
      }

      // v1.3 个性化皮肤合法性校验与回退
      const validSkins = Object.values(SKINS);
      if (!validSkins.includes(parsed.skin)) {
        parsed.skin = SKINS.NEON;
        upgraded = true;
      }

      const merged = Object.assign({}, DEFAULT_PREFERENCES, parsed);
      if (upgraded) {
        this.savePreferences(merged); // 自动无损持久化回写
      }
      return merged;
    } catch (e) {
      console.warn('[LocalStorageAdapter] 用户偏好 JSON 损坏，已重置为默认值', e);
      this.savePreferences(DEFAULT_PREFERENCES);
      return { ...DEFAULT_PREFERENCES };
    }
  }

  savePreferences(prefs) {
    const safePrefs = Object.assign({}, DEFAULT_PREFERENCES, prefs, { version: SCHEMA_VERSION });
    this._safeSetRaw(STORAGE_KEYS.PREFERENCES, JSON.stringify(safePrefs));
  }

  getHighScore() {
    const raw = this._safeGetRaw(STORAGE_KEYS.HIGHSCORE);
    if (!raw) return 0;
    const val = parseInt(raw, 10);
    return isNaN(val) || val < 0 ? 0 : val;
  }

  saveHighScore(score) {
    const num = Math.max(0, Math.floor(Number(score) || 0));
    this._safeSetRaw(STORAGE_KEYS.HIGHSCORE, String(num));
  }

  getLeaderboard() {
    const raw = this._safeGetRaw(STORAGE_KEYS.LEADERBOARD);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed
        .filter(item => item && typeof item.score === 'number' && typeof item.playerName === 'string')
        .slice(0, 10);
    } catch (e) {
      console.warn('[LocalStorageAdapter] 排行榜 JSON 损坏，重置为空列表', e);
      this.saveLeaderboard([]);
      return [];
    }
  }

  saveLeaderboard(list) {
    if (!Array.isArray(list)) list = [];
    const validTop10 = list.slice(0, 10);
    this._safeSetRaw(STORAGE_KEYS.LEADERBOARD, JSON.stringify(validTop10));
  }

  clearLeaderboard() {
    this._safeRemoveRaw(STORAGE_KEYS.LEADERBOARD);
    this._safeSetRaw(STORAGE_KEYS.HIGHSCORE, '0');
  }

  /**
   * v1.3: 读取成就列表 (已解锁成就 id 数组)
   * @returns {Array<string>}
   */
  getAchievements() {
    const raw = this._safeGetRaw(STORAGE_KEYS.ACHIEVEMENTS);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(id => typeof id === 'string') : [];
    } catch (e) {
      return [];
    }
  }

  /**
   * v1.3: 持久化保存成就列表
   * @param {Array<string>} list 
   */
  saveAchievements(list) {
    if (!Array.isArray(list)) list = [];
    this._safeSetRaw(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(list));
  }
}
