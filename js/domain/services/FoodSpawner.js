/**
 * @file: /Users/zwl/Desktop/test2/js/domain/services/FoodSpawner.js
 * @description: 食物防刷在蛇身的安全随机生成算法
 */
import { CellCoordinate } from '../models/CellCoordinate.js';
import { Food } from '../models/Food.js';

export class FoodSpawner {
  /**
   * @param {number} [gridWidth=20] 
   * @param {number} [gridHeight=20] 
   */
  constructor(gridWidth = 20, gridHeight = 20) {
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;
  }

  /**
   * 在剩余可用空网格中随机选取并实例化 Food
   * @param {Object} snake - 需提供 segments 属性
   * @returns {Food|null} 当占满全屏时返回 null 表示通关
   */
  spawn(snake) {
    const occupiedSet = new Set();
    if (snake && snake.segments) {
      for (const seg of snake.segments) {
        occupiedSet.add(`${seg.x},${seg.y}`);
      }
    }

    const availableCells = [];
    for (let x = 0; x < this.gridWidth; x++) {
      for (let y = 0; y < this.gridHeight; y++) {
        if (!occupiedSet.has(`${x},${y}`)) {
          availableCells.push(new CellCoordinate(x, y));
        }
      }
    }

    if (availableCells.length === 0) {
      return null; // 全棋盘占满胜利
    }

    const randomIndex = Math.floor(Math.random() * availableCells.length);
    const chosenCoord = availableCells[randomIndex];
    return new Food(chosenCoord);
  }
}
