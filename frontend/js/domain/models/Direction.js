/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/Direction.js
 * @description: 移动方向枚举与反向判定
 */
export const Direction = Object.freeze({
  UP:    Object.freeze({ name: 'UP', dx: 0, dy: -1 }),
  DOWN:  Object.freeze({ name: 'DOWN', dx: 0, dy: 1 }),
  LEFT:  Object.freeze({ name: 'LEFT', dx: -1, dy: 0 }),
  RIGHT: Object.freeze({ name: 'RIGHT', dx: 1, dy: 0 }),

  /**
   * 判定两个方向是否互为 180 度反向
   * @param {Object} d1 
   * @param {Object} d2 
   * @returns {boolean}
   */
  isOpposite(d1, d2) {
    if (!d1 || !d2) return false;
    return (d1.dx + d2.dx === 0) && (d1.dy + d2.dy === 0);
  }
});
