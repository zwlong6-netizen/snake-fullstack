(function() {
'use strict';

// >>>>> File: js/common/Constants.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/common/Constants.js
 * @description: 业务与视听常量配置 (v1.2: 升级 Schema 1.2、昼夜主题及特殊道具枚举)
 */
const SCHEMA_VERSION = '1.2';

const STORAGE_KEYS = Object.freeze({
  PREFERENCES: 'snake_game_v1_preferences',
  LEADERBOARD: 'snake_game_v1_leaderboard',
  HIGHSCORE:   'snake_game_v1_highscore'
});

const DEFAULT_PREFERENCES = Object.freeze({
  version: SCHEMA_VERSION,
  theme: 'day', // v1.2 默认推荐白天明亮模式
  difficulty: 'normal',
  soundEnabled: true,
  bgmEnabled: true,
  lastPlayerName: 'Player 1'
});

const TICK_INTERVAL_MS = Object.freeze({
  easy: 180,
  normal: 120,
  hard: 75
});

/**
 * 食物与道具类型枚举
 */
const FoodType = Object.freeze({
  APPLE: 'apple',         // 普通红苹果 (常驻, +1节, 标准分)
  GOLDEN: 'golden',       // 金苹果 (限时 80 ticks, +1节, 3倍分)
  SPEED_UP: 'speed_up',   // 烈火加速果 (常驻, +1节, 移速+35% 持续40 ticks)
  SLOW_DOWN: 'slow_down', // 寒冰减速果 (常驻, +1节, 移速-35% 持续40 ticks)
  SHRINK: 'shrink'        // 缩身剪刀果 (常驻, 身长减3节保底3, 标准分)
});

// >>>>> File: js/domain/models/CellCoordinate.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/CellCoordinate.js
 * @description: 离散网格单元格坐标不可变值对象
 */
class CellCoordinate {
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

// >>>>> File: js/domain/models/Direction.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/Direction.js
 * @description: 移动方向枚举与反向判定
 */
const Direction = Object.freeze({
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

// >>>>> File: js/domain/models/Food.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/Food.js
 * @description: 增强版食物值对象，携带道具类型与倒计时属性 (v1.2)
 */





class Food {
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

// >>>>> File: js/domain/models/Snake.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/Snake.js
 * @description: 蛇实体，严格封装节点状态与移动进食行为 (v1.2 增补安全修剪方法 shrink)
 */



class Snake {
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

  move(nextHead) {
    this._segments.unshift(nextHead);
    this._segments.pop();
  }

  growAndMove(nextHead) {
    this._segments.unshift(nextHead);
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

// >>>>> File: js/domain/services/CollisionDetector.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/domain/services/CollisionDetector.js
 * @description: 碰撞检测纯领域服务
 */



class CollisionDetector {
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

// >>>>> File: js/domain/services/FoodSpawner.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/domain/services/FoodSpawner.js
 * @description: 食物防刷在蛇身的安全随机生成算法 (v1.2 道具权重抽奖轮盘)
 */



class FoodSpawner {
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

// >>>>> File: js/domain/models/GameSession.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/GameSession.js
 * @description: 单局游戏会话聚合根，管理生命周期与状态跃迁 (v1.2: 道具生效与时钟衰退、Buff调度)
 */





const SessionState = Object.freeze({
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY'
});

class GameSession {
  /**
   * @param {Object} options
   * @param {string} [options.difficulty='normal'] - 'easy' | 'normal' | 'hard'
   * @param {Object} options.collisionDetector
   * @param {Object} options.foodSpawner
   */
  constructor({ difficulty = 'normal', collisionDetector, foodSpawner }) {
    this.id = 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    this.difficulty = difficulty;
    this.state = SessionState.READY;
    this.score = 0;
    this.collisionDetector = collisionDetector;
    this.foodSpawner = foodSpawner;

    // 当前处于激活状态的速度 Buff: { type: 'speed_up' | 'slow_down' | null, remainingTicks: 0 }
    this.activeBuff = null;

    // 初始化蛇身：默认头部(9, 10), 身体(8, 10), (7, 10)，朝向 RIGHT
    const initHead = new CellCoordinate(9, 10);
    const initBody1 = new CellCoordinate(8, 10);
    const initBody2 = new CellCoordinate(7, 10);
    this.snake = new Snake([initHead, initBody1, initBody2], Direction.RIGHT);

    // 生成首个食物 (开局首颗保证为普通苹果)
    this.food = this.foodSpawner.spawn(this.snake, FoodType.APPLE);

    // 难度得分基数映射
    this.scoreMap = Object.freeze({
      easy: 10,
      normal: 20,
      hard: 30
    });
  }

  start() {
    if (this.state === SessionState.READY) {
      this.state = SessionState.PLAYING;
      return true;
    }
    return false;
  }

  pause() {
    if (this.state === SessionState.PLAYING) {
      this.state = SessionState.PAUSED;
      return true;
    }
    return false;
  }

  resume() {
    if (this.state === SessionState.PAUSED) {
      this.state = SessionState.PLAYING;
      return true;
    }
    return false;
  }

  changeDirection(newDirection) {
    if (this.state !== SessionState.PLAYING) return false;
    return this.snake.changeDirection(newDirection);
  }

  /**
   * 核心驱动步进：每个 Tick 触发一次
   * @returns {Object} 步进结果包 { type, score, pointsAdded, food, reason, head, buff, foodType }
   */
  step() {
    if (this.state !== SessionState.PLAYING) {
      return { type: 'NOOP' };
    }

    // 1. 食物生命期衰减与超时处理 (如金苹果 80 ticks)
    if (this.food && this.food.isTemporary) {
      const nextFoodState = this.food.decay();
      if (!nextFoodState) {
        // 限时到期消失，重新生成一颗普通苹果保底
        this.food = this.foodSpawner.spawn(this.snake, FoodType.APPLE);
      } else {
        this.food = nextFoodState;
      }
    }

    // 2. 推进生效中的移速 Buff 倒计时
    if (this.activeBuff) {
      this.activeBuff.remainingTicks--;
      if (this.activeBuff.remainingTicks <= 0) {
        this.activeBuff = null;
      }
    }

    const nextHead = this.snake.peekNextHead();

    // 3. 边界撞墙检查
    if (this.collisionDetector.isOutOfBounds(nextHead)) {
      this.state = SessionState.GAME_OVER;
      return { type: 'COLLISION', reason: 'WALL', score: this.score, buff: this.activeBuff };
    }

    // 4. 自咬检查
    if (this.collisionDetector.isSelfBite(nextHead, this.snake)) {
      this.state = SessionState.GAME_OVER;
      return { type: 'COLLISION', reason: 'SELF', score: this.score, buff: this.activeBuff };
    }

    // 5. 进食判定与不同道具效果结算
    if (this.food && (this.food.occupies ? this.food.occupies(nextHead) : nextHead.equals(this.food))) {
      const eatenFoodType = this.food.type || FoodType.APPLE;
      const basePoints = this.scoreMap[this.difficulty] || 20;
      let points = basePoints;

      // 依据食物种类执行道具效果
      switch (eatenFoodType) {
        case FoodType.GOLDEN:
          // 金苹果：3 倍暴击得分，正常长 1 节
          points = basePoints * 3;
          this.snake.growAndMove(nextHead);
          break;

        case FoodType.SPEED_UP:
          // 烈火加速果：标准得分，长 1 节，赋予 40 ticks 加速 Buff
          this.snake.growAndMove(nextHead);
          this.activeBuff = { type: FoodType.SPEED_UP, remainingTicks: 40 };
          break;

        case FoodType.SLOW_DOWN:
          // 寒冰减速果：标准得分，长 1 节，赋予 40 ticks 减速 Buff
          this.snake.growAndMove(nextHead);
          this.activeBuff = { type: FoodType.SLOW_DOWN, remainingTicks: 40 };
          break;

        case FoodType.SHRINK:
          // 缩身剪刀果：标准移动一格（先前进），随后修剪身长 3 节 (保底 3 节)
          this.snake.move(nextHead);
          this.snake.shrink(3, 3);
          break;

        case FoodType.APPLE:
        default:
          // 普通红苹果：标准得分，长 1 节
          this.snake.growAndMove(nextHead);
          break;
      }

      this.score += points;

      const nextFood = this.foodSpawner.spawn(this.snake);
      if (!nextFood) {
        this.state = SessionState.VICTORY;
        return { type: 'VICTORY', score: this.score, buff: this.activeBuff };
      }
      this.food = nextFood;
      return {
        type: 'FOOD_EATEN',
        score: this.score,
        pointsAdded: points,
        food: this.food,
        foodType: eatenFoodType,
        buff: this.activeBuff
      };
    }

    // 6. 普通移动
    this.snake.move(nextHead);
    return { type: 'MOVED', head: nextHead, buff: this.activeBuff };
  }
}

// >>>>> File: js/infrastructure/storage/InMemoryStorageAdapter.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/infrastructure/storage/InMemoryStorageAdapter.js
 * @description: 内存降级存储适配器（用于无痕模式或配额满时无缝替换）
 */
class InMemoryStorageAdapter {
  constructor() {
    this._store = new Map();
  }

  /**
   * @param {string} key 
   * @returns {string|null}
   */
  getItem(key) {
    if (this._store.has(key)) {
      return this._store.get(key);
    }
    return null;
  }

  /**
   * @param {string} key 
   * @param {string} value 
   */
  setItem(key, value) {
    this._store.set(key, String(value));
  }

  /**
   * @param {string} key 
   */
  removeItem(key) {
    this._store.delete(key);
  }

  clear() {
    this._store.clear();
  }
}

// >>>>> File: js/infrastructure/storage/LocalStorageAdapter.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/infrastructure/storage/LocalStorageAdapter.js
 * @description: 本地存储适配器，具备 JSON 异常兜底、Schema 1.0->1.1->1.2 自动迁移与降级保护
 */





class LocalStorageAdapter {
  constructor(storageBackend = null) {
    this._memoryFallback = new InMemoryStorageAdapter();
    this._isFallbackActive = false;

    if (storageBackend) {
      this._backend = storageBackend;
    } else {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const testKey = '__storage_probe__';
          window.localStorage.setItem(testKey, '1');
          window.localStorage.removeItem(testKey);
          this._backend = window.localStorage;
        } else {
          this._backend = this._memoryFallback;
          this._isFallbackActive = true;
        }
      } catch (e) {
        console.warn('[LocalStorageAdapter] localStorage 不可用，降级为内存存储模式', e);
        this._backend = this._memoryFallback;
        this._isFallbackActive = true;
      }
    }
  }

  get isFallbackActive() {
    return this._isFallbackActive;
  }

  _safeGetRaw(key) {
    try {
      return this._backend.getItem(key);
    } catch (e) {
      console.warn(`[LocalStorageAdapter] 读取 key=${key} 失败，降级读取`, e);
      return this._memoryFallback.getItem(key);
    }
  }

  _safeSetRaw(key, value) {
    try {
      this._backend.setItem(key, value);
    } catch (e) {
      console.warn(`[LocalStorageAdapter] 写入 key=${key} 失败，降级至内存存储`, e);
      this._isFallbackActive = true;
      this._memoryFallback.setItem(key, value);
    }
  }

  _safeRemoveRaw(key) {
    try {
      this._backend.removeItem(key);
    } catch (e) {
      this._memoryFallback.removeItem(key);
    }
  }

  /**
   * 读取偏好设置，并执行 Schema 1.0 / 1.1 -> 1.2 自动无损升级
   * @returns {Object}
   */
  getPreferences() {
    const raw = this._safeGetRaw(STORAGE_KEYS.PREFERENCES);
    if (!raw) {
      return { ...DEFAULT_PREFERENCES };
    }
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null) {
        return { ...DEFAULT_PREFERENCES };
      }

      let upgraded = false;

      // 检查版本与字段完整性进行平滑升级
      if (parsed.version !== SCHEMA_VERSION) {
        parsed.version = SCHEMA_VERSION;
        upgraded = true;
      }

      // v1.1 增补 bgmEnabled
      if (typeof parsed.bgmEnabled === 'undefined') {
        parsed.bgmEnabled = true;
        upgraded = true;
      }

      // v1.2 主题合法性与映射 (day / night / classic / neon / retro)
      const validThemes = ['day', 'night', 'neon', 'classic', 'retro'];
      if (!validThemes.includes(parsed.theme)) {
        parsed.theme = 'day';
        upgraded = true;
      }

      const merged = Object.assign({}, DEFAULT_PREFERENCES, parsed);
      if (upgraded) {
        this.savePreferences(merged); // 自动无损持久化回写
      }
      return merged;
    } catch (e) {
      console.warn('[LocalStorageAdapter] 用户偏好 JSON 损坏，已重置为默认值', e);
      this.savePreferences(DEFAULT_PREFERENCES);
      return { ...DEFAULT_PREFERENCES };
    }
  }

  savePreferences(prefs) {
    const safePrefs = Object.assign({}, DEFAULT_PREFERENCES, prefs, { version: SCHEMA_VERSION });
    this._safeSetRaw(STORAGE_KEYS.PREFERENCES, JSON.stringify(safePrefs));
  }

  getHighScore() {
    const raw = this._safeGetRaw(STORAGE_KEYS.HIGHSCORE);
    if (!raw) return 0;
    const val = parseInt(raw, 10);
    return isNaN(val) || val < 0 ? 0 : val;
  }

  saveHighScore(score) {
    const num = Math.max(0, Math.floor(Number(score) || 0));
    this._safeSetRaw(STORAGE_KEYS.HIGHSCORE, String(num));
  }

  getLeaderboard() {
    const raw = this._safeGetRaw(STORAGE_KEYS.LEADERBOARD);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed
        .filter(item => item && typeof item.score === 'number' && typeof item.playerName === 'string')
        .slice(0, 10);
    } catch (e) {
      console.warn('[LocalStorageAdapter] 排行榜 JSON 损坏，重置为空列表', e);
      this.saveLeaderboard([]);
      return [];
    }
  }

  saveLeaderboard(list) {
    if (!Array.isArray(list)) list = [];
    const validTop10 = list.slice(0, 10);
    this._safeSetRaw(STORAGE_KEYS.LEADERBOARD, JSON.stringify(validTop10));
  }

  clearLeaderboard() {
    this._safeRemoveRaw(STORAGE_KEYS.LEADERBOARD);
    this._safeSetRaw(STORAGE_KEYS.HIGHSCORE, '0');
  }
}

// >>>>> File: js/infrastructure/audio/BgmSynthesizer.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/infrastructure/audio/BgmSynthesizer.js
 * @description: 原生 Web Audio 8-bit 复古程序化 BGM 合成器 (Lookahead 调度器 + 双音轨 + 状态滤波器)
 */
class BgmSynthesizer {
  /**
   * @param {AudioContext} audioCtx 
   */
  constructor(audioCtx) {
    this.ctx = audioCtx;
    this.isPlaying = false;
    this.isMuted = false;
    this.volume = 0.28;

    // 节拍与调度参数 (128 BPM, 4/4 拍)
    this.bpm = 128;
    this.noteDuration = 60 / this.bpm / 4; // 16分音符时长 ~0.117s
    this.lookaheadMs = 25.0; // 调度循环间隔
    this.scheduleAheadTime = 0.1; // 预排程时间窗 100ms
    this.currentNoteIndex = 0;
    this.nextNoteTime = 0.0;
    this.timerId = null;

    // 节点总线
    this.masterGain = null;
    this.filter = null;
    if (this.ctx) {
      this._initNodes();
    }

    // 8 小节 16 分音符旋律 (A 小调五声音阶，0 代表休止符)
    this.melodyPattern = [
      440.00, 0, 523.25, 0, 587.33, 0, 659.25, 587.33,
      523.25, 0, 440.00, 0, 392.00, 0, 440.00, 0,
      440.00, 0, 523.25, 0, 659.25, 0, 783.99, 659.25,
      587.33, 0, 523.25, 0, 587.33, 0, 659.25, 0,
      659.25, 0, 587.33, 0, 523.25, 0, 440.00, 392.00,
      440.00, 0, 523.25, 0, 587.33, 0, 523.25, 0,
      392.00, 0, 440.00, 0, 523.25, 0, 440.00, 392.00,
      329.63, 0, 392.00, 0, 440.00, 0, 0, 0
    ];

    // Bass 低音走向
    this.bassPattern = [
      110.00, 0, 110.00, 0, 130.81, 0, 130.81, 0,
      146.83, 0, 146.83, 0, 110.00, 0, 110.00, 0,
      110.00, 0, 110.00, 0, 130.81, 0, 130.81, 0,
      146.83, 0, 146.83, 0, 164.81, 0, 164.81, 0,
      164.81, 0, 164.81, 0, 146.83, 0, 146.83, 0,
      130.81, 0, 130.81, 0, 110.00, 0, 110.00, 0,
      98.00,  0, 98.00,  0, 110.00, 0, 110.00, 0,
      82.41,  0, 82.41,  0, 110.00, 0, 0, 0
    ];
  }

  _initNodes() {
    if (!this.ctx || this.masterGain) return;
    this.masterGain = this.ctx.createGain();
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 4000;

    this.masterGain.connect(this.filter);
    this.filter.connect(this.ctx.destination);
  }

  setContext(audioCtx) {
    this.ctx = audioCtx;
    this._initNodes();
  }

  setMuted(muted) {
    this.isMuted = !!muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0.0 : this.volume, now);
    }
  }

  start() {
    if (this.isPlaying) return;
    if (!this.ctx) return;
    this._initNodes();

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    this.isPlaying = true;
    this.currentNoteIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.filter.frequency.setValueAtTime(4000, this.ctx.currentTime);
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0.0 : this.volume, this.ctx.currentTime);

    this.timerId = setInterval(() => this._scheduler(), this.lookaheadMs);
  }

  pause() {
    if (!this.isPlaying || !this.ctx) return;
    // 暂停：低通滤波切到 350Hz 沉闷定格
    const now = this.ctx.currentTime;
    this.filter.frequency.exponentialRampToValueAtTime(350, now + 0.15);
  }

  resume() {
    if (!this.isPlaying) {
      this.start();
      return;
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.filter.frequency.exponentialRampToValueAtTime(4000, now + 0.15);
  }

  stop() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  /**
   * 触发游戏结束降调滑音音效 (400ms 指数下坠至 40Hz)
   */
  triggerGameOverDrop() {
    if (!this.isPlaying || !this.ctx) return;
    this.stop();

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.4);

      gain.gain.setValueAtTime(this.isMuted ? 0 : this.volume * 0.8, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.4);

      osc.connect(gain);
      gain.connect(this.filter);

      osc.start(now);
      osc.stop(now + 0.4);
    } catch (e) {
      // 容错防抛
    }
  }

  _scheduler() {
    if (!this.isPlaying || !this.ctx) return;
    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
      this._scheduleNote(this.currentNoteIndex, this.nextNoteTime);
      this._advanceNote();
    }
  }

  _scheduleNote(index, time) {
    if (!this.ctx || !this.masterGain) return;
    const melodyFreq = this.melodyPattern[index];
    const bassFreq = this.bassPattern[index];

    // 1. 旋律音符 (方波)
    if (melodyFreq > 0) {
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(melodyFreq, time);

        gain.gain.setValueAtTime(0.18, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + this.noteDuration * 0.85);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(time);
        osc.stop(time + this.noteDuration);
      } catch (e) {}
    }

    // 2. Bass 低音音符 (三角波)
    if (bassFreq > 0) {
      try {
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bassOsc.type = 'triangle';
        bassOsc.frequency.setValueAtTime(bassFreq, time);

        bassGain.gain.setValueAtTime(0.24, time);
        bassGain.gain.exponentialRampToValueAtTime(0.01, time + this.noteDuration * 0.95);

        bassOsc.connect(bassGain);
        bassGain.connect(this.masterGain);
        bassOsc.start(time);
        bassOsc.stop(time + this.noteDuration);
      } catch (e) {}
    }
  }

  _advanceNote() {
    this.nextNoteTime += this.noteDuration;
    this.currentNoteIndex = (this.currentNoteIndex + 1) % this.melodyPattern.length;
  }
}

