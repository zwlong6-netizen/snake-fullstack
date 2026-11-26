/**
 * @file: /Users/zwl/Desktop/test2/js/application/PreferenceService.js
 * @description: 用户偏好用例服务，负责主题、难度、音效等设置的获取与变更
 */
export class PreferenceService {
  /**
   * @param {Object} storageAdapter
   */
  constructor(storageAdapter) {
    this._storage = storageAdapter;
    this._preferences = this._storage.getPreferences();
  }

  getPreferences() {
    return { ...this._preferences };
  }

  get theme() {
    return this._preferences.theme || 'classic';
  }

  get difficulty() {
    return this._preferences.difficulty || 'normal';
  }

  get soundEnabled() {
    return this._preferences.soundEnabled !== false;
  }

  get lastPlayerName() {
    return this._preferences.lastPlayerName || 'Player 1';
  }

  /**
   * 更新主题
   * @param {'classic'|'neon'|'retro'} themeName 
   */
  setTheme(themeName) {
    const valid = ['classic', 'neon', 'retro'];
    if (valid.includes(themeName)) {
      this._preferences.theme = themeName;
      this._storage.savePreferences(this._preferences);
    }
  }

  /**
   * 更新难度
   * @param {'easy'|'normal'|'hard'} difficulty 
   */
  setDifficulty(difficulty) {
    const valid = ['easy', 'normal', 'hard'];
    if (valid.includes(difficulty)) {
      this._preferences.difficulty = difficulty;
      this._storage.savePreferences(this._preferences);
    }
  }

  /**
   * 切换音效开关
   * @param {boolean} enabled 
   */
  setSoundEnabled(enabled) {
    this._preferences.soundEnabled = !!enabled;
    this._storage.savePreferences(this._preferences);
  }

  /**
   * 保存上次使用的昵称
   * @param {string} name 
   */
  setLastPlayerName(name) {
    if (typeof name === 'string' && name.trim()) {
      this._preferences.lastPlayerName = name.trim().slice(0, 12);
      this._storage.savePreferences(this._preferences);
    }
  }
}
