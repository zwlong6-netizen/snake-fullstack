/**
 * @file: /Users/zwl/Desktop/test2/js/application/AchievementService.js
 * @description: 本地离线成就应用服务 (v1.3: 里程碑成就判定、解锁广播与持久化)
 */
import { ACHIEVEMENTS_DEF } from '../common/Constants.js';

export class AchievementService {
  /**
   * @param {Object} storageAdapter
   * @param {Object} [eventBus] 可选的事件发射器或回调
   */
  constructor(storageAdapter, eventBus = null) {
    this._storage = storageAdapter;
    this._eventBus = eventBus;
    this._unlocked = new Set(this._storage.getAchievements() || []);
  }

  /**
   * 获取所有成就定义及当前解锁状态
   * @returns {Array<Object>}
   */
  getAllAchievements() {
    return Object.values(ACHIEVEMENTS_DEF).map(def => ({
      ...def,
      unlocked: this.isUnlocked(def.id)
    }));
  }

  isUnlocked(id) {
    return this._unlocked.has(id);
  }

  get unlockedIds() {
    return Array.from(this._unlocked);
  }

  /**
   * 触发检测并尝试解锁某个成就
   * @param {string} id 
   * @returns {boolean} 是否为初次解锁
   */
  unlock(id) {
    if (!ACHIEVEMENTS_DEF[id]) return false;
    if (this.isUnlocked(id)) return false; // 幂等

    this._unlocked.add(id);
    this._storage.saveAchievements(Array.from(this._unlocked));

    const def = ACHIEVEMENTS_DEF[id];
    if (this._eventBus && typeof this._eventBus.emit === 'function') {
      this._eventBus.emit('ACHIEVEMENT_UNLOCKED', { id, definition: def });
    }
    return true;
  }

  /**
   * 依据 GameSession 实时状态做全量规则判定
   * @param {Object} session 
   * @returns {Array<string>} 本次新解锁的成就 ID 列表
   */
  checkSessionAchievements(session) {
    if (!session) return [];
    const newlyUnlocked = [];

    // 1. 初出茅庐: 单局首次吃到任意食物
    if (session.totalFoodEaten >= 1) {
      if (this.unlock('first_blood')) newlyUnlocked.push('first_blood');
    }

    // 2. 连击大师: 4 连击及以上
    if (session.comboCount >= 4 || session.maxComboInSession >= 4) {
      if (this.unlock('combo_master')) newlyUnlocked.push('combo_master');
    }

    // 3. 量子行者: 穿墙模式下单局穿越 >= 5 次
    if (session.portalMode && session.teleportCount >= 5) {
      if (this.unlock('portal_traveler')) newlyUnlocked.push('portal_traveler');
    }

    // 4. 千分王者: 得分 >= 1000
    if (session.score >= 1000) {
      if (this.unlock('thousand_club')) newlyUnlocked.push('thousand_club');
    }

    // 5. 极速蜕变: 身长 >= 15
    if (session.snake && session.snake.length >= 15) {
      if (this.unlock('slender_snake')) newlyUnlocked.push('slender_snake');
    }

    // 6. 点石成金: 捕获金苹果
    if (session.goldenEaten >= 1) {
      if (this.unlock('golden_fever')) newlyUnlocked.push('golden_fever');
    }


    // 7. 绝境生还: 护盾免死救命 >= 1
    if (session.shieldSavedCount >= 1) {
      if (this.unlock('rogue_survivor')) newlyUnlocked.push('rogue_survivor');
    }

    // 8. 战术大师: 等级达到 Lv.4 且习得 >= 3 项技能
    if (session.expState && session.expState.level >= 4 && session.acquiredSkills && session.acquiredSkills.size >= 3) {
      if (this.unlock('deck_master')) newlyUnlocked.push('deck_master');
    }

    return newlyUnlocked;
  }

  resetAll() {
    this._unlocked.clear();
    this._storage.saveAchievements([]);
  }
}