// >>>>> File: js/infrastructure/audio/WebAudioEngine.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/infrastructure/audio/WebAudioEngine.js
 * @description: Web Audio 统一音频门面 (v1.2: 增补特殊道具金苹果、加速果、减速果、修剪剪刀音效)
 */


class WebAudioEngine {
  constructor() {
    this.ctx = null;
    this.soundEnabled = true;
    this.bgmEnabled = true;
    this.bgm = null;
  }

  initContext() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        if (this.bgm) {
          this.bgm.setContext(this.ctx);
        } else {
          this.bgm = new BgmSynthesizer(this.ctx);
          this.bgm.setMuted(!this.bgmEnabled);
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = !!enabled;
  }

  setBgmEnabled(enabled) {
    this.bgmEnabled = !!enabled;
    if (this.bgm) {
      this.bgm.setMuted(!this.bgmEnabled);
    }
  }

  startBgm() {
    this.initContext();
    if (this.bgm) {
      this.bgm.start();
    }
  }

  pauseBgm() {
    if (this.bgm) {
      this.bgm.pause();
    }
  }

  resumeBgm() {
    if (this.bgm) {
      this.bgm.resume();
    }
  }

  stopBgm() {
    if (this.bgm) {
      this.bgm.stop();
    }
  }

  triggerBgmGameOver() {
    if (this.bgm) {
      this.bgm.triggerGameOverDrop();
    }
  }

