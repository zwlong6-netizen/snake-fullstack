/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/GameSession.js
 * @description: 单局游戏会话聚合根，管理生命周期与状态跃迁 (v1.2: 道具生效与时钟衰退、Buff调度)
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
   * @param {Object} options.collisionDetector
   * @param {Object} options.foodSpawner
   */
  constructor({ difficulty = 'normal', collisionDetector, foodSpawner }) {
    this.id = 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    this.difficulty = difficulty;
    this.state = SessionState.READY;
    this.score = 0;
    this.collisionDetector = collisionDetector;
    this.foodSpawner = foodSpawner;

    // 当前处于激活状态的速度 Buff: { type: 'speed_up' | 'slow_down' | null, remainingTicks: 0 }
    this.activeBuff = null;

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
    if (this.state !== SessionState.PLAYING) return false;
    return this.snake.changeDirection(newDirection);
  }

  /**
   * 核心驱动步进：每个 Tick 触发一次
   * @returns {Object} 步进结果包 { type, score, pointsAdded, food, reason, head, buff, foodType }
   */
  step() {
    if (this.state !== SessionState.PLAYING) {
      return { type: 'NOOP' };
    }

    // 1. 食物生命期衰减与超时处理 (如金苹果 80 ticks)
    if (this.food && this.food.isTemporary) {
      const nextFoodState = this.food.decay();
      if (!nextFoodState) {
        // 限时到期消失，重新生成一颗普通苹果保底
        this.food = this.foodSpawner.spawn(this.snake, FoodType.APPLE);
      } else {
        this.food = nextFoodState;
      }
    }

    // 2. 推进生效中的移速 Buff 倒计时
    if (this.activeBuff) {
      this.activeBuff.remainingTicks--;
      if (this.activeBuff.remainingTicks <= 0) {
        this.activeBuff = null;
      }
    }

    const nextHead = this.snake.peekNextHead();

    // 3. 边界撞墙检查
    if (this.collisionDetector.isOutOfBounds(nextHead)) {
      this.state = SessionState.GAME_OVER;
      return { type: 'COLLISION', reason: 'WALL', score: this.score, buff: this.activeBuff };
    }

    // 4. 自咬检查
    if (this.collisionDetector.isSelfBite(nextHead, this.snake)) {
      this.state = SessionState.GAME_OVER;
      return { type: 'COLLISION', reason: 'SELF', score: this.score, buff: this.activeBuff };
    }

    // 5. 进食判定与不同道具效果结算
    if (this.food && (this.food.occupies ? this.food.occupies(nextHead) : nextHead.equals(this.food))) {
      const eatenFoodType = this.food.type || FoodType.APPLE;
      const basePoints = this.scoreMap[this.difficulty] || 20;
      let points = basePoints;

      // 依据食物种类执行道具效果
      switch (eatenFoodType) {
        case FoodType.GOLDEN:
          // 金苹果：3 倍暴击得分，正常长 1 节
          points = basePoints * 3;
          this.snake.growAndMove(nextHead);
          break;

        case FoodType.SPEED_UP:
          // 烈火加速果：标准得分，长 1 节，赋予 40 ticks 加速 Buff
          this.snake.growAndMove(nextHead);
          this.activeBuff = { type: FoodType.SPEED_UP, remainingTicks: 40 };
          break;

        case FoodType.SLOW_DOWN:
          // 寒冰减速果：标准得分，长 1 节，赋予 40 ticks 减速 Buff
          this.snake.growAndMove(nextHead);
          this.activeBuff = { type: FoodType.SLOW_DOWN, remainingTicks: 40 };
          break;

        case FoodType.SHRINK:
          // 缩身剪刀果：标准移动一格（先前进），随后修剪身长 3 节 (保底 3 节)
          this.snake.move(nextHead);
          this.snake.shrink(3, 3);
          break;

        case FoodType.APPLE:
        default:
          // 普通红苹果：标准得分，长 1 节
          this.snake.growAndMove(nextHead);
          break;
      }

      this.score += points;

      const nextFood = this.foodSpawner.spawn(this.snake);
      if (!nextFood) {
        this.state = SessionState.VICTORY;
        return { type: 'VICTORY', score: this.score, buff: this.activeBuff };
      }
      this.food = nextFood;
      return {
        type: 'FOOD_EATEN',
        score: this.score,
        pointsAdded: points,
        food: this.food,
        foodType: eatenFoodType,
        buff: this.activeBuff
      };
    }

    // 6. 普通移动
    this.snake.move(nextHead);
    return { type: 'MOVED', head: nextHead, buff: this.activeBuff };
  }
}
