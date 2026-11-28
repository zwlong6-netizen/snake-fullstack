/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/GameSession.js
 * @description: 单局游戏会话聚合根 (v2.0: Roguelike 经验升级、护盾免死、磁力吸附、相位虚化与超频充能)
 */
import { CellCoordinate } from './CellCoordinate.js';
import { Direction } from './Direction.js';
import { Snake } from './Snake.js';
import { Food, FoodType } from './Food.js';
import { RoguelikeExpState } from './RoguelikeExpState.js';

export const SessionState = Object.freeze({
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_UP: 'LEVEL_UP', // 升级选卡挂起态
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY'
});

export class GameSession {
  /**
   * @param {Object} options
   * @param {string} [options.difficulty='normal'] - 'easy' | 'normal' | 'hard'
   * @param {boolean} [options.portalMode=false] - 穿墙模式开关
   * @param {Object} options.collisionDetector
   * @param {Object} options.foodSpawner
   */
  constructor({ difficulty = 'normal', portalMode = false, collisionDetector, foodSpawner }) {
    this.id = 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    this.difficulty = difficulty;
    this.portalMode = !!portalMode;
    this.state = SessionState.READY;
    this.score = 0;
    this.collisionDetector = collisionDetector;
    this.foodSpawner = foodSpawner;

    // 当前处于激活状态的速度 Buff: { type: 'speed_up' | 'slow_down' | null, remainingTicks: 0 }
    this.activeBuff = null;

    // v1.3: 连击 Combo 系统
    this.comboCount = 0;
    this.comboRemainingMs = 0;
    this.maxComboInSession = 0;
    this.lastComboEarned = 0;

    // v1.3: 穿墙瞬移计数
    this.teleportCount = 0;
    this.lastTeleport = null;

    // 统计数据
    this.totalFoodEaten = 0;
    this.goldenEaten = 0;

    // ==========================================
    // v2.0 Roguelike 肉鸽状态与技能系统
    // ==========================================
    this.expState = new RoguelikeExpState(1, 0);
    this.acquiredSkills = new Set(); // 已解锁技能 ID 集合

    // 技能运行时状态
    this.hasShield = false;         // 能量护盾
    this.invincibleTicks = 0;       // 碎盾或紧急无敌帧
    this.phaseActiveTicks = 0;      // 相位折跃虚化剩余 Ticks
    this.phaseCooldownTicks = 0;    // 相位折跃冷却 CD 剩余 Ticks (默认15s/约125ticks)
    this.overclockTicks = 0;        // 超频充能剩余步数
    this.hasMidas = false;          // 点石成金
    this.hasMagnet = false;         // 磁力吸附

    // 护盾碎裂标记（供协调器触发冲击波音画）
    this.shieldBrokenJustNow = false;
    this.shieldSavedCount = 0;      // 护盾免死救命次数

    // 初始化蛇身
    const initHead = new CellCoordinate(9, 10);
    const initBody1 = new CellCoordinate(8, 10);
    const initBody2 = new CellCoordinate(7, 10);
    this.snake = new Snake([initHead, initBody1, initBody2], Direction.RIGHT);

    // 生成首个食物
    this.food = this.foodSpawner.spawn(this.snake, FoodType.APPLE, this.hasMidas);

    // 难度得分基数映射
    this.scoreMap = Object.freeze({
      easy: 10,
      normal: 20,
      hard: 30
    });
  }

  start() {
    if (this.state === SessionState.READY) {
      this.state = SessionState.PLAYING;
      return true;
    }
    return false;
  }

  pause() {
    if (this.state === SessionState.PLAYING) {
      this.state = SessionState.PAUSED;
      return true;
    }
    return false;
  }

  resume() {
    if (this.state === SessionState.PAUSED || this.state === SessionState.LEVEL_UP) {
      this.state = SessionState.PLAYING;
      return true;
    }
    return false;
  }

  changeDirection(newDirection) {
    if (this.state !== SessionState.PLAYING && this.state !== SessionState.READY) {
      return false;
    }
    return this.snake.turn(newDirection);
  }

  updateComboTime(deltaMs) {
    if (this.comboRemainingMs > 0) {
      this.comboRemainingMs = Math.max(0, this.comboRemainingMs - deltaMs);
      if (this.comboRemainingMs === 0) {
        this.comboCount = 0;
      }
    }
  }