  /**
   * 普通进食音效：正弦波 600Hz 快速线性跃升至 880Hz（0.08 秒）
   */
  playEatSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.linearRampToValueAtTime(880, now + 0.08);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.08);
    } catch (e) {}
  }

  /**
   * 金苹果吞食音效：高昂双音琶音 (方波 880Hz -> 1174Hz, 0.15s)
   */
  playGoldenEatSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1174.66, now + 0.07);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {}
  }

  /**
   * 加速果吞食音效：向上推背滑音 (锯齿波 400Hz -> 820Hz, 0.12s)
   */
  playSpeedUpSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.exponentialRampToValueAtTime(820, now + 0.12);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.12);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.12);
    } catch (e) {}
  }

  /**
   * 减速果吞食音效：向下柔和滑音 (正弦波 600Hz -> 300Hz, 0.15s)
   */
  playSlowDownSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.linearRampToValueAtTime(300, now + 0.15);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {}
  }

  /**
   * 修剪剪刀果吞食音效：连续两次清脆咔哒声 (方波 520Hz, 0.08s)
   */
  playShrinkSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      [0, 0.04].forEach(offset => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(520, now + offset);

        gain.gain.setValueAtTime(0.2, now + offset);
        gain.gain.linearRampToValueAtTime(0.01, now + offset + 0.03);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + offset);
        osc.stop(now + offset + 0.03);
      });
    } catch (e) {}
  }

  /**
   * 死亡音效：锯齿波 320Hz 骤降至 65Hz 指数衰减（0.30 秒）
   */
  playGameOverSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.3);

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.3);
    } catch (e) {}
  }

  /**
   * 按钮点击音效：短促方波 440Hz（0.03 秒）
   */
  playClickSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(440, now);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.03);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.03);
    } catch (e) {}
  }

  /**
   * 创下纪录/上榜音效：三角波 523Hz(C5) -> 659Hz(E5) -> 784Hz(G5) 向上琶音
   */
  playRecordSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99];
      const stepDuration = 0.1;

      notes.forEach((freq, idx) => {
        const startTime = now + idx * stepDuration;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.2, startTime);
        gain.gain.linearRampToValueAtTime(0.01, startTime + stepDuration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + stepDuration);
      });
    } catch (e) {}
  }
}

// >>>>> File: js/presentation/Particle.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/Particle.js
 * @description: 粒子对象池复用实体 (零堆内存增量分配)
 */
class Particle {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.radius = 0;
    this.color = '#00f3ff';
    this.life = 0;
    this.maxLife = 30;
    this.gravity = 0.05;
    this.drag = 0.96; // 空气阻尼
    this.active = false;
  }

  reset(x, y, vx, vy, radius, color, maxLife = 30) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.color = color;
    this.maxLife = maxLife;
    this.life = maxLife;
    this.active = true;
  }

  update() {
    if (!this.active) return;
    this.vx *= this.drag;
    this.vy = this.vy * this.drag + this.gravity;
    this.x += this.vx;
    this.y += this.vy;
    this.life--;
    if (this.life <= 0) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active) return;
    const progress = this.life / this.maxLife; // 1.0 -> 0.0
    const alpha = Math.max(0, progress);
    const size = Math.max(0.5, this.radius * progress);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 8;
    ctx.shadowColor = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// >>>>> File: js/presentation/ParticleSystem.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/ParticleSystem.js
 * @description: 粒子系统对象池与爆破发射器 (定长 200 粒子，零 GC 压力)
 */


class ParticleSystem {
  constructor(maxParticles = 200) {
    this.pool = Array.from({ length: maxParticles }, () => new Particle());
  }

  /**
   * 触发进食爆破 (喷射 18~24 颗火花微粒子)
   * @param {number} x 画布逻辑坐标 X
   * @param {number} y 画布逻辑坐标 Y
   * @param {string} [color='#ff0055'] 粒子色彩
   */
  spawnEatBurst(x, y, color = '#ff0055') {
    const count = 18 + Math.floor(Math.random() * 7);
    for (let i = 0; i < count; i++) {
      const p = this._acquire();
      if (!p) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 3.5;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const radius = 2.5 + Math.random() * 2.0;
      const maxLife = 20 + Math.floor(Math.random() * 15);
      p.reset(x, y, vx, vy, radius, color, maxLife);
    }
  }

  /**
   * 触发死亡蛇身逐节解体连锁光爆 (每节 8 颗火花)
   * @param {Array<{x: number, y: number}>} segmentPixelCoords 蛇身各节像素坐标
   * @param {string} [headColor='#00f3ff']
   * @param {string} [bodyColor='#b026ff']
   */
  spawnDeathShatter(segmentPixelCoords, headColor = '#00f3ff', bodyColor = '#b026ff') {
    if (!Array.isArray(segmentPixelCoords)) return;
    segmentPixelCoords.forEach((seg, index) => {
      const color = index === 0 ? headColor : bodyColor;
      const count = 8;
      for (let i = 0; i < count; i++) {
        const p = this._acquire();
        if (!p) break;
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 4.0;
        p.reset(
          seg.x,
          seg.y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          2.0 + Math.random() * 2.5,
          color,
          30 + Math.floor(Math.random() * 20)
        );
      }
    });
  }

  update() {
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].active) {
        this.pool[i].update();
      }
    }
  }

  draw(ctx) {
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].active) {
        this.pool[i].draw(ctx);
      }
    }
  }

  clear() {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
    }
  }

  _acquire() {
    return this.pool.find(p => !p.active) || null;
  }
}

// >>>>> File: js/presentation/ScreenShaker.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/ScreenShaker.js
 * @description: 屏幕微震颤反馈控制器 (受控位移 ±3px，150ms 安全持续，防止频闪)
 */
class ScreenShaker {
  /**
   * @param {HTMLElement} targetElement 
   */
  constructor(targetElement) {
    this.target = targetElement;
    this.isShaking = false;
    this.timerId = null;
    this.rafId = null;
  }

  /**
   * 触发微震反馈
   * @param {number} [durationMs=150]
   * @param {number} [intensity=3]
   */
  shake(durationMs = 150, intensity = 3) {
    if (!this.target) return;
    this.stop();
    this.isShaking = true;
    const startTime = performance.now();

    const applyFrame = (now) => {
      if (!this.isShaking) return;
      const elapsed = now - startTime;
      if (elapsed >= durationMs) {
        this.stop();
        return;
      }

      // 衰减比例 1.0 -> 0.0
      const damping = 1 - (elapsed / durationMs);
      const offsetX = (Math.random() * 2 - 1) * intensity * damping;
      const offsetY = (Math.random() * 2 - 1) * intensity * damping;

      this.target.style.transform = `translate(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px)`;
      this.rafId = requestAnimationFrame(applyFrame);
    };

    this.rafId = requestAnimationFrame(applyFrame);
  }

