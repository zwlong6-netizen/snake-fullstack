(function() {
'use strict';

// >>>>> File: js/common/Constants.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/common/Constants.js
 * @description: 业务与视听常量配置 (v1.3: 升级 Schema 1.3、穿墙模式、连击 Combo、4款皮肤、里程碑成就)
 */
const SCHEMA_VERSION = '1.3';

const STORAGE_KEYS = Object.freeze({
  PREFERENCES: 'snake_game_v1_preferences',
  LEADERBOARD: 'snake_game_v1_leaderboard',
  HIGHSCORE:   'snake_game_v1_highscore',
  ACHIEVEMENTS: 'snake_game_v1_achievements'
});

const SKINS = Object.freeze({
  NEON: 'neon',         // 赛博霓虹 (高光漫反射)
  RAINBOW: 'rainbow',   // 七彩彩虹 (光谱滚动渐变)
  MECHA: 'mecha',       // 机甲重炮 (硬朗切角双色装甲与红眼)
  GHOST: 'ghost'        // 虚空幽灵 (半透明呼吸与浅蓝空洞)
});

const ACHIEVEMENTS_DEF = Object.freeze({
  first_blood: {
    id: 'first_blood',
    name: '初出茅庐',
    desc: '单局首次吃到任意食物',
    icon: '🍎'
  },
  combo_master: {
    id: 'combo_master',
    name: '连击大师',
    desc: '单局内达成 4 连击及以上 FEVER 狂热模式',
    icon: '🔥'
  },
  portal_traveler: {
    id: 'portal_traveler',
    name: '量子行者',
    desc: '在穿墙模式下单局穿越网格边缘达到 5 次',
    icon: '🌀'
  },
  thousand_club: {
    id: 'thousand_club',
    name: '千分王者',
    desc: '单局累计总得分突破 1000 分',
    icon: '👑'
  },
  slender_snake: {
    id: 'slender_snake',
    name: '极速蜕变',
    desc: '单局身体长度突破 15 节',
    icon: '🐍'
  },
  golden_fever: {
    id: 'golden_fever',
    name: '点石成金',
    desc: '单局成功捕获限时金苹果',
    icon: '⭐'
  }
});

const DEFAULT_PREFERENCES = Object.freeze({
  version: SCHEMA_VERSION,
  theme: 'day', // 默认推荐白天明亮模式
  difficulty: 'normal',
  soundEnabled: true,
  bgmEnabled: true,
  lastPlayerName: 'Player 1',
  portalMode: false, // 穿墙环形模式
  skin: SKINS.NEON   // 个性化蛇身皮肤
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
 * @description: 蛇实体，严格封装节点状态与移动进食行为 (v1.2: 增补安全修剪方法 shrink，v1.3: 统一移动与转向别名)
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

  get direction() {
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

  turn(newDirection) {
    return this.changeDirection(newDirection);
  }

  move(nextHead, grow = false) {
    this._segments.unshift(nextHead);
    if (!grow) {
      this._segments.pop();
    }
  }

  growAndMove(nextHead) {
    this.move(nextHead, true);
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
 * @description: 碰撞检测纯领域服务 (v1.3: 增补环形空间坐标折跃映射)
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
 * @description: 单局游戏会话聚合根 (v1.3: 穿墙模式、连击Combo衰减机制与倍率加成、瞬移统计)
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
   * @param {boolean} [options.portalMode=false] - 穿墙模式开关
   * @param {Object} options.collisionDetector
   * @param {Object} options.foodSpawner
   */
  constructor({ difficulty = 'normal', portalMode = false, collisionDetector, foodSpawner }) {
    this.id = 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    this.difficulty = difficulty;
    this.portalMode = !!portalMode;
    this.state = SessionState.READY;
    this.score = 0;
    this.collisionDetector = collisionDetector;
    this.foodSpawner = foodSpawner;

    // 当前处于激活状态的速度 Buff: { type: 'speed_up' | 'slow_down' | null, remainingTicks: 0 }
    this.activeBuff = null;

    // v1.3: 连击 Combo 系统 (3.5 秒窗口期, 对应约 3500ms)
    this.comboCount = 0;
    this.comboRemainingMs = 0; // 连击倒计时剩余毫秒
    this.maxComboInSession = 0;
    this.lastComboEarned = 0;

    // v1.3: 穿墙瞬移计数与最近折跃记录
    this.teleportCount = 0;
    this.lastTeleport = null;

    // 统计数据 (用于成就解锁判定)
    this.totalFoodEaten = 0;
    this.goldenEaten = 0;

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
    if (this.state !== SessionState.PLAYING && this.state !== SessionState.READY) {
      return false;
    }
    return this.snake.turn(newDirection);
  }

  /**
   * 更新连击倒计时 (由时间驱动或时钟步进驱动)
   * @param {number} deltaMs 
   */
  updateComboTime(deltaMs) {
    if (this.comboRemainingMs > 0) {
      this.comboRemainingMs = Math.max(0, this.comboRemainingMs - deltaMs);
      if (this.comboRemainingMs === 0) {
        this.comboCount = 0; // 超时连击清零
      }
    }
  }

  /**
   * 核心单步推演
   * @param {number} [tickMs=120] 本步时长毫秒，用于连击倒计时衰减
   * @returns {Object} 包含 step 产物事件
   */
  step(tickMs = 120) {
    if (this.state !== SessionState.PLAYING) {
      return { type: 'IDLE', state: this.state };
    }

    // 1. 连击倒计时自然流逝衰退
    this.updateComboTime(tickMs);

    // 2. 限时食物 (如金苹果) 的生命周期衰减判定
    if (this.food && this.food.isTemporary) {
      const decayedFood = this.food.decay();
      if (!decayedFood) {
        // 限时耗尽，食物消失并在安全位置重刷普通食物
        this.food = this.foodSpawner.spawn(this.snake, FoodType.APPLE);
      }
    }

    // 3. 速度 Buff 持续时间消耗
    if (this.activeBuff && this.activeBuff.remainingTicks > 0) {
      this.activeBuff.remainingTicks -= 1;
      if (this.activeBuff.remainingTicks <= 0) {
        this.activeBuff = null;
      }
    }

    // 4. 预测下一步头部坐标
    let nextHead = this.snake.peekNextHead();
    let didWrap = false;

    // 5. 穿墙模式处理 vs 传统撞墙检测
    if (this.portalMode) {
      const wrapped = this.collisionDetector.wrapCoordinate(nextHead);
      if (!wrapped.equals(nextHead)) {
        didWrap = true;
        this.teleportCount += 1;
        this.lastTeleport = { from: this.snake.head, to: wrapped };
      }
      nextHead = wrapped;
    } else {
      if (this.collisionDetector.isOutOfBounds(nextHead)) {
        this.state = SessionState.GAME_OVER;
        return { type: 'COLLISION', reason: 'WALL', score: this.score, finalLength: this.snake.length };
      }
    }

    // 6. 自咬检测 (穿墙折跃后依然严格受限自咬规则)
    if (this.collisionDetector.isSelfBite(nextHead, this.snake)) {
      this.state = SessionState.GAME_OVER;
      return { type: 'COLLISION', reason: 'SELF', score: this.score, finalLength: this.snake.length };
    }

    // 7. 进食判定
    const isEating = this.food && this.food.occupies(nextHead);

    if (isEating) {
      const eatenFoodType = this.food.type;
      const isGolden = (eatenFoodType === FoodType.GOLDEN);
      this.totalFoodEaten += 1;
      if (isGolden) {
        this.goldenEaten += 1;
      }

      // 7.1 连击 Combo 累加与倍率计算
      if (this.comboRemainingMs > 0) {
        this.comboCount += 1;
      } else {
        this.comboCount = 1;
      }
      this.comboRemainingMs = 3500; // 刷新 3.5 秒连击窗口
      if (this.comboCount > this.maxComboInSession) {
        this.maxComboInSession = this.comboCount;
      }

      let multiplier = 1.0;
      if (this.comboCount === 2) multiplier = 1.5;
      else if (this.comboCount === 3) multiplier = 2.0;
      else if (this.comboCount >= 4) multiplier = 3.0; // 狂热 FEVER

      // 7.2 计分公式
      const basePoints = this.scoreMap[this.difficulty] || 20;
      const typeBonus = isGolden ? 3 : 1;
      const gainedScore = Math.round(basePoints * multiplier * typeBonus);
      this.score += gainedScore;
      this.lastComboEarned = gainedScore;

      // 7.3 处理特殊道具效果
      let buffChanged = false;
      if (eatenFoodType === FoodType.SPEED_UP) {
        this.activeBuff = { type: FoodType.SPEED_UP, remainingTicks: 40 };
        buffChanged = true;
      } else if (eatenFoodType === FoodType.SLOW_DOWN) {
        this.activeBuff = { type: FoodType.SLOW_DOWN, remainingTicks: 40 };
        buffChanged = true;
      }

      // 7.4 蛇身成长或缩减
      if (eatenFoodType === FoodType.SHRINK) {
        // 修剪剪刀：蛇身修剪 3 节 (保底 3 节)，且头部正常前进
        this.snake.move(nextHead, false);
        this.snake.shrink(3);
      } else {
        // 其他所有食物：正常成长进食 (+1 节)
        this.snake.move(nextHead, true);
      }

      // 7.5 生成下一颗新食物
      this.food = this.foodSpawner.spawn(this.snake);

      return {
        type: 'EAT',
        score: this.score,
        gainedScore,
        foodType: eatenFoodType,
        isGolden,
        buff: this.activeBuff,
        buffChanged,
        comboCount: this.comboCount,
        multiplier,
        didWrap,
        length: this.snake.length,
        teleportCount: this.teleportCount
      };
    }

    // 8. 空白普通移动
    this.snake.move(nextHead, false);
    return {
      type: 'MOVE',
      score: this.score,
      head: nextHead,
      buff: this.activeBuff,
      didWrap,
      comboCount: this.comboCount,
      teleportCount: this.teleportCount
    };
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
 * @description: 本地存储适配器，具备 JSON 异常兜底、Schema 1.0->1.1->1.2->1.3 自动迁移与成就持久化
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
   * 读取偏好设置，并执行 Schema 1.0 / 1.1 / 1.2 -> 1.3 自动无损升级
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

      // v1.3 穿墙模式支持
      if (typeof parsed.portalMode === 'undefined') {
        parsed.portalMode = false;
        upgraded = true;
      }

      // v1.3 个性化皮肤合法性校验与回退
      const validSkins = Object.values(SKINS);
      if (!validSkins.includes(parsed.skin)) {
        parsed.skin = SKINS.NEON;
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

  /**
   * v1.3: 读取成就列表 (已解锁成就 id 数组)
   * @returns {Array<string>}
   */
  getAchievements() {
    const raw = this._safeGetRaw(STORAGE_KEYS.ACHIEVEMENTS);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(id => typeof id === 'string') : [];
    } catch (e) {
      return [];
    }
  }

  /**
   * v1.3: 持久化保存成就列表
   * @param {Array<string>} list 
   */
  saveAchievements(list) {
    if (!Array.isArray(list)) list = [];
    this._safeSetRaw(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(list));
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
 * @description: Web Audio 统一音频门面 (v1.3: 增补穿墙量子折跃滑音与成就解锁三连音音效)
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
        gain.gain.linearRampToValueAtTime(0.01, now + offset + 0.035);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + offset);
        osc.stop(now + offset + 0.035);
      });
    } catch (e) {}
  }

  /**
   * v1.3: 穿墙量子折跃滑音 (正弦波 440Hz -> 880Hz 跃升，0.08s)
   */
  playPortalSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.08);
    } catch (e) {}
  }

  /**
   * v1.3: 成就解锁喜庆琶音 (C5 -> E5 -> G5 -> C6 快速跳进, 0.28s)
   */
  playAchievementSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const noteStart = now + idx * 0.06;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, noteStart);

        gain.gain.setValueAtTime(0.22, noteStart);
        gain.gain.linearRampToValueAtTime(0.01, noteStart + 0.08);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(noteStart);
        osc.stop(noteStart + 0.08);
      });
    } catch (e) {}
  }

  /**
   * 转向音效：超短促轻微哔声（方波 400Hz，0.03 秒）
   */
  playTurnSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(400, now);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.03);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.03);
    } catch (e) {}
  }

  /**
   * 死亡/碰撞音效：白噪声与低沉方波跌落（160Hz -> 40Hz，0.3 秒）
   */
  playGameOverSound() {
    this.triggerBgmGameOver();
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(40, now + 0.3);

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.3);
    } catch (e) {}
  }

  /**
   * 按钮点击/通用 UI 交互音效
   */
  playClickSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, now);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.02);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.02);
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
 * @description: Canvas 高频渲染引擎 (v1.3: 4款专属皮肤霓虹/彩虹/机甲/幽灵、连击漂浮字动效)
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
    grid: 'rgba(0, 243, 255, 0.05)',
    snakeHead: '#00f3ff',
    snakeHeadGlow: 'rgba(0, 243, 255, 0.8)',
    snakeBodyStart: '#00f3ff',
    snakeBodyEnd: '#ff0055',
    snakeEye: '#ffffff',
    snakePupil: '#000000',
    food: '#ff0055',
    foodGlow: 'rgba(255, 0, 85, 0.8)'
  },
  classic: {
    bg: '#9bbc0f',
    grid: 'rgba(15, 56, 15, 0.08)',
    snakeHead: '#0f380f',
    snakeHeadGlow: 'rgba(15, 56, 15, 0.2)',
    snakeBodyStart: '#0f380f',
    snakeBodyEnd: '#306230',
    snakeEye: '#8bac0f',
    snakePupil: '#0f380f',
    food: '#0f380f',
    foodGlow: 'transparent'
  },
  neon: {
    bg: '#050508',
    grid: 'rgba(255, 0, 128, 0.08)',
    snakeHead: '#ffe600',
    snakeHeadGlow: 'rgba(255, 230, 0, 0.9)',
    snakeBodyStart: '#ffe600',
    snakeBodyEnd: '#00f3ff',
    snakeEye: '#ffffff',
    snakePupil: '#000000',
    food: '#ff0055',
    foodGlow: 'rgba(255, 0, 85, 0.8)'
  },
  retro: {
    bg: '#202020',
    grid: 'rgba(255, 255, 255, 0.04)',
    snakeHead: '#33ff33',
    snakeHeadGlow: 'rgba(51, 255, 51, 0.6)',
    snakeBodyStart: '#33ff33',
    snakeBodyEnd: '#118811',
    snakeEye: '#000000',
    snakePupil: '#33ff33',
    food: '#ff3333',
    foodGlow: 'rgba(255, 51, 51, 0.6)'
  }
});