  /**
   * 学习一项 Roguelike 战术技能
   * @param {string} skillId 
   */
  acquireSkill(skillId) {
    this.acquiredSkills.add(skillId);
    if (skillId === 'energy_shield') {
      this.hasShield = true;
    } else if (skillId === 'midas_touch') {
      this.hasMidas = true;
    } else if (skillId === 'magnet_aura') {
      this.hasMagnet = true;
    }
  }

  /**
   * 主动激活相位折跃 (按空格键)
   * @returns {boolean} 成功激活返回 true
   */
  activatePhaseShift() {
    if (!this.acquiredSkills.has('phase_shift')) return false;
    if (this.phaseCooldownTicks > 0 || this.phaseActiveTicks > 0) return false;

    this.phaseActiveTicks = 12; // 约 1.5 秒虚化 (以120ms/tick计算约12ticks)
    this.phaseCooldownTicks = 125; // 15 秒冷却 (15000 / 120 ≈ 125)
    return true;
  }

  /**
   * 磁力吸附检测与拉扯
   * 若蛇头 2 格范围内存在食物，将其拉至蛇头预定位置或直接触发进食
   */
  applyMagnetAttraction(targetHead) {
    if (!this.hasMagnet || !this.food) return false;
    const dx = Math.abs(this.food.coordinate.x - targetHead.x);
    const dy = Math.abs(this.food.coordinate.y - targetHead.y);
    const dist = Math.max(dx, dy); // 切比雪夫网格距离 2 格
    if (dist > 0 && dist <= 2) {
      // 磁力吸附：直接将食物瞬移至下一步蛇头坐标直接进食！
      this.food = new Food(targetHead, this.food.type, this.food.ttl);
      return true;
    }
    return false;
  }