  stop() {
    this.isShaking = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.target) {
      this.target.style.transform = 'translate(0, 0)';
    }
  }
}

// >>>>> File: js/presentation/CanvasRenderer.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/CanvasRenderer.js
 * @description: Canvas 网格高频渲染引擎 (v1.2: 昼夜双主题、5类特殊道具食物专属材质图标与光晕)
 */


const THEME_PALETTES = Object.freeze({
  day: {
    bg: '#ffffff',
    grid: 'rgba(0, 0, 0, 0.04)',
    snakeHead: '#0052cc',
    snakeHeadGlow: 'rgba(0, 82, 204, 0.4)',
    snakeBodyStart: '#0052cc',
    snakeBodyEnd: '#00b894',
    snakeEye: '#ffffff',
    snakePupil: '#1a202c',
    food: '#ff334b',
    foodGlow: 'rgba(255, 51, 75, 0.4)'
  },
  night: {
    bg: '#0a0b12',
    grid: 'rgba(0, 243, 255, 0.07)',
    snakeHead: '#00f3ff',
    snakeHeadGlow: 'rgba(0, 243, 255, 0.85)',
    snakeBodyStart: '#00f3ff',
    snakeBodyEnd: '#b026ff',
    snakeEye: '#ffffff',
    snakePupil: '#0d0f18',
    food: '#ff0055',
    foodGlow: 'rgba(255, 0, 85, 0.85)'
  },
  neon: {
    bg: '#0a0b12',
    grid: 'rgba(0, 243, 255, 0.07)',
    snakeHead: '#00f3ff',
    snakeHeadGlow: 'rgba(0, 243, 255, 0.85)',
    snakeBodyStart: '#00f3ff',
    snakeBodyEnd: '#b026ff',
    snakeEye: '#ffffff',
    snakePupil: '#0d0f18',
    food: '#ff0055',
    foodGlow: 'rgba(255, 0, 85, 0.85)'
  },
  classic: {
    bg: '#121212',
    grid: 'rgba(76, 175, 80, 0.08)',
    snakeHead: '#4CAF50',
    snakeHeadGlow: 'rgba(76, 175, 80, 0.5)',
    snakeBodyStart: '#4CAF50',
    snakeBodyEnd: '#81C784',
    snakeEye: '#ffffff',
    snakePupil: '#121212',
    food: '#F44336',
    foodGlow: 'rgba(244, 67, 54, 0.6)'
  },
  retro: {
    bg: '#8b956d',
    grid: 'rgba(31, 36, 10, 0.12)',
    snakeHead: '#1f240a',
    snakeHeadGlow: 'transparent',
    snakeBodyStart: '#1f240a',
    snakeBodyEnd: '#2d3510',
    snakeEye: '#8b956d',
    snakePupil: '#1f240a',
    food: '#0f1304',
    foodGlow: 'transparent'
  }
});