class CanvasRenderer {
  /**
   * @param {HTMLCanvasElement} canvas 
   * @param {number} [gridSize=20] 
   */
  constructor(canvas, gridSize = 20) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.gridSize = gridSize;
    this.theme = 'day';
    this.skin = SKINS.NEON;
    this.floatingTexts = []; // Combo 飘字对象: { text, x, y, alpha, color, size, isFever }
  }

  setTheme(themeName) {
    this.theme = THEME_PALETTES[themeName] ? themeName : 'day';
  }

  setSkin(skinName) {
    this.skin = Object.values(SKINS).includes(skinName) ? skinName : SKINS.NEON;
  }

  /**
   * 添加连击浮动文字
   * @param {string} text 
   * @param {number} gridX 
   * @param {number} gridY 
   * @param {boolean} [isFever=false] 
   */
  addFloatingText(text, gridX, gridY, isFever = false) {
    if (!this.canvas) return;
    const cellWidth = this.canvas.width / this.gridSize;
    const cellHeight = this.canvas.height / this.gridSize;
    const px = gridX * cellWidth + cellWidth / 2;
    const py = gridY * cellHeight - 6;

    this.floatingTexts.push({
      text,
      x: px,
      y: py,
      alpha: 1.0,
      scale: isFever ? 1.3 : 1.0,
      color: isFever ? '#ff3b30' : '#ff9500',
      isFever
    });
  }

  updateFloatingTexts(deltaMs = 16) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const item = this.floatingTexts[i];
      item.y -= 0.6; // 向上漂移
      item.alpha -= 0.025; // 渐隐
      if (item.alpha <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  render(session) {
    if (!this.ctx || !session) return;
    const { width, height } = this.canvas;
    const cellWidth = width / this.gridSize;
    const cellHeight = height / this.gridSize;
    const palette = THEME_PALETTES[this.theme] || THEME_PALETTES.day;

    this.ctx.clearRect(0, 0, width, height);

    // 1. 背景底色
    this.ctx.fillStyle = palette.bg;
    this.ctx.fillRect(0, 0, width, height);

    // 2. 网格线绘制
    this.ctx.strokeStyle = palette.grid;
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    for (let x = 0; x <= width; x += cellWidth) {
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += cellHeight) {
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
    }
    this.ctx.stroke();

    // 3. 绘制食物与道具
    if (session.food) {
      this.renderFood(session.food, cellWidth, cellHeight, palette);
    }

    // 4. 绘制蛇身 (依据当前选择的皮肤执行策略渲染)
    if (session.snake) {
      this.renderSnake(session.snake, cellWidth, cellHeight, palette);
    }

    // 5. 绘制 Combo 飘字
    this.renderFloatingTexts();
  }

  renderFood(food, cellWidth, cellHeight, palette) {
    const x = food.coordinate.x * cellWidth;
    const y = food.coordinate.y * cellHeight;
    const cx = x + cellWidth / 2;
    const cy = y + cellHeight / 2;
    const radius = Math.min(cellWidth, cellHeight) / 2 - 2;

    this.ctx.save();
    switch (food.type) {
      case FoodType.GOLDEN: {
        this.ctx.shadowColor = '#ffd700';
        this.ctx.shadowBlur = 15;
        this.ctx.fillStyle = '#ffd700';
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = `bold ${Math.floor(cellWidth * 0.55)}px sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('★', cx, cy);
        break;
      }
      case FoodType.SPEED_UP: {
        this.ctx.shadowColor = '#ff3b30';
        this.ctx.shadowBlur = 12;
        this.ctx.fillStyle = '#ff3b30';
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = `bold ${Math.floor(cellWidth * 0.5)}px sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('⚡', cx, cy + 1);
        break;
      }
      case FoodType.SLOW_DOWN: {
        this.ctx.shadowColor = '#00f3ff';
        this.ctx.shadowBlur = 12;
        this.ctx.fillStyle = '#00c7ff';
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = `bold ${Math.floor(cellWidth * 0.5)}px sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('❄', cx, cy + 1);
        break;
      }
      case FoodType.SHRINK: {
        this.ctx.shadowColor = '#af52de';
        this.ctx.shadowBlur = 12;
        this.ctx.fillStyle = '#af52de';
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = `bold ${Math.floor(cellWidth * 0.5)}px sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('✂', cx, cy);
        break;
      }
      case FoodType.APPLE:
      default: {
        this.ctx.shadowColor = palette.foodGlow;
        this.ctx.shadowBlur = 10;
        this.ctx.fillStyle = palette.food;
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        this.ctx.fill();

        // 苹果叶子
        this.ctx.fillStyle = '#00b894';
        this.ctx.beginPath();
        this.ctx.ellipse(cx + 2, cy - radius + 2, 3, 2, Math.PI / 4, 0, Math.PI * 2);
        this.ctx.fill();
        break;
      }
    }
    this.ctx.restore();
  }

  renderSnake(snake, cellWidth, cellHeight, palette) {
    const body = snake.body;
    const head = snake.head;
    const len = snake.length;

    this.ctx.save();

    // 依据所选皮肤定制渲染
    switch (this.skin) {
      case SKINS.RAINBOW: {
        // 1. 彩虹流光皮肤：依据节次比例按 HSL 色环平滑渐变
        body.forEach((segment, index) => {
          const x = segment.x * cellWidth;
          const y = segment.y * cellHeight;
          const hue = Math.floor((index / Math.max(1, len)) * 360);
          this.ctx.fillStyle = `hsl(${hue}, 95%, 55%)`;
          this.ctx.shadowColor = `hsla(${hue}, 95%, 55%, 0.5)`;
          this.ctx.shadowBlur = 6;
          this.ctx.beginPath();
          this.ctx.roundRect(x + 1.5, y + 1.5, cellWidth - 3, cellHeight - 3, 5);
          this.ctx.fill();
        });

        // 头部纯金高光
        const hx = head.x * cellWidth;
        const hy = head.y * cellHeight;
        this.ctx.fillStyle = '#ffd700';
        this.ctx.shadowColor = '#ffd700';
        this.ctx.shadowBlur = 14;
        this.ctx.beginPath();
        this.ctx.roundRect(hx + 1, hy + 1, cellWidth - 2, cellHeight - 2, 7);
        this.ctx.fill();

        this.renderEyes(head, snake.direction, cellWidth, cellHeight, '#ffffff', '#000000');
        break;
      }

      case SKINS.MECHA: {
        // 2. 机甲重炮皮肤：硬朗金属方块、装甲斑纹与机械瞄准红眼
        body.forEach((segment, index) => {
          const x = segment.x * cellWidth;
          const y = segment.y * cellHeight;
          const isStripe = index % 2 === 0;
          this.ctx.fillStyle = isStripe ? '#3d405b' : '#2b2d42';
          this.ctx.strokeStyle = '#f4a261';
          this.ctx.lineWidth = 1.5;
          this.ctx.shadowBlur = 0;
          this.ctx.fillRect(x + 2, y + 2, cellWidth - 4, cellHeight - 4);
          this.ctx.strokeRect(x + 2, y + 2, cellWidth - 4, cellHeight - 4);
        });

        // 机甲头部钛黑
        const hx = head.x * cellWidth;
        const hy = head.y * cellHeight;
        this.ctx.fillStyle = '#1f2421';
        this.ctx.strokeStyle = '#e63946';
        this.ctx.lineWidth = 2;
        this.ctx.fillRect(hx + 1, hy + 1, cellWidth - 2, cellHeight - 2);
        this.ctx.strokeRect(hx + 1, hy + 1, cellWidth - 2, cellHeight - 2);

        // 机械发光红眼
        this.renderEyes(head, snake.direction, cellWidth, cellHeight, '#ff0055', '#ffffff');
        break;
      }

      case SKINS.GHOST: {
        // 3. 虚空幽灵皮肤：半透明虚化 + 正弦波微脉冲
        const pulse = 0.65 + Math.sin(Date.now() / 200) * 0.12;
        this.ctx.globalAlpha = pulse;

        body.forEach((segment, index) => {
          const x = segment.x * cellWidth;
          const y = segment.y * cellHeight;
          this.ctx.fillStyle = '#80ffea';
          this.ctx.shadowColor = 'rgba(128, 255, 234, 0.8)';
          this.ctx.shadowBlur = 10;
          this.ctx.beginPath();
          this.ctx.roundRect(x + 2, y + 2, cellWidth - 4, cellHeight - 4, 8);
          this.ctx.fill();
        });

        const hx = head.x * cellWidth;
        const hy = head.y * cellHeight;
        this.ctx.fillStyle = '#b3ffee';
        this.ctx.shadowColor = '#80ffea';
        this.ctx.shadowBlur = 16;
        this.ctx.beginPath();
        this.ctx.roundRect(hx + 1, hy + 1, cellWidth - 2, cellHeight - 2, 9);
        this.ctx.fill();

        this.renderEyes(head, snake.direction, cellWidth, cellHeight, '#ffffff', '#00f3ff');
        break;
      }

      case SKINS.NEON:
      default: {
        // 4. 赛博霓虹皮肤 (与当前 UI 主题完美融合的渐变高亮)
        body.forEach((segment, index) => {
          const x = segment.x * cellWidth;
          const y = segment.y * cellHeight;
          const ratio = index / Math.max(1, len);
          this.ctx.fillStyle = this.interpolateColor(palette.snakeBodyStart, palette.snakeBodyEnd, ratio);
          this.ctx.shadowBlur = 0;
          this.ctx.beginPath();
          this.ctx.roundRect(x + 1.5, y + 1.5, cellWidth - 3, cellHeight - 3, 4);
          this.ctx.fill();
        });

        // 蛇头
        const hx = head.x * cellWidth;
        const hy = head.y * cellHeight;
        this.ctx.shadowColor = palette.snakeHeadGlow;
        this.ctx.shadowBlur = 12;
        this.ctx.fillStyle = palette.snakeHead;
        this.ctx.beginPath();
        this.ctx.roundRect(hx + 1, hy + 1, cellWidth - 2, cellHeight - 2, 6);
        this.ctx.fill();

        this.renderEyes(head, snake.direction, cellWidth, cellHeight, palette.snakeEye, palette.snakePupil);
        break;
      }
    }

    this.ctx.restore();
  }

  renderEyes(head, direction, cellWidth, cellHeight, eyeColor, pupilColor) {
    const hx = head.x * cellWidth;
    const hy = head.y * cellHeight;
    const eyeRadius = Math.max(1.5, cellWidth * 0.12);
    const pupilRadius = Math.max(1, eyeRadius * 0.6);

    let eye1X, eye1Y, eye2X, eye2Y;
    if (direction.x === 1) { // 向右
      eye1X = hx + cellWidth * 0.7; eye1Y = hy + cellHeight * 0.25;
      eye2X = hx + cellWidth * 0.7; eye2Y = hy + cellHeight * 0.75;
    } else if (direction.x === -1) { // 向左
      eye1X = hx + cellWidth * 0.3; eye1Y = hy + cellHeight * 0.25;
      eye2X = hx + cellWidth * 0.3; eye2Y = hy + cellHeight * 0.75;
    } else if (direction.y === -1) { // 向上
      eye1X = hx + cellWidth * 0.25; eye1Y = hy + cellHeight * 0.3;
      eye2X = hx + cellWidth * 0.75; eye2Y = hy + cellHeight * 0.3;
    } else { // 向下
      eye1X = hx + cellWidth * 0.25; eye1Y = hy + cellHeight * 0.7;
      eye2X = hx + cellWidth * 0.75; eye2Y = hy + cellHeight * 0.7;
    }

    this.ctx.shadowBlur = 0;
    [ [eye1X, eye1Y], [eye2X, eye2Y] ].forEach(([ex, ey]) => {
      this.ctx.fillStyle = eyeColor;
      this.ctx.beginPath();
      this.ctx.arc(ex, ey, eyeRadius, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = pupilColor;
      this.ctx.beginPath();
      this.ctx.arc(ex + direction.x * 0.8, ey + direction.y * 0.8, pupilRadius, 0, Math.PI * 2);
      this.ctx.fill();
    });
  }

  renderFloatingTexts() {
    this.updateFloatingTexts();
    if (this.floatingTexts.length === 0) return;

    this.ctx.save();
    this.floatingTexts.forEach(item => {
      this.ctx.globalAlpha = Math.max(0, item.alpha);
      this.ctx.shadowColor = item.color;
      this.ctx.shadowBlur = 8;
      this.ctx.fillStyle = item.color;
      const fontSize = item.isFever ? 18 : 14;
      this.ctx.font = `bold ${fontSize}px sans-serif`;
      this.ctx.textAlign = 'center';
      this.ctx.fillText(item.text, item.x, item.y);
    });
    this.ctx.restore();
  }

  interpolateColor(color1, color2, factor) {
    if (color1.startsWith('#') && color2.startsWith('#')) {
      const c1 = parseInt(color1.slice(1), 16);
      const c2 = parseInt(color2.slice(1), 16);
      const r1 = (c1 >> 16) & 255, g1 = (c1 >> 8) & 255, b1 = c1 & 255;
      const r2 = (c2 >> 16) & 255, g2 = (c2 >> 8) & 255, b2 = c2 & 255;
      const r = Math.round(r1 + factor * (r2 - r1));
      const g = Math.round(g1 + factor * (g2 - g1));
      const b = Math.round(b1 + factor * (b2 - b1));
      return `rgb(${r}, ${g}, ${b})`;
    }
    return color1;
  }
}

// >>>>> File: js/presentation/UIManager.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/UIManager.js
 * @description: DOM 界面管理与控制 (v1.3: 穿墙状态Badge、Combo HUD、成就解锁Toast、成就看板Modal)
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
      btnThemeToggle: document.getElementById('btn-theme-toggle'),
      btnSettings: document.getElementById('btn-settings'),
      btnLeaderboard: document.getElementById('btn-leaderboard'),
      btnAchievements: document.getElementById('btn-achievements'),

      // 遮罩层
      readyOverlay: document.getElementById('ready-overlay'),
      pauseOverlay: document.getElementById('pause-overlay'),

      // 弹窗
      gameOverModal: document.getElementById('gameover-modal'),
      modalTitle: document.getElementById('modal-title'),
      modalReason: document.getElementById('modal-reason'),
      modalFinalScore: document.getElementById('modal-final-score'),
      inputPlayerName: document.getElementById('input-player-name'),
      btnSaveScore: document.getElementById('btn-save-score'),
      btnPlayAgain: document.getElementById('btn-play-again'),

      leaderboardModal: document.getElementById('leaderboard-modal'),
      leaderboardList: document.getElementById('leaderboard-list'),
      btnCloseLeaderboard: document.getElementById('btn-close-leaderboard'),
      btnClearLeaderboard: document.getElementById('btn-clear-leaderboard'),

      settingsModal: document.getElementById('settings-modal'),
      btnCloseSettings: document.getElementById('btn-close-settings'),
      selectTheme: document.getElementById('select-theme'),
      selectSkin: document.getElementById('select-skin'),
      selectDifficulty: document.getElementById('select-difficulty'),
      toggleSound: document.getElementById('toggle-sound'),
      toggleBgm: document.getElementById('toggle-bgm'),
      togglePortal: document.getElementById('toggle-portal'),

      achievementsModal: document.getElementById('achievements-modal'),
      achievementsList: document.getElementById('achievements-list'),
      btnCloseAchievements: document.getElementById('btn-close-achievements'),

      // v1.3: 连击与状态 HUD
      hudPortalBadge: document.getElementById('hud-portal-badge'),
      hudComboBadge: document.getElementById('hud-combo-badge'),
      achievementToast: document.getElementById('achievement-toast'),
      toastTitle: document.getElementById('toast-title'),
      toastDesc: document.getElementById('toast-desc'),
      toastIcon: document.getElementById('toast-icon')
    };
  }

  updateScore(score) {
    if (this.dom.scoreValue) {
      this.dom.scoreValue.textContent = String(score);
    }
  }

  updateHighScore(highScore) {
    if (this.dom.highScoreValue) {
      this.dom.highScoreValue.textContent = String(highScore);
    }
  }

  updatePlayPauseButton(isPlaying) {
    if (this.dom.btnPlayPause) {
      this.dom.btnPlayPause.textContent = isPlaying ? '⏸ 暂停' : '▶ 开始';
    }
  }

  updateMuteButton(soundEnabled) {
    if (this.dom.btnMute) {
      this.dom.btnMute.textContent = soundEnabled ? '🔊 音效:开' : '🔇 音效:关';
    }
  }

  updateBgmButton(bgmEnabled) {
    if (this.dom.btnBgm) {
      this.dom.btnBgm.textContent = bgmEnabled ? '🎵 音乐:开' : '🔇 音乐:关';
    }
  }

  updateThemeButton(themeName) {
    if (this.dom.btnThemeToggle) {
      this.dom.btnThemeToggle.textContent = (themeName === 'day') ? '☀️ 浅色' : '🌙 深色';
    }
  }

  updatePortalBadge(isPortal) {
    if (this.dom.hudPortalBadge) {
      if (isPortal) {
        this.dom.hudPortalBadge.classList.remove('hidden');
      } else {
        this.dom.hudPortalBadge.classList.add('hidden');
      }
    }
  }

  updateComboHUD(comboCount) {
    if (this.dom.hudComboBadge) {
      if (comboCount >= 2) {
        this.dom.hudComboBadge.classList.remove('hidden');
        if (comboCount >= 4) {
          this.dom.hudComboBadge.textContent = `🔥 FEVER x${comboCount}`;
          this.dom.hudComboBadge.classList.add('fever');
        } else {
          this.dom.hudComboBadge.textContent = `⚡ Combo x${comboCount}`;
          this.dom.hudComboBadge.classList.remove('fever');
        }
      } else {
        this.dom.hudComboBadge.classList.add('hidden');
      }
    }
  }

  /**
   * 弹出成就解锁 Toast 通知
   * @param {Object} definition 
   */
  showAchievementToast(definition) {
    if (!this.dom.achievementToast) return;
    if (this.dom.toastTitle) this.dom.toastTitle.textContent = definition.name || '获得新成就';
    if (this.dom.toastDesc) this.dom.toastDesc.textContent = definition.desc || '';
    if (this.dom.toastIcon) this.dom.toastIcon.textContent = definition.icon || '🏆';

    this.dom.achievementToast.classList.remove('hidden');
    this.dom.achievementToast.classList.add('show');

    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.dom.achievementToast.classList.remove('show');
      setTimeout(() => this.dom.achievementToast.classList.add('hidden'), 300);
    }, 3200);
  }

  showAchievementsModal(achievements) {
    if (!this.dom.achievementsModal) return;
    if (this.dom.achievementsList) {
      this.dom.achievementsList.innerHTML = '';
      achievements.forEach(item => {
        const row = document.createElement('div');
        row.className = `achievement-item ${item.unlocked ? 'unlocked' : 'locked'}`;
        row.innerHTML = `
          <div class="ach-icon">${item.icon || '🏆'}</div>
          <div class="ach-info">
            <div class="ach-name">${item.name} <span class="ach-status">${item.unlocked ? '✓ 已达成' : '🔒 未解锁'}</span></div>
            <div class="ach-desc">${item.desc}</div>
          </div>
        `;
        this.dom.achievementsList.appendChild(row);
      });
    }
    this.dom.achievementsModal.classList.remove('hidden');
  }

  hideAchievementsModal() {
    if (this.dom.achievementsModal) {
      this.dom.achievementsModal.classList.add('hidden');
    }
  }

  showReadyOverlay() {
    if (this.dom.readyOverlay) this.dom.readyOverlay.classList.remove('hidden');
    if (this.dom.pauseOverlay) this.dom.pauseOverlay.classList.add('hidden');
  }

  hideReadyOverlay() {
    if (this.dom.readyOverlay) this.dom.readyOverlay.classList.add('hidden');
  }

  showPauseOverlay() {
    if (this.dom.pauseOverlay) this.dom.pauseOverlay.classList.remove('hidden');
  }

  hidePauseOverlay() {
    if (this.dom.pauseOverlay) this.dom.pauseOverlay.classList.add('hidden');
  }

  showGameOverModal(reason, score, defaultName = 'Player 1') {
    if (this.dom.gameOverModal) {
      if (this.dom.modalReason) {
        this.dom.modalReason.textContent = reason === 'WALL' ? '💥 撞击墙壁，游戏结束！' : '💥 咬中自身，游戏结束！';
      }
      if (this.dom.modalFinalScore) {
        this.dom.modalFinalScore.textContent = String(score);
      }
      if (this.dom.inputPlayerName) {
        this.dom.inputPlayerName.value = defaultName;
      }
      this.dom.gameOverModal.classList.remove('hidden');
    }
  }

  hideGameOverModal() {
    if (this.dom.gameOverModal) {
      this.dom.gameOverModal.classList.add('hidden');
    }
  }

  showLeaderboardModal(leaderboard = []) {
    if (!this.dom.leaderboardModal) return;
    if (this.dom.leaderboardList) {
      this.dom.leaderboardList.innerHTML = '';
      if (leaderboard.length === 0) {
        const emptyLi = document.createElement('li');
        emptyLi.className = 'leaderboard-empty';
        emptyLi.textContent = '暂无英雄战报，快开始一局吧！';
        this.dom.leaderboardList.appendChild(emptyLi);
      } else {
        leaderboard.forEach((item, index) => {
          const li = document.createElement('li');
          li.className = 'leaderboard-item';
          li.innerHTML = `
            <span class="rank">#${index + 1}</span>
            <span class="player-name">${this.escapeHtml(item.playerName)}</span>
            <span class="score">${item.score} 分</span>
          `;
          this.dom.leaderboardList.appendChild(li);
        });
      }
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

  escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/[&<>"']/g, m => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[m]));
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

// >>>>> File: js/application/AchievementService.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/application/AchievementService.js
 * @description: 本地离线成就应用服务 (v1.3: 里程碑成就判定、解锁广播与持久化)
 */


class AchievementService {
  /**
   * @param {Object} storageAdapter
   * @param {Object} [eventBus] 可选的事件发射器或回调
   */
  constructor(storageAdapter, eventBus = null) {
    this._storage = storageAdapter;
    this._eventBus = eventBus;
    this._unlocked = new Set(this._storage.getAchievements() || []);
  }

  /**
   * 获取所有成就定义及当前解锁状态
   * @returns {Array<Object>}
   */
  getAllAchievements() {
    return Object.values(ACHIEVEMENTS_DEF).map(def => ({
      ...def,
      unlocked: this.isUnlocked(def.id)
    }));
  }

  isUnlocked(id) {
    return this._unlocked.has(id);
  }

  get unlockedIds() {
    return Array.from(this._unlocked);
  }

  /**
   * 触发检测并尝试解锁某个成就
   * @param {string} id 
   * @returns {boolean} 是否为初次解锁
   */
  unlock(id) {
    if (!ACHIEVEMENTS_DEF[id]) return false;
    if (this.isUnlocked(id)) return false; // 幂等

    this._unlocked.add(id);
    this._storage.saveAchievements(Array.from(this._unlocked));

    const def = ACHIEVEMENTS_DEF[id];
    if (this._eventBus && typeof this._eventBus.emit === 'function') {
      this._eventBus.emit('ACHIEVEMENT_UNLOCKED', { id, definition: def });
    }
    return true;
  }

  /**
   * 依据 GameSession 实时状态做全量规则判定
   * @param {Object} session 
   * @returns {Array<string>} 本次新解锁的成就 ID 列表
   */
  checkSessionAchievements(session) {
    if (!session) return [];
    const newlyUnlocked = [];

    // 1. 初出茅庐: 单局首次吃到任意食物
    if (session.totalFoodEaten >= 1) {
      if (this.unlock('first_blood')) newlyUnlocked.push('first_blood');
    }

    // 2. 连击大师: 4 连击及以上
    if (session.comboCount >= 4 || session.maxComboInSession >= 4) {
      if (this.unlock('combo_master')) newlyUnlocked.push('combo_master');
    }

    // 3. 量子行者: 穿墙模式下单局穿越 >= 5 次
    if (session.portalMode && session.teleportCount >= 5) {
      if (this.unlock('portal_traveler')) newlyUnlocked.push('portal_traveler');
    }

    // 4. 千分王者: 得分 >= 1000
    if (session.score >= 1000) {
      if (this.unlock('thousand_club')) newlyUnlocked.push('thousand_club');
    }

    // 5. 极速蜕变: 身长 >= 15
    if (session.snake && session.snake.length >= 15) {
      if (this.unlock('slender_snake')) newlyUnlocked.push('slender_snake');
    }

    // 6. 点石成金: 捕获金苹果
    if (session.goldenEaten >= 1) {
      if (this.unlock('golden_fever')) newlyUnlocked.push('golden_fever');
    }

    return newlyUnlocked;
  }

  resetAll() {
    this._unlocked.clear();
    this._storage.saveAchievements([]);
  }
}

// >>>>> File: js/application/PreferenceService.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/application/PreferenceService.js
 * @description: 用户偏好用例服务 (v1.3: 增补穿墙模式与个性化皮肤)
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

  get portalMode() {
    return !!this._preferences.portalMode;
  }

  get skin() {
    return this._preferences.skin || SKINS.NEON;
  }

  setTheme(themeName) {
    const valid = ['day', 'night', 'neon', 'classic', 'retro'];
    if (valid.includes(themeName)) {
      this._preferences.theme = themeName;
      this._storage.savePreferences(this._preferences);
    }
  }

  toggleDayNight() {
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

  setPortalMode(enabled) {
    this._preferences.portalMode = !!enabled;
    this._storage.savePreferences(this._preferences);
  }

  setSkin(skinName) {
    const valid = Object.values(SKINS);
    if (valid.includes(skinName)) {
      this._preferences.skin = skinName;
      this._storage.savePreferences(this._preferences);
    }
  }
}

// >>>>> File: js/application/GameCoordinator.js >>>>>
/**
 * @file: /Users/zwl/Desktop/test2/js/application/GameCoordinator.js
 * @description: 游戏主协调器与循环驱动引擎 (v1.3: 穿墙折跃特效、Combo飘字、成就检测与HUD协同)
 */








class InputBuffer {
  constructor(maxSize = 2) {
    this.queue = [];
    this.maxSize = maxSize;
  }

  push(direction) {
    if (!direction) return false;
    if (this.queue.length >= this.maxSize) {
      return false;
    }
    const last = this.queue[this.queue.length - 1];
    if (last) {
      const isSame = (last === direction || (last.dx === direction.dx && last.dy === direction.dy));
    if (isSame || Direction.isOpposite(last, direction)) {
        return false;
      }
    }
    this.queue.push(direction);
    return true;
  }

  pop() {
    return this.queue.shift() || null;
  }

  clear() {
    this.queue = [];
  }
}

class GameCoordinator {
  /**
   * @param {Object} options
   */
  constructor({
    canvasRenderer,
    uiManager,
    audioEngine,
    scoreboardService,
    preferenceService,
    achievementService,
    particleSystem,
    screenShaker
  }) {
    this.renderer = canvasRenderer;
    this.ui = uiManager;
    this.audio = audioEngine;
    this.scoreboard = scoreboardService;
    this.preference = preferenceService;
    this.achievement = achievementService;
    this.particleSystem = particleSystem;
    this.screenShaker = screenShaker;

    this.session = null;
    this.inputBuffer = new InputBuffer(2);
    this.timerId = null;
    this.lastTickTime = 0;
  }

  get state() {
    return this.session ? this.session.state : SessionState.READY;
  }

  init() {
    const collisionDetector = new CollisionDetector(20, 20);
    const foodSpawner = new FoodSpawner(20, 20);

    this.session = new GameSession({
      difficulty: this.preference.difficulty,
      portalMode: this.preference.portalMode,
      collisionDetector,
      foodSpawner
    });

    this.inputBuffer.clear();
    this.ui.updateScore(0);
    this.ui.updateHighScore(this.scoreboard.highScore);
    this.ui.updatePlayPauseButton(false);
    this.ui.updatePortalBadge(this.preference.portalMode);
    this.ui.updateComboHUD(0);
    this.ui.showReadyOverlay();

    if (this.particleSystem) {
      this.particleSystem.clear();
    }
    if (this.screenShaker) {
      this.screenShaker.stop();
    }

    this.renderer.render(this.session);
  }

  start() {
    if (!this.session) this.init();
    if (this.session.state === SessionState.READY) {
      this.session.start();
      this.ui.hideReadyOverlay();
      this.ui.updatePlayPauseButton(true);
      this.audio.playClickSound();
      this.audio.startBgm();
      this.scheduleNextTick();
    }
  }

  pause() {
    if (this.session && this.session.state === SessionState.PLAYING) {
      this.session.pause();
      this.clearTimer();
      this.ui.showPauseOverlay();
      this.ui.updatePlayPauseButton(false);
      this.audio.pauseBgm();
    }
  }

  resume() {
    if (this.session && this.session.state === SessionState.PAUSED) {
      this.session.resume();
      this.ui.hidePauseOverlay();
      this.ui.updatePlayPauseButton(true);
      this.audio.resumeBgm();
      this.scheduleNextTick();
    }
  }

  togglePlayPause() {
    if (this.session) {
      if (this.session.state === SessionState.READY) {
        this.start();
      } else if (this.session.state === SessionState.PLAYING) {
        this.pause();
      } else if (this.session.state === SessionState.PAUSED) {
        this.resume();
      }
    }
  }

  restart() {
    this.clearTimer();
    this.audio.stopBgm();
    this.init();
    this.start();
  }

  handleDirectionInput(direction) {
    if (!direction) return;
    if (this.session) {
      if (this.session.state === SessionState.READY) {
        this.start();
      }
      if (this.session.state === SessionState.PLAYING) {
        const lastPending = this.inputBuffer.queue[this.inputBuffer.queue.length - 1];
        const currentEffective = lastPending || this.session.snake.direction;

        if (!(currentEffective === direction || (currentEffective.dx === direction.dx && currentEffective.dy === direction.dy)) && !Direction.isOpposite(currentEffective, direction)) {
          if (this.inputBuffer.push(direction)) {
            this.audio.playTurnSound();
          }
        }
      }
    }
  }

  scheduleNextTick() {
    this.clearTimer();
    if (!this.session || this.session.state !== SessionState.PLAYING) return;

    let baseInterval = TICK_INTERVAL_MS[this.session.difficulty] || 120;
    if (this.session.activeBuff) {
      if (this.session.activeBuff.type === FoodType.SPEED_UP) {
        baseInterval = Math.round(baseInterval * 0.65);
      } else if (this.session.activeBuff.type === FoodType.SLOW_DOWN) {
        baseInterval = Math.round(baseInterval * 1.35);
      }
    }

    this.timerId = setTimeout(() => {
      this.tick(baseInterval);
    }, baseInterval);
  }

  clearTimer() {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  tick(tickMs = 120) {
    if (!this.session || this.session.state !== SessionState.PLAYING) return;

    // 1. 消费缓冲输入
    const nextDir = this.inputBuffer.pop();
    if (nextDir) {
      this.session.changeDirection(nextDir);
    }

    // 2. 执行会话单步推演
    const stepResult = this.session.step(tickMs);

    // 3. 穿墙折跃处理 (音画反馈)
    if (stepResult.didWrap) {
      this.audio.playPortalSound();
      if (this.particleSystem && this.session.lastTeleport) {
        const to = this.session.lastTeleport.to;
        this.particleSystem.spawnEatBurst(to.x, to.y, '#00f3ff');
      }
    }

    // 4. 事件分支处理
    if (stepResult.type === 'EAT') {
      this.handleEatEvent(stepResult);
    } else if (stepResult.type === 'COLLISION') {
      this.handleCollisionEvent(stepResult);
      return;
    }

    // 5. 更新 HUD 与飘字
    this.ui.updateScore(this.session.score);
    this.ui.updateComboHUD(this.session.comboCount);

    // 6. 实时检测成就解锁
    if (this.achievement) {
      const newly = this.achievement.checkSessionAchievements(this.session);
      newly.forEach(achId => {
        const def = this.achievement.getAllAchievements().find(a => a.id === achId);
        if (def) {
          this.audio.playAchievementSound();
          this.ui.showAchievementToast(def);
        }
      });
    }

    // 7. 渲染视图
    this.renderer.render(this.session);

    // 8. 循环驱动
    this.scheduleNextTick();
  }

  handleEatEvent(result) {
    const head = this.session.snake.head;

    // 播放对应音效
    switch (result.foodType) {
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

    // 生成粒子喷射
    if (this.particleSystem) {
      const colorMap = {
        golden: '#ffd700',
        speed_up: '#ff3b30',
        slow_down: '#00f3ff',
        shrink: '#af52de',
        apple: '#00b894'
      };
      this.particleSystem.spawnEatBurst(head.x, head.y, colorMap[result.foodType] || '#00b894');
    }

    // Combo 飘字添加
    if (result.comboCount >= 2) {
      const isFever = result.comboCount >= 4;
      const text = isFever 
        ? `🔥 FEVER x${result.comboCount}! (+${result.gainedScore})`
        : `Combo x${result.comboCount}! (+${result.gainedScore})`;
      this.renderer.addFloatingText(text, head.x, head.y, isFever);
    }
  }

  handleCollisionEvent(result) {
    this.clearTimer();
    this.audio.playGameOverSound();

    if (this.screenShaker) {
      this.screenShaker.trigger(300, 10);
    }

    if (this.particleSystem) {
      this.particleSystem.spawnDeathBurst(
        this.session.snake.body.map(seg => ({ x: seg.x, y: seg.y }))
      );
    }

    this.scoreboard.recordScore({
      playerName: this.preference.lastPlayerName,
      score: this.session.score,
      difficulty: this.session.difficulty
    });

    this.ui.updateHighScore(this.scoreboard.highScore);
    this.ui.updatePlayPauseButton(false);
    this.ui.updateComboHUD(0);
    this.renderer.render(this.session);

    setTimeout(() => {
      this.ui.showGameOverModal(
        result.reason,
        this.session.score,
        this.preference.lastPlayerName
      );
    }, 400);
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
 * @description: 贪吃蛇 v1.3 单机网页版顶层启动入口与依赖装配 (Bootstrap)
 */













window.addEventListener('DOMContentLoaded', () => {
  // 1. 基础设施与数据层
  const storageAdapter = new LocalStorageAdapter();
  const audioEngine = new WebAudioEngine();
  const scoreboardService = new ScoreboardService(storageAdapter);
  const preferenceService = new PreferenceService(storageAdapter);
  const achievementService = new AchievementService(storageAdapter);

  // 2. 表现层
  const canvas = document.getElementById('game-canvas');
  const canvasRenderer = new CanvasRenderer(canvas, 20);
  const uiManager = new UIManager();
  uiManager.initElements();

  const particleSystem = new ParticleSystem(canvasRenderer.ctx, 200);
  const screenShaker = new ScreenShaker(canvas);

  // 3. 应用偏好初始化
  canvasRenderer.setTheme(preferenceService.theme);
  canvasRenderer.setSkin(preferenceService.skin);
  document.documentElement.setAttribute('data-theme', preferenceService.theme);
  audioEngine.setSoundEnabled(preferenceService.soundEnabled);
  audioEngine.setBgmEnabled(preferenceService.bgmEnabled);
  uiManager.updateMuteButton(preferenceService.soundEnabled);
  uiManager.updateBgmButton(preferenceService.bgmEnabled);
  uiManager.updateThemeButton(preferenceService.theme);
  uiManager.updatePortalBadge(preferenceService.portalMode);

  // 4. 应用主协调器
  const coordinator = new GameCoordinator({
    canvasRenderer,
    uiManager,
    audioEngine,
    scoreboardService,
    preferenceService,
    achievementService,
    particleSystem,
    screenShaker
  });

  // 5. 输入适配器
  new KeyboardHandler(coordinator, uiManager, preferenceService);
  new TouchHandler(canvas, coordinator);

  // 6. UI 事件监听
  if (uiManager.dom.btnPlayPause) {
    uiManager.dom.btnPlayPause.addEventListener('click', () => {
      coordinator.togglePlayPause();
    });
  }

  if (uiManager.dom.btnRestart) {
    uiManager.dom.btnRestart.addEventListener('click', () => {
      coordinator.restart();
    });
  }

  if (uiManager.dom.btnMute) {
    uiManager.dom.btnMute.addEventListener('click', () => {
      const next = !preferenceService.soundEnabled;
      preferenceService.setSoundEnabled(next);
      audioEngine.setSoundEnabled(next);
      uiManager.updateMuteButton(next);
      audioEngine.playClickSound();
    });
  }

  if (uiManager.dom.btnBgm) {
    uiManager.dom.btnBgm.addEventListener('click', () => {
      const next = !preferenceService.bgmEnabled;
      preferenceService.setBgmEnabled(next);
      audioEngine.setBgmEnabled(next);
      uiManager.updateBgmButton(next);
      audioEngine.playClickSound();
    });
  }

  if (uiManager.dom.btnThemeToggle) {
    uiManager.dom.btnThemeToggle.addEventListener('click', () => {
      const nextTheme = preferenceService.toggleDayNight();
      document.documentElement.setAttribute('data-theme', nextTheme);
      canvasRenderer.setTheme(nextTheme);
      uiManager.updateThemeButton(nextTheme);
      if (uiManager.dom.selectTheme) {
        uiManager.dom.selectTheme.value = nextTheme;
      }
      audioEngine.playClickSound();
      if (coordinator.session) {
        canvasRenderer.render(coordinator.session);
      }
    });
  }

  if (uiManager.dom.btnLeaderboard) {
    uiManager.dom.btnLeaderboard.addEventListener('click', () => {
      audioEngine.playClickSound();
      uiManager.showLeaderboardModal(scoreboardService.leaderboard);
    });
  }

  if (uiManager.dom.btnAchievements) {
    uiManager.dom.btnAchievements.addEventListener('click', () => {
      audioEngine.playClickSound();
      uiManager.showAchievementsModal(achievementService.getAllAchievements());
    });
  }

  if (uiManager.dom.btnCloseAchievements) {
    uiManager.dom.btnCloseAchievements.addEventListener('click', () => {
      uiManager.hideAchievementsModal();
    });
  }

  if (uiManager.dom.btnCloseLeaderboard) {
    uiManager.dom.btnCloseLeaderboard.addEventListener('click', () => {
      uiManager.hideLeaderboardModal();
    });
  }

  if (uiManager.dom.btnClearLeaderboard) {
    uiManager.dom.btnClearLeaderboard.addEventListener('click', () => {
      audioEngine.playClickSound();
      scoreboardService.clearLeaderboard();
      uiManager.updateHighScore(0);
      uiManager.showLeaderboardModal([]);
    });
  }

  if (uiManager.dom.btnSaveScore) {
    uiManager.dom.btnSaveScore.addEventListener('click', () => {
      audioEngine.playClickSound();
      const name = uiManager.dom.inputPlayerName ? uiManager.dom.inputPlayerName.value : 'Player 1';
      const currentScore = coordinator.session ? coordinator.session.score : 0;
      scoreboardService.recordScore({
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
      if (uiManager.dom.selectSkin) {
        uiManager.dom.selectSkin.value = preferenceService.skin;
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
      if (uiManager.dom.togglePortal) {
        uiManager.dom.togglePortal.checked = preferenceService.portalMode;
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

  if (uiManager.dom.selectSkin) {
    uiManager.dom.selectSkin.addEventListener('change', (e) => {
      const newSkin = e.target.value;
      preferenceService.setSkin(newSkin);
      canvasRenderer.setSkin(newSkin);
      if (coordinator.session) {
        canvasRenderer.render(coordinator.session);
      }
    });
  }

  if (uiManager.dom.togglePortal) {
    uiManager.dom.togglePortal.addEventListener('change', (e) => {
      const enabled = e.target.checked;
      preferenceService.setPortalMode(enabled);
      uiManager.updatePortalBadge(enabled);
      if (coordinator.session) {
        coordinator.session.portalMode = enabled;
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

  // 7. 初始化就绪
  coordinator.init();
});


})();