  /**
   * 核心单步推演
   * @param {number} [tickMs=120] 
   * @returns {Object} 
   */
  step(tickMs = 120) {
    if (this.state !== SessionState.PLAYING) {
      return { type: 'IDLE', state: this.state };
    }

    this.shieldBrokenJustNow = false;

    // 1. 倒计时衰减
    this.updateComboTime(tickMs);

    if (this.invincibleTicks > 0) this.invincibleTicks -= 1;
    if (this.phaseActiveTicks > 0) this.phaseActiveTicks -= 1;
    if (this.phaseCooldownTicks > 0) this.phaseCooldownTicks -= 1;
    if (this.overclockTicks > 0) this.overclockTicks -= 1;

    // 2. 限时食物衰减
    if (this.food && this.food.isTemporary) {
      const decayedFood = this.food.decay();
      if (!decayedFood) {
        this.food = this.foodSpawner.spawn(this.snake, FoodType.APPLE, this.hasMidas);
      }
    }

    // 3. 速度 Buff 衰退
    if (this.activeBuff && this.activeBuff.remainingTicks > 0) {
      this.activeBuff.remainingTicks -= 1;
      if (this.activeBuff.remainingTicks <= 0) {
        this.activeBuff = null;
      }
    }

    // 4. 预测下一步头部坐标
    let nextHead = this.snake.peekNextHead();
    let didWrap = false;

    // 5. 穿墙模式处理
    if (this.portalMode) {
      const wrapped = this.collisionDetector.wrapCoordinate(nextHead);
      if (!wrapped.equals(nextHead)) {
        didWrap = true;
        this.teleportCount += 1;
        this.lastTeleport = { from: this.snake.head, to: wrapped };
      }
      nextHead = wrapped;
    } else {
      if (this.collisionDetector.isOutOfBounds(nextHead)) {
        // 碰撞撞墙判定：若处于无敌或有护盾
        if (this.invincibleTicks > 0) {
          // 无敌期间撞墙：回弹或不暴毙（在穿墙模式可折跃，非穿墙原地保护停步）
          nextHead = this.collisionDetector.wrapCoordinate(nextHead);
        } else if (this.hasShield) {
          // 护盾碎裂免死！
          this.hasShield = false;
          this.invincibleTicks = 10; // 获得 10 ticks 约 1.2 秒免死无敌
          this.shieldBrokenJustNow = true;
          this.shieldSavedCount += 1;
          nextHead = this.collisionDetector.wrapCoordinate(nextHead); // 穿梭对侧避免卡死
        } else {
          this.state = SessionState.GAME_OVER;
          return { type: 'COLLISION', reason: 'WALL', score: this.score, finalLength: this.snake.length };
        }
      }
    }

    // 6. 自咬检测 (若相位虚化或无敌激活，忽略自咬)
    const isPhasing = (this.phaseActiveTicks > 0);
    const isInvincible = (this.invincibleTicks > 0);

    if (!isPhasing && !isInvincible && this.collisionDetector.isSelfBite(nextHead, this.snake)) {
      if (this.hasShield) {
        // 护盾碎裂免死！
        this.hasShield = false;
        this.invincibleTicks = 10;
        this.shieldBrokenJustNow = true;
        this.shieldSavedCount += 1;
      } else {
        this.state = SessionState.GAME_OVER;
        return { type: 'COLLISION', reason: 'SELF', score: this.score, finalLength: this.snake.length };
      }
    }

    // 7. 磁力领域吸附检测
    const magnetPulled = this.applyMagnetAttraction(nextHead);

    // 8. 进食判定
    const isEating = this.food && this.food.occupies(nextHead);

    if (isEating) {
      const eatenFoodType = this.food.type;
      const isGolden = (eatenFoodType === FoodType.GOLDEN);
      this.totalFoodEaten += 1;
      if (isGolden) {
        this.goldenEaten += 1;
      }

      // 8.1 连击 Combo
      if (this.comboRemainingMs > 0) {
        this.comboCount += 1;
      } else {
        this.comboCount = 1;
      }
      this.comboRemainingMs = 3500;
      if (this.comboCount > this.maxComboInSession) {
        this.maxComboInSession = this.comboCount;
      }

      let multiplier = 1.0;
      if (this.comboCount === 2) multiplier = 1.5;
      else if (this.comboCount === 3) multiplier = 2.0;
      else if (this.comboCount >= 4) multiplier = 3.0;

      // 8.2 超频得分增益 (+50%)
      let overclockMultiplier = 1.0;
      if (this.acquiredSkills.has('overclock')) {
        this.overclockTicks = 5; // 激活后续 5 步超频
        overclockMultiplier = 1.5;
      } else if (this.overclockTicks > 0) {
        overclockMultiplier = 1.5;
      }

      // 8.3 计分
      const basePoints = this.scoreMap[this.difficulty] || 20;
      const typeBonus = isGolden ? 3 : 1;
      const gainedScore = Math.round(basePoints * multiplier * typeBonus * overclockMultiplier);
      this.score += gainedScore;
      this.lastComboEarned = gainedScore;

      // 8.4 特殊道具 Buff
      let buffChanged = false;
      if (eatenFoodType === FoodType.SPEED_UP) {
        this.activeBuff = { type: FoodType.SPEED_UP, remainingTicks: 40 };
        buffChanged = true;
      } else if (eatenFoodType === FoodType.SLOW_DOWN) {
        this.activeBuff = { type: FoodType.SLOW_DOWN, remainingTicks: 40 };
        buffChanged = true;
      }

      // 8.5 蛇身成长或修剪
      if (eatenFoodType === FoodType.SHRINK) {
        this.snake.move(nextHead, false);
        this.snake.shrink(3);
      } else {
        this.snake.move(nextHead, true);
      }

      // 8.6 Roguelike 经验值结算与升级判定
      const expGained = (eatenFoodType === FoodType.APPLE) ? 10 : 20;
      const expResult = this.expState.addExp(expGained);
      let didLevelUp = expResult.leveledUp;

      // 生成下一颗新食物
      this.food = this.foodSpawner.spawn(this.snake, null, this.hasMidas);

      if (didLevelUp) {
        this.pendingLevelUp = true;
      }

      return {
        type: 'EAT',
        score: this.score,
        gainedScore,
        foodType: eatenFoodType,
        isGolden,
        buff: this.activeBuff,
        buffChanged,
        comboCount: this.comboCount,
        multiplier,
        didWrap,
        length: this.snake.length,
        teleportCount: this.teleportCount,
        expGained,
        leveledUp: didLevelUp,
        newLevel: this.expState.level,
        shieldBroken: this.shieldBrokenJustNow,
        magnetPulled
      };
    }

    // 9. 空白普通移动
    this.snake.move(nextHead, false);
    return {
      type: 'MOVE',
      score: this.score,
      head: nextHead,
      buff: this.activeBuff,
      didWrap,
      comboCount: this.comboCount,
      teleportCount: this.teleportCount,
      shieldBroken: this.shieldBrokenJustNow,
      isPhasing,
      isInvincible
    };
  }
}
