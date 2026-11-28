/**
 * @file: /Users/zwl/Desktop/test2/js/domain/services/SkillRegistry.js
 * @description: 技能池注册表与 3 选 1 卡牌抽取服务
 */
import { ROGUELIKE_SKILLS } from '../../common/Constants.js';

export class SkillRegistry {
  constructor() {
    this.skills = Object.values(ROGUELIKE_SKILLS);
  }

  getAllSkills() {
    return [...this.skills];
  }

  getSkillById(id) {
    return this.skills.find(s => s.id === id) || null;
  }

  /**
   * 抽取 3 张互不相同的技能卡牌供玩家选择
   * @param {Array<string>} [acquiredSkillIds=[]] 已习得技能
   * @returns {Array<Object>} 3 张卡牌
   */
  drawThreeCards(acquiredSkillIds = []) {
    // 候选池：优先考虑尚未习得的技能
    let candidates = this.skills.filter(s => !acquiredSkillIds.includes(s.id));
    if (candidates.length < 3) {
      // 若剩余可选不足 3 种，则允许全池抽取
      candidates = [...this.skills];
    }

    // 洗牌算法 Fisher-Yates
    const pool = [...candidates];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    return pool.slice(0, 3);
  }
}