class CanvasRenderer {
  constructor(canvas, theme = 'day', particleSystem = null) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.gridWidth = 20;
    this.gridHeight = 20;
    this.cellSize = 30; // 600 / 20 = 30px
    this.theme = theme;
    this.particles = particleSystem;
  }

  setTheme(themeName) {
    if (THEME_PALETTES[themeName]) {
      this.theme = themeName;
    }
  }

  setParticleSystem(particleSystem) {
    this.particles = particleSystem;
  }

  render(session, timestamp = performance.now()) {
    if (!this.ctx || !session) return;

    const palette = THEME_PALETTES[this.theme] || THEME_PALETTES.day;
    const width = this.canvas.width;
    const height = this.canvas.height;

    // 1. 清空画布并绘制背景
    this.ctx.fillStyle = palette.bg;
    this.ctx.fillRect(0, 0, width, height);

    // 2. 绘制微暗网格
    this.ctx.strokeStyle = palette.grid;
    this.ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += this.cellSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
      this.ctx.stroke();
    }
    for (let y = 0; y <= height; y += this.cellSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
      this.ctx.stroke();
    }

    // 3. 绘制特殊食物与道具
    if (session.food) {
      this._renderFoodItem(session.food, palette, timestamp);
    }

    // 4. 绘制蛇身 (渐变流光 + 灵动朝向眼)
    if (session.snake) {
      this._renderSnake(session.snake, palette);
    }

    // 5. 绘制上层粒子 (爆裂火花)
    if (this.particles) {
      this.particles.draw(this.ctx);
    }
  }

  _renderFoodItem(food, palette, now) {
    const px = food.x * this.cellSize;
    const py = food.y * this.cellSize;
    const baseRadius = this.cellSize / 2 - 3;
    const cx = px + this.cellSize / 2;
    const cy = py + this.cellSize / 2;

    const type = food.type || FoodType.APPLE;

    // 正弦波 1.5Hz 呼吸脉冲缩放
    let pulseRate = 0.009;
    // 若金苹果倒计时最后 20 ticks，脉冲加速频闪
    if (food.isTemporary && food.ttl <= 20) {
      pulseRate = 0.025;
    }
    const pulse = Math.sin(now * pulseRate);
    const currentRadius = baseRadius + pulse * 1.6;

    this.ctx.save();

    // 根据不同食物道具类型配置色彩与光效
    let mainColor = palette.food;
    let glowColor = palette.foodGlow;
    let symbol = '';

    switch (type) {
      case FoodType.GOLDEN:
        mainColor = '#ffd700';
        glowColor = 'rgba(255, 215, 0, 0.85)';
        symbol = '★';
        break;
      case FoodType.SPEED_UP:
        mainColor = '#ff6600';
        glowColor = 'rgba(255, 102, 0, 0.8)';
        symbol = '⚡';
        break;
      case FoodType.SLOW_DOWN:
        mainColor = '#00ccff';
        glowColor = 'rgba(0, 204, 255, 0.8)';
        symbol = '❄';
        break;
      case FoodType.SHRINK:
        mainColor = '#00ff88';
        glowColor = 'rgba(0, 255, 136, 0.8)';
        symbol = '✂';
        break;
      case FoodType.APPLE:
      default:
        mainColor = palette.food;
        glowColor = palette.foodGlow;
        break;
    }

    if (glowColor !== 'transparent') {
      this.ctx.shadowColor = glowColor;
      this.ctx.shadowBlur = 12 + pulse * 4;
    }

    this.ctx.fillStyle = mainColor;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, Math.max(2, currentRadius), 0, Math.PI * 2);
    this.ctx.fill();

    // 外晕扩散环
    if (this.theme !== 'retro') {
      this.ctx.strokeStyle = mainColor;
      this.ctx.lineWidth = 1.2;
      this.ctx.globalAlpha = 0.4 + pulse * 0.2;
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, currentRadius + 3, 0, Math.PI * 2);
      this.ctx.stroke();
    }

    // 绘制特殊道具内嵌符文 (★, ⚡, ❄, ✂)
    if (symbol) {
      this.ctx.globalAlpha = 1.0;
      this.ctx.fillStyle = (type === FoodType.GOLDEN) ? '#332200' : '#ffffff';
      this.ctx.font = 'bold 12px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(symbol, cx, cy);
    } else {
      // 普通苹果高光点
      this.ctx.globalAlpha = 0.6;
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(cx - baseRadius * 0.3, cy - baseRadius * 0.3, baseRadius * 0.25, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.restore();
  }

  _renderSnake(snake, palette) {
    const segments = snake.segments;
    const head = snake.head;
    const total = segments.length;

    // 绘制蛇身 (双色线性插值流光渐变)
    for (let i = 1; i < total; i++) {
      const seg = segments[i];
      const px = seg.x * this.cellSize;
      const py = seg.y * this.cellSize;
      const pad = 1.5;

      const t = (i - 1) / Math.max(1, total - 2);
      const bodyColor = this._interpolateColor(palette.snakeBodyStart, palette.snakeBodyEnd, t);

      this.ctx.save();
      if (this.theme === 'neon' || this.theme === 'night') {
        this.ctx.shadowColor = bodyColor;
        this.ctx.shadowBlur = 6;
      }
      this.ctx.fillStyle = bodyColor;
      this._roundRect(
        this.ctx,
        px + pad,
        py + pad,
        this.cellSize - pad * 2,
        this.cellSize - pad * 2,
        5
      );
      this.ctx.fill();
      this.ctx.restore();
    }

    // 绘制蛇头
    if (head) {
      const hx = head.x * this.cellSize;
      const hy = head.y * this.cellSize;
      const pad = 1;

      this.ctx.save();
      if (palette.snakeHeadGlow !== 'transparent') {
        this.ctx.shadowColor = palette.snakeHeadGlow;
        this.ctx.shadowBlur = 12;
      }
      this.ctx.fillStyle = palette.snakeHead;
      this._roundRect(
        this.ctx,
        hx + pad,
        hy + pad,
        this.cellSize - pad * 2,
        this.cellSize - pad * 2,
        6
      );
      this.ctx.fill();
      this.ctx.restore();

      // 绘制朝向双眼
      this._renderEyes(head, snake.currentDirection, palette);
    }
  }

  _renderEyes(head, direction, palette) {
    const hx = head.x * this.cellSize;
    const hy = head.y * this.cellSize;
    const size = this.cellSize;
    const eyeRadius = 3.2;
    const pupilRadius = 1.6;

    let eye1X, eye1Y, eye2X, eye2Y;
    let pupilOffX = 0, pupilOffY = 0;

    const dirName = direction ? direction.name : 'RIGHT';
    if (dirName === 'UP') {
      eye1X = hx + size * 0.28;
      eye1Y = hy + size * 0.28;
      eye2X = hx + size * 0.72;
      eye2Y = hy + size * 0.28;
      pupilOffY = -1;
    } else if (dirName === 'DOWN') {
      eye1X = hx + size * 0.28;
      eye1Y = hy + size * 0.72;
      eye2X = hx + size * 0.72;
      eye2Y = hy + size * 0.72;
      pupilOffY = 1;
    } else if (dirName === 'LEFT') {
      eye1X = hx + size * 0.28;
      eye1Y = hy + size * 0.28;
      eye2X = hx + size * 0.28;
      eye2Y = hy + size * 0.72;
      pupilOffX = -1;
    } else { // RIGHT
      eye1X = hx + size * 0.72;
      eye1Y = hy + size * 0.28;
      eye2X = hx + size * 0.72;
      eye2Y = hy + size * 0.72;
      pupilOffX = 1;
    }

    this.ctx.save();
    this.ctx.fillStyle = palette.snakeEye;
    this.ctx.beginPath();
    this.ctx.arc(eye1X, eye1Y, eyeRadius, 0, Math.PI * 2);
    this.ctx.arc(eye2X, eye2Y, eyeRadius, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = palette.snakePupil;
    this.ctx.beginPath();
    this.ctx.arc(eye1X + pupilOffX, eye1Y + pupilOffY, pupilRadius, 0, Math.PI * 2);
    this.ctx.arc(eye2X + pupilOffX, eye2Y + pupilOffY, pupilRadius, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();
  }

  _interpolateColor(c1, c2, factor) {
    if (c1 === c2 || !c1.startsWith('#') || !c2.startsWith('#')) return c1;
    const r1 = parseInt(c1.substr(1, 2), 16);
    const g1 = parseInt(c1.substr(3, 2), 16);
    const b1 = parseInt(c1.substr(5, 2), 16);

    const r2 = parseInt(c2.substr(1, 2), 16);
    const g2 = parseInt(c2.substr(3, 2), 16);
    const b2 = parseInt(c2.substr(5, 2), 16);

    const r = Math.round(r1 + (r2 - r1) * factor);
    const g = Math.round(g1 + (g2 - g1) * factor);
    const b = Math.round(b1 + (b2 - b1) * factor);

    return `rgb(${r}, ${g}, ${b})`;
  }

  _roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
}

// >>>>> File: js/presentation/UIManager.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/UIManager.js
 * @description: DOM 界面管理与控制 (v1.2: 增补昼夜模式快速切换按钮及图标联动)
 */
class UIManager {
  constructor() {
    this.dom = {};
  }

  initElements() {
    if (typeof document === 'undefined') return;

    this.dom = {
      scoreValue: document.getElementById('current-score'),
      highScoreValue: document.getElementById('high-score'),
      btnPlayPause: document.getElementById('btn-play-pause'),
      btnRestart: document.getElementById('btn-restart'),
      btnMute: document.getElementById('btn-mute'),
      btnBgm: document.getElementById('btn-bgm'),
      btnThemeToggle: document.getElementById('btn-theme-toggle'), // v1.2 增补昼夜切换
      btnLeaderboard: document.getElementById('btn-leaderboard'),
      btnSettings: document.getElementById('btn-settings'),

      readyOverlay: document.getElementById('ready-overlay'),
      pauseOverlay: document.getElementById('pause-overlay'),

      gameOverModal: document.getElementById('gameover-modal'),
      modalTitle: document.getElementById('modal-title'),
      modalFinalScore: document.getElementById('modal-final-score'),
      rankFormContainer: document.getElementById('rank-form-container'),
      playerNameInput: document.getElementById('player-name-input'),
      btnSubmitRank: document.getElementById('btn-submit-rank'),
      btnPlayAgain: document.getElementById('btn-play-again'),

      leaderboardModal: document.getElementById('leaderboard-modal'),
      leaderboardList: document.getElementById('leaderboard-list'),
      btnClearLeaderboard: document.getElementById('btn-clear-leaderboard'),
      btnCloseLeaderboard: document.getElementById('btn-close-leaderboard'),

      settingsModal: document.getElementById('settings-modal'),
      selectTheme: document.getElementById('select-theme'),
      selectDifficulty: document.getElementById('select-difficulty'),
      toggleSound: document.getElementById('toggle-sound'),
      toggleBgm: document.getElementById('toggle-bgm'),
      btnCloseSettings: document.getElementById('btn-close-settings'),

      mobileControls: document.getElementById('mobile-controls')
    };
  }

  updateScoreboard(currentScore, highScore) {
    if (this.dom.scoreValue) {
      this.dom.scoreValue.textContent = String(currentScore);
      this.dom.scoreValue.classList.remove('score-bump');
      void this.dom.scoreValue.offsetWidth;
      this.dom.scoreValue.classList.add('score-bump');
    }
    if (this.dom.highScoreValue) {
      this.dom.highScoreValue.textContent = String(highScore);
    }
  }

  onGameStateChange(state) {
    if (this.dom.btnPlayPause) {
      if (state === 'PLAYING') {
        this.dom.btnPlayPause.textContent = '暂停 (P)';
        this.dom.btnPlayPause.setAttribute('aria-label', '暂停游戏');
      } else if (state === 'PAUSED') {
        this.dom.btnPlayPause.textContent = '继续 (P)';
        this.dom.btnPlayPause.setAttribute('aria-label', '继续游戏');
      } else {
        this.dom.btnPlayPause.textContent = '开始 (空格)';
        this.dom.btnPlayPause.setAttribute('aria-label', '开始游戏');
      }
    }

    if (this.dom.readyOverlay) {
      this.dom.readyOverlay.classList.toggle('hidden', state !== 'READY');
    }
    if (this.dom.pauseOverlay) {
      this.dom.pauseOverlay.classList.toggle('hidden', state !== 'PAUSED');
    }
  }

  showGameOverModal({ isVictory, score, isEligible, defaultName = 'Player 1' }) {
    if (!this.dom.gameOverModal) return;

    if (this.dom.modalTitle) {
      this.dom.modalTitle.textContent = isVictory ? '🏆 恭喜通关！' : '💀 游戏结束 (Game Over)';
    }
    if (this.dom.modalFinalScore) {
      this.dom.modalFinalScore.textContent = String(score);
    }

    if (this.dom.rankFormContainer) {
      if (isEligible) {
        this.dom.rankFormContainer.classList.remove('hidden');
        if (this.dom.playerNameInput) {
          this.dom.playerNameInput.value = defaultName;
          setTimeout(() => this.dom.playerNameInput.focus(), 100);
        }
      } else {
        this.dom.rankFormContainer.classList.add('hidden');
      }
    }

    this.dom.gameOverModal.classList.remove('hidden');
  }

  hideGameOverModal() {
    if (this.dom.gameOverModal) {
      this.dom.gameOverModal.classList.add('hidden');
    }
  }

  showLeaderboardModal(list) {
    if (!this.dom.leaderboardModal || !this.dom.leaderboardList) return;

    this.dom.leaderboardList.innerHTML = '';

    if (!list || list.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'leaderboard-empty';
      emptyLi.textContent = '暂无记录，快去创造佳绩吧！';
      this.dom.leaderboardList.appendChild(emptyLi);
    } else {
      list.forEach((item, index) => {
        const li = document.createElement('li');
        li.className = 'leaderboard-item';

        const rankSpan = document.createElement('span');
        rankSpan.className = 'rank-num';
        rankSpan.textContent = `#${index + 1}`;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'player-name';
        nameSpan.textContent = item.playerName || 'Unknown';

        const diffSpan = document.createElement('span');
        diffSpan.className = 'difficulty-tag';
        diffSpan.textContent = (item.difficulty || 'normal').toUpperCase();

        const scoreSpan = document.createElement('span');
        scoreSpan.className = 'score-num';
        scoreSpan.textContent = `${item.score} 分`;

        li.appendChild(rankSpan);
        li.appendChild(nameSpan);
        li.appendChild(diffSpan);
        li.appendChild(scoreSpan);

        this.dom.leaderboardList.appendChild(li);
      });
    }

    this.dom.leaderboardModal.classList.remove('hidden');
  }

  hideLeaderboardModal() {
    if (this.dom.leaderboardModal) {
      this.dom.leaderboardModal.classList.add('hidden');
    }
  }

  showSettingsModal() {
    if (this.dom.settingsModal) {
      this.dom.settingsModal.classList.remove('hidden');
    }
  }

  hideSettingsModal() {
    if (this.dom.settingsModal) {
      this.dom.settingsModal.classList.add('hidden');
    }
  }

  updateMuteButton(soundEnabled) {
    if (this.dom.btnMute) {
      this.dom.btnMute.textContent = soundEnabled ? '🔊' : '🔇';
      this.dom.btnMute.setAttribute('aria-label', soundEnabled ? '点击静音音效' : '点击开启音效');
    }
  }

  updateBgmButton(bgmEnabled) {
    if (this.dom.btnBgm) {
      this.dom.btnBgm.textContent = bgmEnabled ? '🎵' : '🔇';
      this.dom.btnBgm.setAttribute('aria-label', bgmEnabled ? '点击静音背景音乐 (M)' : '点击开启背景音乐 (M)');
    }
  }

  updateThemeButton(currentTheme) {
    if (this.dom.btnThemeToggle) {
      const isDay = currentTheme === 'day';
      this.dom.btnThemeToggle.textContent = isDay ? '☀️' : '🌙';
      this.dom.btnThemeToggle.setAttribute('aria-label', isDay ? '当前为白天模式，点击切换黑夜 (T)' : '当前为黑夜模式，点击切换白天 (T)');
    }
  }
}

// >>>>> File: js/application/ScoreboardService.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/application/ScoreboardService.js
 * @description: 排行榜与即时得分应用服务
 */
class ScoreboardService {
  /**
   * @param {Object} storageAdapter
   */
  constructor(storageAdapter) {
    this._storage = storageAdapter;
    this._highScore = this._storage.getHighScore();
    this._leaderboard = this._storage.getLeaderboard();
  }

  get highScore() {
    return this._highScore;
  }

  get leaderboard() {
    return [...this._leaderboard];
  }

  /**
   * 判定是否能入榜 Top 10
   * 规则：分数 > 0 且（当前不足 10 条，或分数高于第 10 名）
   * @param {number} score 
   * @returns {boolean}
   */
  isEligibleForLeaderboard(score) {
    if (score <= 0) return false;
    if (this._leaderboard.length < 10) return true;
    const lowestScore = this._leaderboard[this._leaderboard.length - 1].score;
    return score > lowestScore;
  }

  /**
   * 提交新的排行榜记录
   * @param {Object} record
   * @param {string} record.playerName 
   * @param {number} record.score 
   * @param {string} record.difficulty 
   * @returns {boolean} 是否成功入榜
   */
  submitRecord({ playerName, score, difficulty = 'normal' }) {
    if (!this.isEligibleForLeaderboard(score)) {
      return false;
    }

    const safeName = (playerName && typeof playerName === 'string' && playerName.trim())
      ? playerName.trim().slice(0, 12)
      : 'Player 1';

    const newEntry = {
      id: 'rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      playerName: safeName,
      score: Math.floor(score),
      difficulty,
      timestamp: Date.now()
    };

    this._leaderboard.push(newEntry);

    // 排序逻辑：得分降序；若同分，先达成者优先（timestamp 较小者优先）
    this._leaderboard.sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return a.timestamp - b.timestamp;
    });

    // 严格截断 Top 10
    this._leaderboard = this._leaderboard.slice(0, 10);
    this._storage.saveLeaderboard(this._leaderboard);

    // 同步最高分
    if (score > this._highScore) {
      this._highScore = score;
      this._storage.saveHighScore(this._highScore);
    }

    return true;
  }

  /**
   * 当局刷新最高分（持久化落盘）
   * @param {number} score 
   */
  recordHighScoreIfNeeded(score) {
    if (score > this._highScore) {
      this._highScore = score;
      this._storage.saveHighScore(this._highScore);
    }
  }

  /**
   * 清空排行榜
   */
  clear() {
    this._highScore = 0;
    this._leaderboard = [];
    this._storage.clearLeaderboard();
  }
}

