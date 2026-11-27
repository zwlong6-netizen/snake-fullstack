/**
 * @file: /Users/zwl/Desktop/test2/js/domain/services/FoodSpawner.js
 * @description: 食物防刷在蛇身的安全随机生成算法 (v1.2 道具权重抽奖轮盘)
 */
import { CellCoordinate } from '../models/CellCoordinate.js';
import { Food, FoodType } from '../models/Food.js';

export class FoodSpawner {
  /**
   * @param {number} [gridWidth=20] 
   * @param {number} [gridHeight=20] 
   */
  constructor(gridWidth = 20, gridHeight = 20) {
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;

    // 道具权重生成概率配置表: 普通 80%, 金苹果 10% (限时80 ticks), 加速果 5%, 减速果 3%, 修剪剪刀 2%
    this.weights = [
      { type: FoodType.APPLE, weight: 80, ttl: 0 },
      { type: FoodType.GOLDEN, weight: 10, ttl: 80 },
      { type: FoodType.SPEED_UP, weight: 5, ttl: 0 },
      { type: FoodType.SLOW_DOWN, weight: 3, ttl: 0 },
      { type: FoodType.SHRINK, weight: 2, ttl: 0 }
    ];
  }

  /**
   * 获取所有未被蛇身占据的可用坐标
   * @param {Object} snake 
   * @returns {CellCoordinate[]}
   */
  _getAvailableCells(snake) {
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
    return availableCells;
  }

  /**
   * 随机抽取一种食物类型配置
   * @returns {{type: string, ttl: number}}
   */
  _pickRandomItemConfig() {
    const totalWeight = this.weights.reduce((sum, item) => sum + item.weight, 0);
    let rand = Math.random() * totalWeight;
    for (const item of this.weights) {
      if (rand < item.weight) {
        return item;
      }
      rand -= item.weight;
    }
    return this.weights[0];
  }

  /**
   * 在剩余可用空网格中随机选取并实例化 Food
   * @param {Object} snake
   * @param {string} [forceType=null] 允许指定生成的食物类型（测试或保底使用）
   * @returns {Food|null} 当占满全屏时返回 null 表示通关
   */
  spawn(snake, forceType = null) {
    const availableCells = this._getAvailableCells(snake);
    if (availableCells.length === 0) {
      return null;
    }

    const randomIndex = Math.floor(Math.random() * availableCells.length);
    const chosenCoord = availableCells[randomIndex];

    if (forceType) {
      const match = this.weights.find(w => w.type === forceType) || { type: forceType, ttl: 0 };
      return new Food(chosenCoord, match.type, match.ttl);
    }

    const itemConfig = this._pickRandomItemConfig();
    return new Food(chosenCoord, itemConfig.type, itemConfig.ttl);
  }
}
