/**
 * @file: /Users/zwl/Desktop/test2/js/domain/services/CollisionDetector.js
 * @description: 碰撞检测纯领域服务 (v1.3: 增补环形空间坐标折跃映射)
 */
import { CellCoordinate } from '../models/CellCoordinate.js';
import { Snake } from '../models/Snake.js';

export class CollisionDetector {
  /**
   * @param {number} [gridWidth=20] 
   * @param {number} [gridHeight=20] 
   */
  constructor(gridWidth = 20, gridHeight = 20) {
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;
  }

  /**
   * 检查目标坐标是否发生越界撞墙
   * @param {CellCoordinate} targetCoord 
   * @returns {boolean}
   */
  isOutOfBounds(targetCoord) {
    if (!targetCoord) return true;
    return (
      targetCoord.x < 0 ||
      targetCoord.x >= this.gridWidth ||
      targetCoord.y < 0 ||
      targetCoord.y >= this.gridHeight
    );
  }

  /**
   * 环形空间坐标折跃映射 (Portal Mode)
   * @param {CellCoordinate} coord 
   * @returns {CellCoordinate} 折跃后合法坐标
   */
  wrapCoordinate(coord) {
    if (!coord) return new CellCoordinate(0, 0);
    const x = (coord.x % this.gridWidth + this.gridWidth) % this.gridWidth;
    const y = (coord.y % this.gridHeight + this.gridHeight) % this.gridHeight;
    return new CellCoordinate(x, y);
  }

  /**
   * 检查目标坐标是否与蛇体发生自咬（不包含蛇头自身当前位置）
   * @param {CellCoordinate} targetCoord 
   * @param {Snake} snake 
   * @returns {boolean}
   */
  isSelfBite(targetCoord, snake) {
    if (!targetCoord || !snake) return false;
    return snake.occupiesBody(targetCoord);
  }
}