// >>>>> File: js/application/PreferenceService.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/application/PreferenceService.js
 * @description: 用户偏好用例服务 (v1.2 支持昼夜主题扩展与快速切换)
 */
class PreferenceService {
  constructor(storageAdapter) {
    this._storage = storageAdapter;
    this._preferences = this._storage.getPreferences();
  }

  getPreferences() {
    return { ...this._preferences };
  }

  get theme() {
    return this._preferences.theme || 'day';
  }

  get difficulty() {
    return this._preferences.difficulty || 'normal';
  }

  get soundEnabled() {
    return this._preferences.soundEnabled !== false;
  }

  get bgmEnabled() {
    return this._preferences.bgmEnabled !== false;
  }

  get lastPlayerName() {
    return this._preferences.lastPlayerName || 'Player 1';
  }

  setTheme(themeName) {
    const valid = ['day', 'night', 'neon', 'classic', 'retro'];
    if (valid.includes(themeName)) {
      this._preferences.theme = themeName;
      this._storage.savePreferences(this._preferences);
    }
  }

  toggleDayNight() {
    // 若当前为 day 则切 night；否则一律切 day
    const nextTheme = this.theme === 'day' ? 'night' : 'day';
    this.setTheme(nextTheme);
    return nextTheme;
  }

  setDifficulty(difficulty) {
    const valid = ['easy', 'normal', 'hard'];
    if (valid.includes(difficulty)) {
      this._preferences.difficulty = difficulty;
      this._storage.savePreferences(this._preferences);
    }
  }

  setSoundEnabled(enabled) {
    this._preferences.soundEnabled = !!enabled;
    this._storage.savePreferences(this._preferences);
  }

  setBgmEnabled(enabled) {
    this._preferences.bgmEnabled = !!enabled;
    this._storage.savePreferences(this._preferences);
  }

  setLastPlayerName(name) {
    if (typeof name === 'string' && name.trim()) {
      this._preferences.lastPlayerName = name.trim().slice(0, 12);
      this._storage.savePreferences(this._preferences);
    }
  }
}

// >>>>> File: js/application/GameCoordinator.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/application/GameCoordinator.js
 * @description: 游戏主协调器与循环驱动引擎 (v1.2: 支持道具速度 Buff 动态时钟调节、特殊食物音画联动)
 */








class InputBuffer {
  constructor(maxSize = 2) {
    this.queue = [];
    this.maxSize = maxSize;
  }

  push(direction, currentDirection) {
    if (!direction) return false;
    const referenceDir = this.queue.length > 0 ? this.queue[this.queue.length - 1] : currentDirection;
    if (Direction.isOpposite(referenceDir, direction) || referenceDir === direction) {
      return false;
    }
    if (this.queue.length < this.maxSize) {
      this.queue.push(direction);
      return true;
    }
    return false;
  }

  pop() {
    return this.queue.shift() || null;
  }

  clear() {
    this.queue = [];
  }
}

class GameCoordinator {
  constructor({ canvasRenderer, audioEngine, scoreboardService, preferenceService, uiManager, particleSystem = null, screenShaker = null }) {
    this.renderer = canvasRenderer;
    this.audio = audioEngine;
    this.scoreboard = scoreboardService;
    this.preferences = preferenceService;
    this.ui = uiManager;
    this.particles = particleSystem;
    this.shaker = screenShaker;

    this.session = null;
    this.inputBuffer = new InputBuffer(2);

    this.rafId = null;
    this.lastTime = 0;
    this.accumulator = 0;
    this.baseTickInterval = TICK_INTERVAL_MS[this.preferences.difficulty] || TICK_INTERVAL_MS.normal;

    this._loop = this._loop.bind(this);
  }

  get state() {
    return this.session ? this.session.state : SessionState.READY;
  }

  /**
   * 动态计算当前 Tick 物理间隔 (考虑加速/减速道具 Buff 影响)
   */
  get currentTickInterval() {
    let interval = this.baseTickInterval;
    if (this.session && this.session.activeBuff) {
      if (this.session.activeBuff.type === FoodType.SPEED_UP) {
        // 加速 35%: 步长减为 65%
        interval = Math.round(interval * 0.65);
      } else if (this.session.activeBuff.type === FoodType.SLOW_DOWN) {
        // 减速 35%: 步长增为 135%
        interval = Math.round(interval * 1.35);
      }
    }
    return Math.max(30, interval);
  }

  init() {
    const collisionDetector = new CollisionDetector(20, 20);
    const foodSpawner = new FoodSpawner(20, 20);
    this.session = new GameSession({
      difficulty: this.preferences.difficulty,
      collisionDetector,
      foodSpawner
    });
    this.baseTickInterval = TICK_INTERVAL_MS[this.preferences.difficulty] || TICK_INTERVAL_MS.normal;
    this.inputBuffer.clear();
    if (this.particles) {
      this.particles.clear();
    }

    if (this.renderer) {
      this.renderer.render(this.session);
    }
    if (this.ui) {
      this.ui.updateScoreboard(0, this.scoreboard.highScore);
      this.ui.onGameStateChange(this.session.state);
    }
  }

  start() {
    if (!this.session || this.session.state === SessionState.GAME_OVER || this.session.state === SessionState.VICTORY) {
      this.init();
    }
    if (this.session.state === SessionState.READY) {
      this.session.start();
      this.inputBuffer.clear();
      this.audio.playClickSound();
      this.audio.startBgm();

      this.lastTime = performance.now();
      this.accumulator = 0;
      this._startLoop();
      if (this.ui) {
        this.ui.onGameStateChange(this.session.state);
      }
    }
  }

  pause() {
    if (this.session && this.session.state === SessionState.PLAYING) {
      this.session.pause();
      this._stopLoop();
      this.audio.playClickSound();
      this.audio.pauseBgm();
      if (this.ui) {
        this.ui.onGameStateChange(this.session.state);
      }
    }
  }

  resume() {
    if (this.session && this.session.state === SessionState.PAUSED) {
      this.session.resume();
      this.audio.playClickSound();
      this.audio.resumeBgm();
      this.lastTime = performance.now();
      this.accumulator = 0;
      this._startLoop();
      if (this.ui) {
        this.ui.onGameStateChange(this.session.state);
      }
    }
  }

  restart() {
    this._stopLoop();
    this.init();
    this.start();
  }

  toggleBgm() {
    const nextState = !this.preferences.bgmEnabled;
    this.preferences.setBgmEnabled(nextState);
    this.audio.setBgmEnabled(nextState);
    if (this.ui) {
      this.ui.updateBgmButton(nextState);
      if (this.ui.dom.toggleBgm) {
        this.ui.dom.toggleBgm.checked = nextState;
      }
    }
  }

