/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/Snake.js
 * @description: 蛇实体，严格封装节点状态与移动进食行为 (v1.2: 增补安全修剪方法 shrink，v1.3: 统一移动与转向别名)
 */
import { Direction } from './Direction.js';
import { CellCoordinate } from './CellCoordinate.js';

export class Snake {
  /**
   * @param {CellCoordinate[]} initialSegments - 初始节点序列，首位为蛇头
   * @param {Object} initialDirection - 初始方向
   */
  constructor(initialSegments, initialDirection = Direction.RIGHT) {
    if (!Array.isArray(initialSegments) || initialSegments.length === 0) {
      throw new Error('Snake must have at least one initial segment');
    }
    /** @type {CellCoordinate[]} */
    this._segments = [...initialSegments];
    /** @type {Object} */
    this._currentDirection = initialDirection;
  }

  get head() {
    return this._segments[0];
  }

  get body() {
    return this._segments.slice(1);
  }

  get segments() {
    return [...this._segments];
  }

  get length() {
    return this._segments.length;
  }

  get currentDirection() {
    return this._currentDirection;
  }

  get direction() {
    return this._currentDirection;
  }

  peekNextHead(direction = this._currentDirection) {
    return this.head.translate(direction.dx, direction.dy);
  }

  changeDirection(newDirection) {
    if (!newDirection) return false;
    if (Direction.isOpposite(this._currentDirection, newDirection)) {
      return false;
    }
    this._currentDirection = newDirection;
    return true;
  }

  turn(newDirection) {
    return this.changeDirection(newDirection);
  }

  move(nextHead, grow = false) {
    this._segments.unshift(nextHead);
    if (!grow) {
      this._segments.pop();
    }
  }

  growAndMove(nextHead) {
    this.move(nextHead, true);
  }

  /**
   * 安全修剪身长 (v1.2: 特殊道具剪刀果效果)
   * @param {number} [reduceCount=3] 欲缩减的节数
   * @param {number} [minLength=3] 保底身长，不得低于初始长度
   * @returns {boolean} 是否成功修剪了长度
   */
  shrink(reduceCount = 3, minLength = 3) {
    const targetLength = Math.max(minLength, this._segments.length - reduceCount);
    if (this._segments.length > targetLength) {
      this._segments = this._segments.slice(0, targetLength);
      return true;
    }
    return false;
  }

  occupiesBody(coord) {
    return this.body.some(seg => seg.equals(coord));
  }

  occupies(coord) {
    return this._segments.some(seg => seg.equals(coord));
  }
}
