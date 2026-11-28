/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/RoguelikeExpState.js
 * @description: Roguelike 经验与等级状态值对象
 */
import { LEVEL_EXP_TABLE } from '../../common/Constants.js';

export class RoguelikeExpState {
  constructor(initialLevel = 1, initialExp = 0) {
    this.level = Math.max(1, Math.min(10, initialLevel));
    this.currentExp = Math.max(0, initialExp);
    this.maxLevel = 10;
  }

  get targetExp() {
    if (this.level >= this.maxLevel) {
      return LEVEL_EXP_TABLE[this.maxLevel - 1]; // 满级封顶
    }
    return LEVEL_EXP_TABLE[this.level];
  }

  get prevLevelExp() {
    return LEVEL_EXP_TABLE[this.level - 1] || 0;
  }

  get progressRatio() {
    if (this.level >= this.maxLevel) return 1.0;
    const range = this.targetExp - this.prevLevelExp;
    if (range <= 0) return 1.0;
    const currentInRange = this.currentExp - this.prevLevelExp;
    return Math.max(0, Math.min(1.0, currentInRange / range));
  }

  /**
   * 增加经验值并返回升级情况
   * @param {number} amount 
   * @returns {{ leveledUp: boolean, oldLevel: number, newLevel: number }}
   */
  addExp(amount) {
    if (this.level >= this.maxLevel || amount <= 0) {
      return { leveledUp: false, oldLevel: this.level, newLevel: this.level };
    }

    const oldLevel = this.level;
    this.currentExp += amount;
    let didLevelUp = false;

    while (this.level < this.maxLevel && this.currentExp >= LEVEL_EXP_TABLE[this.level]) {
      this.level += 1;
      didLevelUp = true;
    }

    return {
      leveledUp: didLevelUp,
      oldLevel,
      newLevel: this.level
    };
  }
}