  toggleTheme() {
    const nextTheme = this.preferences.toggleDayNight();
    document.documentElement.setAttribute('data-theme', nextTheme);
    if (this.renderer) {
      this.renderer.setTheme(nextTheme);
      if (this.session) {
        this.renderer.render(this.session);
      }
    }
    if (this.ui) {
      this.ui.updateThemeButton(nextTheme);
      if (this.ui.dom.selectTheme) {
        this.ui.dom.selectTheme.value = nextTheme;
      }
    }
    return nextTheme;
  }

  queueDirection(direction) {
    if (!this.session || this.session.state !== SessionState.PLAYING) {
      return false;
    }
    return this.inputBuffer.push(direction, this.session.snake.currentDirection);
  }

  _startLoop() {
    if (!this.rafId) {
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this._loop);
    }
  }

  _stopLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _loop(now) {
    if (!this.session || this.session.state !== SessionState.PLAYING) {
      this.rafId = null;
      return;
    }

    const delta = now - this.lastTime;
    this.lastTime = now;
    this.accumulator += delta;

    let steps = 0;
    const interval = this.currentTickInterval;

    while (this.accumulator >= interval && steps < 5) {
      const nextDir = this.inputBuffer.pop();
      if (nextDir) {
        this.session.changeDirection(nextDir);
      }

      const result = this.session.step();
      this._handleStepResult(result);

      if (this.session.state !== SessionState.PLAYING) {
        break;
      }

      this.accumulator -= interval;
      steps++;
    }

    if (this.accumulator >= interval) {
      this.accumulator = 0;
    }

    if (this.particles) {
      this.particles.update();
    }

    if (this.renderer) {
      this.renderer.render(this.session, now);
    }

    if (this.session.state === SessionState.PLAYING) {
      this.rafId = requestAnimationFrame(this._loop);
    } else {
      this.rafId = null;
    }
  }

  _handleStepResult(result) {
    if (result.type === 'FOOD_EATEN') {
      const foodType = result.foodType || FoodType.APPLE;

      // 1. 播放各道具专属音效
      switch (foodType) {
        case FoodType.GOLDEN:
          this.audio.playGoldenEatSound();
          break;
        case FoodType.SPEED_UP:
          this.audio.playSpeedUpSound();
          break;
        case FoodType.SLOW_DOWN:
          this.audio.playSlowDownSound();
          break;
        case FoodType.SHRINK:
          this.audio.playShrinkSound();
          break;
        case FoodType.APPLE:
        default:
          this.audio.playEatSound();
          break;
      }

      const currentScore = this.session.score;
      const displayHighScore = Math.max(currentScore, this.scoreboard.highScore);
      if (this.ui) {
        this.ui.updateScoreboard(currentScore, displayHighScore);
      }

      // 2. 触发道具色彩粒子爆发
      if (this.particles && this.session.snake) {
        const cellSize = 30;
        const px = this.session.snake.head.x * cellSize + cellSize / 2;
        const py = this.session.snake.head.y * cellSize + cellSize / 2;

        let particleColor = '#ff334b';
        if (foodType === FoodType.GOLDEN) particleColor = '#ffd700';
        else if (foodType === FoodType.SPEED_UP) particleColor = '#ff6600';
        else if (foodType === FoodType.SLOW_DOWN) particleColor = '#00ccff';
        else if (foodType === FoodType.SHRINK) particleColor = '#00ff88';

        this.particles.spawnEatBurst(px, py, particleColor);
      }
    } else if (result.type === 'COLLISION') {
      this.audio.playGameOverSound();
      this.audio.triggerBgmGameOver();

      if (this.shaker) {
        this.shaker.shake(150, 3);
      }

      if (this.particles && this.session.snake) {
        const cellSize = 30;
        const coords = this.session.snake.segments.map(s => ({
          x: s.x * cellSize + cellSize / 2,
          y: s.y * cellSize + cellSize / 2
        }));
        this.particles.spawnDeathShatter(coords, '#00f3ff', '#b026ff');
      }

      this._onGameEnded(false);
    } else if (result.type === 'VICTORY') {
      this.audio.playRecordSound();
      this.audio.stopBgm();
      this._onGameEnded(true);
    }
  }

  _onGameEnded(isVictory) {
    this._stopLoop();
    const finalScore = this.session.score;
    this.scoreboard.recordHighScoreIfNeeded(finalScore);

    const isEligible = this.scoreboard.isEligibleForLeaderboard(finalScore);
    if (this.ui) {
      this.ui.onGameStateChange(this.session.state);
      this.ui.showGameOverModal({
        isVictory,
        score: finalScore,
        difficulty: this.session.difficulty,
        isEligible,
        defaultName: this.preferences.lastPlayerName
      });
    }
  }
}

// >>>>> File: js/presentation/KeyboardHandler.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/KeyboardHandler.js
 * @description: 键盘按键捕获与交互处理器 (v1.2: 增补 T 键昼夜主题快捷切换)
 */


class KeyboardHandler {
  constructor(coordinator) {
    this.coordinator = coordinator;
    this._onKeyDown = this._onKeyDown.bind(this);
    this._bound = false;
  }

  bind() {
    if (typeof window === 'undefined' || this._bound) return;
    window.addEventListener('keydown', this._onKeyDown);
    this._bound = true;
  }

  unbind() {
    if (typeof window === 'undefined' || !this._bound) return;
    window.removeEventListener('keydown', this._onKeyDown);
    this._bound = false;
  }

  _onKeyDown(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      return;
    }

    const key = e.code || e.key;

    switch (key) {
      case 'ArrowUp':
      case 'KeyW':
      case 'w':
      case 'W':
        e.preventDefault();
        this.coordinator.queueDirection(Direction.UP);
        break;

      case 'ArrowDown':
      case 'KeyS':
      case 's':
      case 'S':
        e.preventDefault();
        this.coordinator.queueDirection(Direction.DOWN);
        break;

      case 'ArrowLeft':
      case 'KeyA':
      case 'a':
      case 'A':
        e.preventDefault();
        this.coordinator.queueDirection(Direction.LEFT);
        break;

      case 'ArrowRight':
      case 'KeyD':
      case 'd':
      case 'D':
        e.preventDefault();
        this.coordinator.queueDirection(Direction.RIGHT);
        break;

      case 'Space':
      case ' ':
        e.preventDefault();
        if (this.coordinator.state === 'READY') {
          this.coordinator.start();
        } else if (this.coordinator.state === 'PLAYING') {
          this.coordinator.pause();
        } else if (this.coordinator.state === 'PAUSED') {
          this.coordinator.resume();
        } else if (this.coordinator.state === 'GAME_OVER' || this.coordinator.state === 'VICTORY') {
          this.coordinator.restart();
        }
        break;

      case 'KeyP':
      case 'p':
      case 'P':
        e.preventDefault();
        if (this.coordinator.state === 'PLAYING') {
          this.coordinator.pause();
        } else if (this.coordinator.state === 'PAUSED') {
          this.coordinator.resume();
        }
        break;

      case 'KeyR':
      case 'r':
      case 'R':
        e.preventDefault();
        this.coordinator.restart();
        break;

      case 'KeyM':
      case 'm':
      case 'M':
        e.preventDefault();
        this.coordinator.toggleBgm();
        break;

      // v1.2 增补：T 键快速切换昼夜主题
      case 'KeyT':
      case 't':
      case 'T':
        e.preventDefault();
        this.coordinator.toggleTheme();
        break;

      default:
        break;
    }
  }
}

// >>>>> File: js/presentation/TouchHandler.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/TouchHandler.js
 * @description: 移动端手势滑动与虚拟方向键交互监听器
 */


class TouchHandler {
  /**
   * @param {Object} coordinator - GameCoordinator
   * @param {HTMLElement} touchZone - 游戏画布或触摸响应区域
   */
  constructor(coordinator, touchZone) {
    this.coordinator = coordinator;
    this.touchZone = touchZone;

    this.startX = 0;
    this.startY = 0;
    this.minSwipeDistance = 25; // 触发有效滑动的最小像素距离

    this._onTouchStart = this._onTouchStart.bind(this);
    this._onTouchMove = this._onTouchMove.bind(this);
    this._onTouchEnd = this._onTouchEnd.bind(this);
  }

  bind() {
    if (!this.touchZone) return;
    this.touchZone.addEventListener('touchstart', this._onTouchStart, { passive: false });
    this.touchZone.addEventListener('touchmove', this._onTouchMove, { passive: false });
    this.touchZone.addEventListener('touchend', this._onTouchEnd, { passive: false });

    // 绑定屏幕虚拟方向键
    this._bindVirtualButtons();
  }

  _bindVirtualButtons() {
    if (typeof document === 'undefined') return;

    const btnUp = document.getElementById('vbtn-up');
    const btnDown = document.getElementById('vbtn-down');
    const btnLeft = document.getElementById('vbtn-left');
    const btnRight = document.getElementById('vbtn-right');

    const handlePress = (dir) => (e) => {
      e.preventDefault();
      this.coordinator.queueDirection(dir);
    };

    if (btnUp) {
      btnUp.addEventListener('touchstart', handlePress(Direction.UP), { passive: false });
      btnUp.addEventListener('click', handlePress(Direction.UP));
    }
    if (btnDown) {
      btnDown.addEventListener('touchstart', handlePress(Direction.DOWN), { passive: false });
      btnDown.addEventListener('click', handlePress(Direction.DOWN));
    }
    if (btnLeft) {
      btnLeft.addEventListener('touchstart', handlePress(Direction.LEFT), { passive: false });
      btnLeft.addEventListener('click', handlePress(Direction.LEFT));
    }
    if (btnRight) {
      btnRight.addEventListener('touchstart', handlePress(Direction.RIGHT), { passive: false });
      btnRight.addEventListener('click', handlePress(Direction.RIGHT));
    }
  }

