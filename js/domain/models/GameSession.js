/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/GameSession.js
 * @description: 单局游戏会话聚合根 (v1.3: 穿墙模式、连击Combo衰减机制与倍率加成、瞬移统计)
 */
import { CellCoordinate } from './CellCoordinate.js';
import { Direction } from './Direction.js';
import { Snake } from './Snake.js';
import { Food, FoodType } from './Food.js';

export const SessionState = Object.freeze({
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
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

    // v1.3: 连击 Combo 系统 (3.5 秒窗口期, 对应约 3500ms)
    this.comboCount = 0;
    this.comboRemainingMs = 0; // 连击倒计时剩余毫秒
    this.maxComboInSession = 0;
    this.lastComboEarned = 0;

    // v1.3: 穿墙瞬移计数与最近折跃记录
    this.teleportCount = 0;
    this.lastTeleport = null;

    // 统计数据 (用于成就解锁判定)
    this.totalFoodEaten = 0;
    this.goldenEaten = 0;

    // 初始化蛇身：默认头部(9, 10), 身体(8, 10), (7, 10)，朝向 RIGHT
    const initHead = new CellCoordinate(9, 10);
    const initBody1 = new CellCoordinate(8, 10);
    const initBody2 = new CellCoordinate(7, 10);
    this.snake = new Snake([initHead, initBody1, initBody2], Direction.RIGHT);

    // 生成首个食物 (开局首颗保证为普通苹果)
    this.food = this.foodSpawner.spawn(this.snake, FoodType.APPLE);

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
    if (this.state === SessionState.PAUSED) {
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

  /**
   * 更新连击倒计时 (由时间驱动或时钟步进驱动)
   * @param {number} deltaMs 
   */
  updateComboTime(deltaMs) {
    if (this.comboRemainingMs > 0) {
      this.comboRemainingMs = Math.max(0, this.comboRemainingMs - deltaMs);
      if (this.comboRemainingMs === 0) {
        this.comboCount = 0; // 超时连击清零
      }
    }
  }

  /**
   * 核心单步推演
   * @param {number} [tickMs=120] 本步时长毫秒，用于连击倒计时衰减
   * @returns {Object} 包含 step 产物事件
   */
  step(tickMs = 120) {
    if (this.state !== SessionState.PLAYING) {
      return { type: 'IDLE', state: this.state };
    }

    // 1. 连击倒计时自然流逝衰退
    this.updateComboTime(tickMs);

    // 2. 限时食物 (如金苹果) 的生命周期衰减判定
    if (this.food && this.food.isTemporary) {
      const decayedFood = this.food.decay();
      if (!decayedFood) {
        // 限时耗尽，食物消失并在安全位置重刷普通食物
        this.food = this.foodSpawner.spawn(this.snake, FoodType.APPLE);
      }
    }

    // 3. 速度 Buff 持续时间消耗
    if (this.activeBuff && this.activeBuff.remainingTicks > 0) {
      this.activeBuff.remainingTicks -= 1;
      if (this.activeBuff.remainingTicks <= 0) {
        this.activeBuff = null;
      }
    }

    // 4. 预测下一步头部坐标
    let nextHead = this.snake.peekNextHead();
    let didWrap = false;

    // 5. 穿墙模式处理 vs 传统撞墙检测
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
        this.state = SessionState.GAME_OVER;
        return { type: 'COLLISION', reason: 'WALL', score: this.score, finalLength: this.snake.length };
      }
    }

    // 6. 自咬检测 (穿墙折跃后依然严格受限自咬规则)
    if (this.collisionDetector.isSelfBite(nextHead, this.snake)) {
      this.state = SessionState.GAME_OVER;
      return { type: 'COLLISION', reason: 'SELF', score: this.score, finalLength: this.snake.length };
    }

    // 7. 进食判定
    const isEating = this.food && this.food.occupies(nextHead);

    if (isEating) {
      const eatenFoodType = this.food.type;
      const isGolden = (eatenFoodType === FoodType.GOLDEN);
      this.totalFoodEaten += 1;
      if (isGolden) {
        this.goldenEaten += 1;
      }

      // 7.1 连击 Combo 累加与倍率计算
      if (this.comboRemainingMs > 0) {
        this.comboCount += 1;
      } else {
        this.comboCount = 1;
      }
      this.comboRemainingMs = 3500; // 刷新 3.5 秒连击窗口
      if (this.comboCount > this.maxComboInSession) {
        this.maxComboInSession = this.comboCount;
      }

      let multiplier = 1.0;
      if (this.comboCount === 2) multiplier = 1.5;
      else if (this.comboCount === 3) multiplier = 2.0;
      else if (this.comboCount >= 4) multiplier = 3.0; // 狂热 FEVER

      // 7.2 计分公式
      const basePoints = this.scoreMap[this.difficulty] || 20;
      const typeBonus = isGolden ? 3 : 1;
      const gainedScore = Math.round(basePoints * multiplier * typeBonus);
      this.score += gainedScore;
      this.lastComboEarned = gainedScore;

      // 7.3 处理特殊道具效果
      let buffChanged = false;
      if (eatenFoodType === FoodType.SPEED_UP) {
        this.activeBuff = { type: FoodType.SPEED_UP, remainingTicks: 40 };
        buffChanged = true;
      } else if (eatenFoodType === FoodType.SLOW_DOWN) {
        this.activeBuff = { type: FoodType.SLOW_DOWN, remainingTicks: 40 };
        buffChanged = true;
      }

      // 7.4 蛇身成长或缩减
      if (eatenFoodType === FoodType.SHRINK) {
        // 修剪剪刀：蛇身修剪 3 节 (保底 3 节)，且头部正常前进
        this.snake.move(nextHead, false);
        this.snake.shrink(3);
      } else {
        // 其他所有食物：正常成长进食 (+1 节)
        this.snake.move(nextHead, true);
      }

      // 7.5 生成下一颗新食物
      this.food = this.foodSpawner.spawn(this.snake);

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
        teleportCount: this.teleportCount
      };
    }

    // 8. 空白普通移动
    this.snake.move(nextHead, false);
    return {
      type: 'MOVE',
      score: this.score,
      head: nextHead,
      buff: this.activeBuff,
      didWrap,
      comboCount: this.comboCount,
      teleportCount: this.teleportCount
    };
  }
}
