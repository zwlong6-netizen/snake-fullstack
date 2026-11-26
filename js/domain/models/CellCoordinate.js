/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/CellCoordinate.js
 * @description: 离散网格单元格坐标不可变值对象
 */
export class CellCoordinate {
  /**
   * @param {number} x - 横向坐标 [0, 19]
   * @param {number} y - 纵向坐标 [0, 19]
   */
  constructor(x, y) {
    this.x = Object.freeze(Math.floor(x));
    this.y = Object.freeze(Math.floor(y));
    Object.freeze(this);
  }

  /**
   * 判断两坐标是否等价
   * @param {CellCoordinate} other 
   * @returns {boolean}
   */
  equals(other) {
    if (!other) return false;
    return this.x === other.x && this.y === other.y;
  }

  /**
   * 按照偏移量生成新坐标
   * @param {number} dx 
   * @param {number} dy 
   * @returns {CellCoordinate}
   */
  translate(dx, dy) {
    return new CellCoordinate(this.x + dx, this.y + dy);
  }
}
