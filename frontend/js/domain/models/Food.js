/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/Food.js
 * @description: 增强版食物值对象，携带道具类型与倒计时属性 (v1.2)
 */
import { CellCoordinate } from './CellCoordinate.js';
import { FoodType } from '../../common/Constants.js';

export { FoodType };

export class Food {
  /**
   * @param {CellCoordinate} coordinate 
   * @param {string} [type=FoodType.APPLE]
   * @param {number} [ttl=0] - 存活时间 (Tick数)，0 为永久常驻
   */
  constructor(coordinate, type = FoodType.APPLE, ttl = 0) {
    if (!coordinate) {
      throw new TypeError('coordinate is required');
    }
    this.coordinate = coordinate;
    this.type = type;
    this.ttl = Math.max(0, Math.floor(ttl));
    this.initialTtl = this.ttl;
    Object.freeze(this);
  }

  get x() {
    return this.coordinate.x;
  }

  get y() {
    return this.coordinate.y;
  }

  get isTemporary() {
    return this.initialTtl > 0;
  }

  /**
   * 创建下一个生命周期状态的 Food（不可变对象推演）
   * @returns {Food|null} ttl 耗尽返回 null
   */
  decay() {
    if (!this.isTemporary) return this;
    if (this.ttl <= 1) return null;
    return new Food(this.coordinate, this.type, this.ttl - 1);
  }

  occupies(coord) {
    return this.coordinate.equals(coord);
  }
}