  _onTouchStart(e) {
    if (!e.touches || e.touches.length === 0) return;
    const touch = e.touches[0];
    this.startX = touch.clientX;
    this.startY = touch.clientY;
  }

  _onTouchMove(e) {
    // 阻断画布上的默认页面滚动行为
    if (e.cancelable) {
      e.preventDefault();
    }
  }

  _onTouchEnd(e) {
    if (!e.changedTouches || e.changedTouches.length === 0) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - this.startX;
    const dy = touch.clientY - this.startY;

    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (Math.max(absDx, absDy) < this.minSwipeDistance) {
      // 滑动距离过小，判定为点击
      return;
    }

    if (absDx > absDy) {
      // 水平方向滑动
      if (dx > 0) {
        this.coordinator.queueDirection(Direction.RIGHT);
      } else {
        this.coordinator.queueDirection(Direction.LEFT);
      }
    } else {
      // 垂直方向滑动
      if (dy > 0) {
        this.coordinator.queueDirection(Direction.DOWN);
      } else {
        this.coordinator.queueDirection(Direction.UP);
      }
    }
  }
}

// >>>>> File: js/main.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/main.js
 * @description: 贪吃蛇 v1.2 单机网页版顶层启动入口与依赖装配 (Bootstrap)
 */












document.addEventListener('DOMContentLoaded', () => {
  // 1. 实例化基础设施层
  const storageAdapter = new LocalStorageAdapter();
  const audioEngine = new WebAudioEngine();

  // 2. 实例化应用层服务
  const preferenceService = new PreferenceService(storageAdapter);
  const scoreboardService = new ScoreboardService(storageAdapter);

  // 同步用户初始偏好 (音效、BGM 与主题)
  audioEngine.setSoundEnabled(preferenceService.soundEnabled);
  audioEngine.setBgmEnabled(preferenceService.bgmEnabled);
  document.documentElement.setAttribute('data-theme', preferenceService.theme);

  // 3. 表现层组件与特效实例化
  const canvas = document.getElementById('game-canvas');
  const canvasContainer = document.getElementById('canvas-container');
  const particleSystem = new ParticleSystem(200);
  const screenShaker = new ScreenShaker(canvasContainer);

  const canvasRenderer = new CanvasRenderer(canvas, preferenceService.theme, particleSystem);
  const uiManager = new UIManager();
  uiManager.initElements();
  uiManager.updateMuteButton(preferenceService.soundEnabled);
  uiManager.updateBgmButton(preferenceService.bgmEnabled);
  uiManager.updateThemeButton(preferenceService.theme);

  // 4. 总协调器装配
  const coordinator = new GameCoordinator({
    canvasRenderer,
    audioEngine,
    scoreboardService,
    preferenceService,
    uiManager,
    particleSystem,
    screenShaker
  });

  // 5. 输入交互挂接
  const keyboardHandler = new KeyboardHandler(coordinator);
  keyboardHandler.bind();

  const touchHandler = new TouchHandler(coordinator, canvasContainer);
  touchHandler.bind();

  // 6. UI 事件绑定
  const activateAudio = () => {
    audioEngine.initContext();
    window.removeEventListener('click', activateAudio);
    window.removeEventListener('keydown', activateAudio);
    window.removeEventListener('touchstart', activateAudio);
  };
  window.addEventListener('click', activateAudio);
  window.addEventListener('keydown', activateAudio);
  window.addEventListener('touchstart', activateAudio);

  if (uiManager.dom.btnPlayPause) {
    uiManager.dom.btnPlayPause.addEventListener('click', () => {
      audioEngine.initContext();
      if (coordinator.state === 'READY') {
        coordinator.start();
      } else if (coordinator.state === 'PLAYING') {
        coordinator.pause();
      } else if (coordinator.state === 'PAUSED') {
        coordinator.resume();
      } else {
        coordinator.restart();
      }
    });
  }

  if (uiManager.dom.btnRestart) {
    uiManager.dom.btnRestart.addEventListener('click', () => {
      audioEngine.initContext();
      coordinator.restart();
    });
  }

  if (uiManager.dom.btnMute) {
    uiManager.dom.btnMute.addEventListener('click', () => {
      const nextState = !preferenceService.soundEnabled;
      preferenceService.setSoundEnabled(nextState);
      audioEngine.setSoundEnabled(nextState);
      uiManager.updateMuteButton(nextState);
      if (uiManager.dom.toggleSound) {
        uiManager.dom.toggleSound.checked = nextState;
      }
    });
  }

  if (uiManager.dom.btnBgm) {
    uiManager.dom.btnBgm.addEventListener('click', () => {
      coordinator.toggleBgm();
    });
  }

  // v1.2 增补：昼夜主题切换按钮点击
  if (uiManager.dom.btnThemeToggle) {
    uiManager.dom.btnThemeToggle.addEventListener('click', () => {
      audioEngine.playClickSound();
      coordinator.toggleTheme();
    });
  }

  if (uiManager.dom.btnLeaderboard) {
    uiManager.dom.btnLeaderboard.addEventListener('click', () => {
      audioEngine.playClickSound();
      uiManager.showLeaderboardModal(scoreboardService.leaderboard);
    });
  }

  if (uiManager.dom.btnCloseLeaderboard) {
    uiManager.dom.btnCloseLeaderboard.addEventListener('click', () => {
      uiManager.hideLeaderboardModal();
    });
  }

  if (uiManager.dom.btnClearLeaderboard) {
    uiManager.dom.btnClearLeaderboard.addEventListener('click', () => {
      if (confirm('确定要清空本地所有排行榜记录及最高分吗？')) {
        scoreboardService.clear();
        uiManager.updateScoreboard(coordinator.session ? coordinator.session.score : 0, 0);
        uiManager.showLeaderboardModal([]);
      }
    });
  }

  if (uiManager.dom.btnSubmitRank) {
    uiManager.dom.btnSubmitRank.addEventListener('click', () => {
      const name = (uiManager.dom.playerNameInput.value || '').trim();
      const currentScore = coordinator.session ? coordinator.session.score : 0;
      scoreboardService.submitRecord({
        playerName: name,
        score: currentScore,
        difficulty: coordinator.session ? coordinator.session.difficulty : preferenceService.difficulty
      });
      preferenceService.setLastPlayerName(name);
      uiManager.hideGameOverModal();
      uiManager.showLeaderboardModal(scoreboardService.leaderboard);
    });
  }

  if (uiManager.dom.btnPlayAgain) {
    uiManager.dom.btnPlayAgain.addEventListener('click', () => {
      uiManager.hideGameOverModal();
      coordinator.restart();
    });
  }

  if (uiManager.dom.btnSettings) {
    uiManager.dom.btnSettings.addEventListener('click', () => {
      audioEngine.playClickSound();
      if (uiManager.dom.selectTheme) {
        uiManager.dom.selectTheme.value = preferenceService.theme;
      }
      if (uiManager.dom.selectDifficulty) {
        uiManager.dom.selectDifficulty.value = preferenceService.difficulty;
      }
      if (uiManager.dom.toggleSound) {
        uiManager.dom.toggleSound.checked = preferenceService.soundEnabled;
      }
      if (uiManager.dom.toggleBgm) {
        uiManager.dom.toggleBgm.checked = preferenceService.bgmEnabled;
      }
      uiManager.showSettingsModal();
    });
  }

  if (uiManager.dom.btnCloseSettings) {
    uiManager.dom.btnCloseSettings.addEventListener('click', () => {
      uiManager.hideSettingsModal();
    });
  }

  if (uiManager.dom.selectTheme) {
    uiManager.dom.selectTheme.addEventListener('change', (e) => {
      const newTheme = e.target.value;
      preferenceService.setTheme(newTheme);
      document.documentElement.setAttribute('data-theme', newTheme);
      canvasRenderer.setTheme(newTheme);
      uiManager.updateThemeButton(newTheme);
      if (coordinator.session) {
        canvasRenderer.render(coordinator.session);
      }
    });
  }

  if (uiManager.dom.selectDifficulty) {
    uiManager.dom.selectDifficulty.addEventListener('change', (e) => {
      const newDiff = e.target.value;
      preferenceService.setDifficulty(newDiff);
      if (coordinator.state === 'READY') {
        coordinator.init();
      }
    });
  }

  if (uiManager.dom.toggleSound) {
    uiManager.dom.toggleSound.addEventListener('change', (e) => {
      const enabled = e.target.checked;
      preferenceService.setSoundEnabled(enabled);
      audioEngine.setSoundEnabled(enabled);
      uiManager.updateMuteButton(enabled);
    });
  }

  if (uiManager.dom.toggleBgm) {
    uiManager.dom.toggleBgm.addEventListener('change', (e) => {
      const enabled = e.target.checked;
      preferenceService.setBgmEnabled(enabled);
      audioEngine.setBgmEnabled(enabled);
      uiManager.updateBgmButton(enabled);
    });
  }

  window.addEventListener('blur', () => {
    if (coordinator.state === 'PLAYING') {
      coordinator.pause();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && coordinator.state === 'PLAYING') {
      coordinator.pause();
    }
  });

  // 7. 初始化进入就绪状态
  coordinator.init();
});


})();
