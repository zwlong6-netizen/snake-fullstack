/**
 * @file: /Users/zwl/Desktop/test2/js/infrastructure/storage/InMemoryStorageAdapter.js
 * @description: 内存降级存储适配器（用于无痕模式或配额满时无缝替换）
 */
export class InMemoryStorageAdapter {
  constructor() {
    this._store = new Map();
  }

  /**
   * @param {string} key 
   * @returns {string|null}
   */
  getItem(key) {
    if (this._store.has(key)) {
      return this._store.get(key);
    }
    return null;
  }

  /**
   * @param {string} key 
   * @param {string} value 
   */
  setItem(key, value) {
    this._store.set(key, String(value));
  }

  /**
   * @param {string} key 
   */
  removeItem(key) {
    this._store.delete(key);
  }

  clear() {
    this._store.clear();
  }
}
