/**
 * @file: /Users/zwl/Desktop/test2/js/application/PreferenceService.js
 * @description: 用户偏好用例服务 (支持 v1.1 BGM 控制)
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
    return this._preferences.theme || 'neon';
  }

  get difficulty() {
    return this._preferences.difficulty || 'normal';
  }

  get soundEnabled() {
    return this._preferences.soundEnabled !== false;
  }

  get bgmEnabled() {
    return this._preferences.bgmEnabled !== false;
  }

  get lastPlayerName() {
    return this._preferences.lastPlayerName || 'Player 1';
  }

  setTheme(themeName) {
    const valid = ['classic', 'neon', 'retro'];
    if (valid.includes(themeName)) {
      this._preferences.theme = themeName;
      this._storage.savePreferences(this._preferences);
    }
  }

  setDifficulty(difficulty) {
    const valid = ['easy', 'normal', 'hard'];
    if (valid.includes(difficulty)) {
      this._preferences.difficulty = difficulty;
      this._storage.savePreferences(this._preferences);
    }
  }

  setSoundEnabled(enabled) {
    this._preferences.soundEnabled = !!enabled;
    this._storage.savePreferences(this._preferences);
  }

  setBgmEnabled(enabled) {
    this._preferences.bgmEnabled = !!enabled;
    this._storage.savePreferences(this._preferences);
  }

  setLastPlayerName(name) {
    if (typeof name === 'string' && name.trim()) {
      this._preferences.lastPlayerName = name.trim().slice(0, 12);
      this._storage.savePreferences(this._preferences);
    }
  }
}
