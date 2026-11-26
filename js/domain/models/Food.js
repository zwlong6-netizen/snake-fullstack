/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/Food.js
 * @description: 食物值对象
 */
import { CellCoordinate } from './CellCoordinate.js';

export class Food {
  /**
   * @param {CellCoordinate} coordinate 
   * @param {string} [type='apple']
   */
  constructor(coordinate, type = 'apple') {
    if (!(coordinate instanceof CellCoordinate)) {
      throw new TypeError('coordinate must be an instance of CellCoordinate');
    }
    this.coordinate = coordinate;
    this.type = type;
    Object.freeze(this);
  }

  get x() {
    return this.coordinate.x;
  }

  get y() {
    return this.coordinate.y;
  }

  /**
   * 判定是否与某坐标重合
   * @param {CellCoordinate} coord 
   * @returns {boolean}
   */
  occupies(coord) {
    return this.coordinate.equals(coord);
  }
}
