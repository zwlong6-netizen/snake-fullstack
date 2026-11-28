/**
 * @file: /Users/zwl/Desktop/test2/js/domain/services/FoodSpawner.js
 * @description: 食物防刷在蛇身的安全随机生成算法 (v2.0: 支持 MIDAS 点石成金技能高分道具翻倍)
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

    // 默认道具权重: 普通 80%, 金苹果 10% (限时80 ticks), 加速果 5%, 减速果 3%, 修剪剪刀 2%
    this.baseWeights = [
      { type: FoodType.APPLE, weight: 80, ttl: 0 },
      { type: FoodType.GOLDEN, weight: 10, ttl: 80 },
      { type: FoodType.SPEED_UP, weight: 5, ttl: 0 },
      { type: FoodType.SLOW_DOWN, weight: 3, ttl: 0 },
      { type: FoodType.SHRINK, weight: 2, ttl: 0 }
    ];
  }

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
   * @param {boolean} [hasMidas=false] 是否激活点石成金技能
   * @returns {{type: string, ttl: number}}
   */
  _pickRandomItemConfig(hasMidas = false) {
    let weights = this.baseWeights.map(w => ({ ...w }));
    if (hasMidas) {
      // 点石成金：特殊道具权重翻倍
      weights = weights.map(w => {
        if (w.type !== FoodType.APPLE) {
          return { ...w, weight: w.weight * 2 };
        }
        return w;
      });
    }

    const totalWeight = weights.reduce((sum, item) => sum + item.weight, 0);
    let rand = Math.random() * totalWeight;
    for (const item of weights) {
      if (rand < item.weight) {
        return item;
      }
      rand -= item.weight;
    }
    return weights[0];
  }

  /**
   * 安全生成下一颗食物
   * @param {Object} snake 
   * @param {string} [forceType=null] 
   * @param {boolean} [hasMidas=false] 
   * @returns {Food}
   */
  spawn(snake, forceType = null, hasMidas = false) {
    const availableCells = this._getAvailableCells(snake);
    if (availableCells.length === 0) {
      return new Food(new CellCoordinate(0, 0), FoodType.APPLE);
    }

    const randomIndex = Math.floor(Math.random() * availableCells.length);
    const chosenCoord = availableCells[randomIndex];

    if (forceType) {
      const matched = this.baseWeights.find(w => w.type === forceType);
      const ttl = matched ? matched.ttl : 0;
      return new Food(chosenCoord, forceType, ttl);
    }

    const itemConfig = this._pickRandomItemConfig(hasMidas);
    return new Food(chosenCoord, itemConfig.type, itemConfig.ttl);
  }
}
