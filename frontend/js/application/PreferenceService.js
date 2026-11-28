/**
 * @file: /Users/zwl/Desktop/test2/js/application/PreferenceService.js
 * @description: 用户偏好用例服务 (v1.3: 增补穿墙模式与个性化皮肤)
 */
import { SKINS } from '../common/Constants.js';

export class PreferenceService {
  constructor(storageAdapter) {
    this._storage = storageAdapter;
    this._preferences = this._storage.getPreferences();
  }

  getPreferences() {
    return { ...this._preferences };
  }

  get theme() {
    return this._preferences.theme || 'day';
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

  get portalMode() {
    return !!this._preferences.portalMode;
  }

  get skin() {
    return this._preferences.skin || SKINS.NEON;
  }

  setTheme(themeName) {
    const valid = ['day', 'night', 'neon', 'classic', 'retro'];
    if (valid.includes(themeName)) {
      this._preferences.theme = themeName;
      this._storage.savePreferences(this._preferences);
    }
  }

  toggleDayNight() {
    const nextTheme = this.theme === 'day' ? 'night' : 'day';
    this.setTheme(nextTheme);
    return nextTheme;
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

  setPortalMode(enabled) {
    this._preferences.portalMode = !!enabled;
    this._storage.savePreferences(this._preferences);
  }

  setSkin(skinName) {
    const valid = Object.values(SKINS);
    if (valid.includes(skinName)) {
      this._preferences.skin = skinName;
      this._storage.savePreferences(this._preferences);
    }
  }
}
