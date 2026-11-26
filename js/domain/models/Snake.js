/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/Snake.js
 * @description: 蛇实体，严格封装节点状态与移动进食行为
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

  /**
   * 预判下一步移动将到达的蛇头目标坐标
   * @param {Object} direction 
   * @returns {CellCoordinate}
   */
  peekNextHead(direction = this._currentDirection) {
    return this.head.translate(direction.dx, direction.dy);
  }

  /**
   * 转向（自保：反向无效）
   * @param {Object} newDirection 
   * @returns {boolean} 是否成功改变方向
   */
  changeDirection(newDirection) {
    if (!newDirection) return false;
    if (Direction.isOpposite(this._currentDirection, newDirection)) {
      return false;
    }
    this._currentDirection = newDirection;
    return true;
  }

  /**
   * 执行一步标准前进（无进食，末尾弹出）
   * @param {CellCoordinate} nextHead 
   */
  move(nextHead) {
    this._segments.unshift(nextHead);
    this._segments.pop();
  }

  /**
   * 执行进食成长前进（末尾不弹出，身长+1）
   * @param {CellCoordinate} nextHead 
   */
  growAndMove(nextHead) {
    this._segments.unshift(nextHead);
  }

  /**
   * 检查目标坐标是否在自身身躯上（除蛇头之外）
   * @param {CellCoordinate} coord 
   * @returns {boolean}
   */
  occupiesBody(coord) {
    return this.body.some(seg => seg.equals(coord));
  }

  /**
   * 检查目标坐标是否在整条蛇身上（包含蛇头）
   * @param {CellCoordinate} coord 
   * @returns {boolean}
   */
  occupies(coord) {
    return this._segments.some(seg => seg.equals(coord));
  }
}
