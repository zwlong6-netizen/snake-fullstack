/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/GameSession.js
 * @description: 单局游戏会话聚合根，管理生命周期与状态跃迁
 */
import { CellCoordinate } from './CellCoordinate.js';
import { Direction } from './Direction.js';
import { Snake } from './Snake.js';
import { Food } from './Food.js';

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

    // 初始化蛇身：默认头部(9, 10), 身体(8, 10), (7, 10)，朝向 RIGHT
    const initHead = new CellCoordinate(9, 10);
    const initBody1 = new CellCoordinate(8, 10);
    const initBody2 = new CellCoordinate(7, 10);
    this.snake = new Snake([initHead, initBody1, initBody2], Direction.RIGHT);

    // 生成首个食物
    this.food = this.foodSpawner.spawn(this.snake);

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

  /**
   * 处理方向转向指令
   * @param {Object} newDirection 
   * @returns {boolean}
   */
  changeDirection(newDirection) {
    if (this.state !== SessionState.PLAYING) return false;
    return this.snake.changeDirection(newDirection);
  }

  /**
   * 核心驱动步进：每个 Tick 触发一次
   * @returns {Object} 步进结果包 { type, score, pointsAdded, food, reason, head }
   */
  step() {
    if (this.state !== SessionState.PLAYING) {
      return { type: 'NOOP' };
    }

    const nextHead = this.snake.peekNextHead();

    // 1. 边界撞墙检查
    if (this.collisionDetector.isOutOfBounds(nextHead)) {
      this.state = SessionState.GAME_OVER;
      return { type: 'COLLISION', reason: 'WALL', score: this.score };
    }

    // 2. 自咬检查
    if (this.collisionDetector.isSelfBite(nextHead, this.snake)) {
      this.state = SessionState.GAME_OVER;
      return { type: 'COLLISION', reason: 'SELF', score: this.score };
    }

    // 3. 进食判定
    if (this.food && (this.food.occupies ? this.food.occupies(nextHead) : nextHead.equals(this.food))) {
      this.snake.growAndMove(nextHead);
      const points = this.scoreMap[this.difficulty] || 20;
      this.score += points;

      const nextFood = this.foodSpawner.spawn(this.snake);
      if (!nextFood) {
        this.state = SessionState.VICTORY;
        return { type: 'VICTORY', score: this.score };
      }
      this.food = nextFood;
      return {
        type: 'FOOD_EATEN',
        score: this.score,
        pointsAdded: points,
        food: this.food
      };
    }

    // 4. 普通移动
    this.snake.move(nextHead);
    return { type: 'MOVED', head: nextHead };
  }
}
