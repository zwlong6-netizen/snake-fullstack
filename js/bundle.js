(function() {
"use strict";

// ===== Begin js/domain/models/CellCoordinate.js =====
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

// ===== End js/domain/models/CellCoordinate.js =====

// ===== Begin js/domain/models/Direction.js =====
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

// ===== End js/domain/models/Direction.js =====

// ===== Begin js/domain/models/Food.js =====
/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/Food.js
 * @description: 食物值对象
 */
class Food {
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

// ===== End js/domain/models/Food.js =====

// ===== Begin js/domain/models/Snake.js =====
/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/Snake.js
 * @description: 蛇实体，严格封装节点状态与移动进食行为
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

  /**
   * 预判下一步移动将到达的蛇头目标坐标
   * @param {Object} direction 
   * @returns {CellCoordinate}
   */
  peekNextHead(direction = this._currentDirection) {
    return this.head.translate(direction.dx, direction.dy);
  }

  /**
   * 转向（自保：反向无效）
   * @param {Object} newDirection 
   * @returns {boolean} 是否成功改变方向
   */
  changeDirection(newDirection) {
    if (!newDirection) return false;
    if (Direction.isOpposite(this._currentDirection, newDirection)) {
      return false;
    }
    this._currentDirection = newDirection;
    return true;
  }

  /**
   * 执行一步标准前进（无进食，末尾弹出）
   * @param {CellCoordinate} nextHead 
   */
  move(nextHead) {
    this._segments.unshift(nextHead);
    this._segments.pop();
  }

  /**
   * 执行进食成长前进（末尾不弹出，身长+1）
   * @param {CellCoordinate} nextHead 
   */
  growAndMove(nextHead) {
    this._segments.unshift(nextHead);
  }

  /**
   * 检查目标坐标是否在自身身躯上（除蛇头之外）
   * @param {CellCoordinate} coord 
   * @returns {boolean}
   */
  occupiesBody(coord) {
    return this.body.some(seg => seg.equals(coord));
  }

  /**
   * 检查目标坐标是否在整条蛇身上（包含蛇头）
   * @param {CellCoordinate} coord 
   * @returns {boolean}
   */
  occupies(coord) {
    return this._segments.some(seg => seg.equals(coord));
  }
}

// ===== End js/domain/models/Snake.js =====

// ===== Begin js/domain/services/CollisionDetector.js =====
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

// ===== End js/domain/services/CollisionDetector.js =====

// ===== Begin js/domain/services/FoodSpawner.js =====
/**
 * @file: /Users/zwl/Desktop/test2/js/domain/services/FoodSpawner.js
 * @description: 食物防刷在蛇身的安全随机生成算法
 */
class FoodSpawner {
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

// ===== End js/domain/services/FoodSpawner.js =====

// ===== Begin js/domain/models/GameSession.js =====
/**
 * @file: /Users/zwl/Desktop/test2/js/domain/models/GameSession.js
 * @description: 单局游戏会话聚合根，管理生命周期与状态跃迁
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

    // 初始化蛇身：默认头部(9, 10), 身体(8, 10), (7, 10)，朝向 RIGHT
    const initHead = new CellCoordinate(9, 10);
    const initBody1 = new CellCoordinate(8, 10);
    const initBody2 = new CellCoordinate(7, 10);
    this.snake = new Snake([initHead, initBody1, initBody2], Direction.RIGHT);

    // 生成首个食物
    this.food = this.foodSpawner.spawn(this.snake);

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

  /**
   * 处理方向转向指令
   * @param {Object} newDirection 
   * @returns {boolean}
   */
  changeDirection(newDirection) {
    if (this.state !== SessionState.PLAYING) return false;
    return this.snake.changeDirection(newDirection);
  }

  /**
   * 核心驱动步进：每个 Tick 触发一次
   * @returns {Object} 步进结果包 { type, score, pointsAdded, food, reason, head }
   */
  step() {
    if (this.state !== SessionState.PLAYING) {
      return { type: 'NOOP' };
    }

    const nextHead = this.snake.peekNextHead();

    // 1. 边界撞墙检查
    if (this.collisionDetector.isOutOfBounds(nextHead)) {
      this.state = SessionState.GAME_OVER;
      return { type: 'COLLISION', reason: 'WALL', score: this.score };
    }

    // 2. 自咬检查
    if (this.collisionDetector.isSelfBite(nextHead, this.snake)) {
      this.state = SessionState.GAME_OVER;
      return { type: 'COLLISION', reason: 'SELF', score: this.score };
    }

    // 3. 进食判定
    if (this.food && (this.food.occupies ? this.food.occupies(nextHead) : nextHead.equals(this.food))) {
      this.snake.growAndMove(nextHead);
      const points = this.scoreMap[this.difficulty] || 20;
      this.score += points;

      const nextFood = this.foodSpawner.spawn(this.snake);
      if (!nextFood) {
        this.state = SessionState.VICTORY;
        return { type: 'VICTORY', score: this.score };
      }
      this.food = nextFood;
      return {
        type: 'FOOD_EATEN',
        score: this.score,
        pointsAdded: points,
        food: this.food
      };
    }

    // 4. 普通移动
    this.snake.move(nextHead);
    return { type: 'MOVED', head: nextHead };
  }
}

// ===== End js/domain/models/GameSession.js =====

// ===== Begin js/infrastructure/storage/InMemoryStorageAdapter.js =====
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

// ===== End js/infrastructure/storage/InMemoryStorageAdapter.js =====

// ===== Begin js/infrastructure/storage/LocalStorageAdapter.js =====
/**
 * @file: /Users/zwl/Desktop/test2/js/infrastructure/storage/LocalStorageAdapter.js
 * @description: 本地存储适配器，具备 JSON 异常兜底、Schema 结构防御合并及降级保护
 */
const STORAGE_KEYS = Object.freeze({
  PREFERENCES: 'snake_game_v1_preferences',
  LEADERBOARD: 'snake_game_v1_leaderboard',
  HIGHSCORE:   'snake_game_v1_highscore'
});
const DEFAULT_PREFERENCES = Object.freeze({
  version: '1.0',
  theme: 'classic',
  difficulty: 'normal',
  soundEnabled: true,
  lastPlayerName: 'Player 1'
});
class LocalStorageAdapter {
  /**
   * @param {Object} [storageBackend] 默认为全局 localStorage，可注入测试 mock
   */
  constructor(storageBackend = null) {
    this._memoryFallback = new InMemoryStorageAdapter();
    this._isFallbackActive = false;

    if (storageBackend) {
      this._backend = storageBackend;
    } else {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          // 连通性测试，探测 Safari 无痕模式或配额限制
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
      console.warn(`[LocalStorageAdapter] 读取 key=${key} 失败，尝试降级读取`, e);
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
   * 读取偏好设置并校验防御合并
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
      return Object.assign({}, DEFAULT_PREFERENCES, parsed);
    } catch (e) {
      console.warn('[LocalStorageAdapter] 用户偏好 JSON 损坏，已重置为默认值', e);
      this.savePreferences(DEFAULT_PREFERENCES);
      return { ...DEFAULT_PREFERENCES };
    }
  }

  /**
   * 保存偏好设置
   * @param {Object} prefs 
   */
  savePreferences(prefs) {
    const safePrefs = Object.assign({}, DEFAULT_PREFERENCES, prefs);
    this._safeSetRaw(STORAGE_KEYS.PREFERENCES, JSON.stringify(safePrefs));
  }

  /**
   * 读取历史最高分
   * @returns {number}
   */
  getHighScore() {
    const raw = this._safeGetRaw(STORAGE_KEYS.HIGHSCORE);
    if (!raw) return 0;
    const val = parseInt(raw, 10);
    return isNaN(val) || val < 0 ? 0 : val;
  }

  /**
   * 保存历史最高分
   * @param {number} score 
   */
  saveHighScore(score) {
    const num = Math.max(0, Math.floor(Number(score) || 0));
    this._safeSetRaw(STORAGE_KEYS.HIGHSCORE, String(num));
  }

  /**
   * 读取排行榜数据（Top 10）
   * @returns {Array}
   */
  getLeaderboard() {
    const raw = this._safeGetRaw(STORAGE_KEYS.LEADERBOARD);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      // 数据条目校验与过滤
      return parsed
        .filter(item => item && typeof item.score === 'number' && typeof item.playerName === 'string')
        .slice(0, 10);
    } catch (e) {
      console.warn('[LocalStorageAdapter] 排行榜 JSON 损坏，重置为空列表', e);
      this.saveLeaderboard([]);
      return [];
    }
  }

  /**
   * 保存排行榜（最多 10 条）
   * @param {Array} list 
   */
  saveLeaderboard(list) {
    if (!Array.isArray(list)) list = [];
    const validTop10 = list.slice(0, 10);
    this._safeSetRaw(STORAGE_KEYS.LEADERBOARD, JSON.stringify(validTop10));
  }

  /**
   * 清空排行榜数据并重置最高分
   */
  clearLeaderboard() {
    this._safeRemoveRaw(STORAGE_KEYS.LEADERBOARD);
    this._safeSetRaw(STORAGE_KEYS.HIGHSCORE, '0');
  }
}

// ===== End js/infrastructure/storage/LocalStorageAdapter.js =====

// ===== Begin js/infrastructure/audio/WebAudioEngine.js =====
/**
 * @file: /Users/zwl/Desktop/test2/js/infrastructure/audio/WebAudioEngine.js
 * @description: 基于浏览器原生 AudioContext 的振荡器 8-bit 音效合成引擎
 */
class WebAudioEngine {
  constructor() {
    this.ctx = null;
    this.soundEnabled = true;
  }

  /**
   * 确保或激活 AudioContext（需在用户首次手势交互时触发）
   */
  initContext() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = !!enabled;
  }

  /**
   * 进食音效：正弦波 600Hz 快速线性跃升至 880Hz（0.08 秒）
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
    } catch (e) {
      // 容错防抛
    }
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
    } catch (e) {
      // 容错防抛
    }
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
    } catch (e) {
      // 容错防抛
    }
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
    } catch (e) {
      // 容错防抛
    }
  }
}

// ===== End js/infrastructure/audio/WebAudioEngine.js =====

// ===== Begin js/application/ScoreboardService.js =====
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

// ===== End js/application/ScoreboardService.js =====

// ===== Begin js/application/PreferenceService.js =====
/**
 * @file: /Users/zwl/Desktop/test2/js/application/PreferenceService.js
 * @description: 用户偏好用例服务，负责主题、难度、音效等设置的获取与变更
 */
class PreferenceService {
  /**
   * @param {Object} storageAdapter
   */
  constructor(storageAdapter) {
    this._storage = storageAdapter;
    this._preferences = this._storage.getPreferences();
  }

  getPreferences() {
    return { ...this._preferences };
  }

  get theme() {
    return this._preferences.theme || 'classic';
  }

  get difficulty() {
    return this._preferences.difficulty || 'normal';
  }

  get soundEnabled() {
    return this._preferences.soundEnabled !== false;
  }

  get lastPlayerName() {
    return this._preferences.lastPlayerName || 'Player 1';
  }

  /**
   * 更新主题
   * @param {'classic'|'neon'|'retro'} themeName 
   */
  setTheme(themeName) {
    const valid = ['classic', 'neon', 'retro'];
    if (valid.includes(themeName)) {
      this._preferences.theme = themeName;
      this._storage.savePreferences(this._preferences);
    }
  }

  /**
   * 更新难度
   * @param {'easy'|'normal'|'hard'} difficulty 
   */
  setDifficulty(difficulty) {
    const valid = ['easy', 'normal', 'hard'];
    if (valid.includes(difficulty)) {
      this._preferences.difficulty = difficulty;
      this._storage.savePreferences(this._preferences);
    }
  }

  /**
   * 切换音效开关
   * @param {boolean} enabled 
   */
  setSoundEnabled(enabled) {
    this._preferences.soundEnabled = !!enabled;
    this._storage.savePreferences(this._preferences);
  }

  /**
   * 保存上次使用的昵称
   * @param {string} name 
   */
  setLastPlayerName(name) {
    if (typeof name === 'string' && name.trim()) {
      this._preferences.lastPlayerName = name.trim().slice(0, 12);
      this._storage.savePreferences(this._preferences);
    }
  }
}

// ===== End js/application/PreferenceService.js =====

// ===== Begin js/presentation/CanvasRenderer.js =====
/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/CanvasRenderer.js
 * @description: Canvas 网格高频渲染引擎（支持双缓冲与 3 套主题调色方案）
 */
const THEME_PALETTES = Object.freeze({
  classic: {
    bg: '#121212',
    grid: 'rgba(76, 175, 80, 0.08)',
    snakeHead: '#4CAF50',
    snakeBody: '#81C784',
    snakeEye: '#ffffff',
    snakePupil: '#121212',
    food: '#F44336',
    foodGlow: 'rgba(244, 67, 54, 0.4)'
  },
  neon: {
    bg: '#0d0f18',
    grid: 'rgba(0, 243, 255, 0.08)',
    snakeHead: '#00f3ff',
    snakeBody: '#00a8ff',
    snakeEye: '#ffffff',
    snakePupil: '#0d0f18',
    food: '#ff0055',
    foodGlow: 'rgba(255, 0, 85, 0.6)'
  },
  retro: {
    bg: '#8b956d',
    grid: 'rgba(31, 36, 10, 0.12)',
    snakeHead: '#1f240a',
    snakeBody: '#2d3510',
    snakeEye: '#8b956d',
    snakePupil: '#1f240a',
    food: '#0f1304',
    foodGlow: 'transparent'
  }
});
class CanvasRenderer {
  /**
   * @param {HTMLCanvasElement} canvas 
   * @param {string} [theme='classic']
   */
  constructor(canvas, theme = 'classic') {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.gridWidth = 20;
    this.gridHeight = 20;
    this.cellSize = 30; // 600 / 20 = 30px
    this.theme = theme;
  }

  setTheme(themeName) {
    if (THEME_PALETTES[themeName]) {
      this.theme = themeName;
    }
  }

  /**
   * 渲染当帧
   * @param {Object} session - GameSession
   */
  render(session) {
    if (!this.ctx || !session) return;

    const palette = THEME_PALETTES[this.theme] || THEME_PALETTES.classic;
    const width = this.canvas.width;
    const height = this.canvas.height;

    // 1. 清空画布并绘制背景
    this.ctx.fillStyle = palette.bg;
    this.ctx.fillRect(0, 0, width, height);

    // 2. 绘制微暗网格辅助线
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

    // 3. 绘制食物
    if (session.food) {
      this._renderFood(session.food, palette);
    }

    // 4. 绘制蛇身
    if (session.snake) {
      this._renderSnake(session.snake, palette);
    }
  }

  _renderFood(food, palette) {
    const px = food.x * this.cellSize;
    const py = food.y * this.cellSize;
    const radius = this.cellSize / 2 - 2;
    const cx = px + this.cellSize / 2;
    const cy = py + this.cellSize / 2;

    this.ctx.save();
    if (palette.foodGlow !== 'transparent') {
      this.ctx.shadowColor = palette.foodGlow;
      this.ctx.shadowBlur = 10;
    }

    this.ctx.fillStyle = palette.food;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    this.ctx.fill();

    // 苹果高光微点
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    this.ctx.beginPath();
    this.ctx.arc(cx - radius * 0.3, cy - radius * 0.3, radius * 0.25, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.restore();
  }

  _renderSnake(snake, palette) {
    const segments = snake.segments;
    const head = snake.head;

    // 绘制蛇身身体（首节之后）
    for (let i = 1; i < segments.length; i++) {
      const seg = segments[i];
      const px = seg.x * this.cellSize;
      const py = seg.y * this.cellSize;
      const pad = 1.5;

      this.ctx.fillStyle = palette.snakeBody;
      this._roundRect(
        this.ctx,
        px + pad,
        py + pad,
        this.cellSize - pad * 2,
        this.cellSize - pad * 2,
        4
      );
      this.ctx.fill();
    }

    // 绘制蛇头
    if (head) {
      const hx = head.x * this.cellSize;
      const hy = head.y * this.cellSize;
      const pad = 1;

      this.ctx.save();
      if (this.theme === 'neon') {
        this.ctx.shadowColor = palette.snakeHead;
        this.ctx.shadowBlur = 8;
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

      // 绘制蛇头眼睛（根据前进方向确定眼位）
      this._renderEyes(head, snake.currentDirection, palette);
    }
  }

  _renderEyes(head, direction, palette) {
    const hx = head.x * this.cellSize;
    const hy = head.y * this.cellSize;
    const size = this.cellSize;
    const eyeRadius = 3;
    const pupilRadius = 1.5;

    let eye1X, eye1Y, eye2X, eye2Y;
    let pupilOffX = 0, pupilOffY = 0;

    if (direction.name === 'UP') {
      eye1X = hx + size * 0.28;
      eye1Y = hy + size * 0.28;
      eye2X = hx + size * 0.72;
      eye2Y = hy + size * 0.28;
      pupilOffY = -1;
    } else if (direction.name === 'DOWN') {
      eye1X = hx + size * 0.28;
      eye1Y = hy + size * 0.72;
      eye2X = hx + size * 0.72;
      eye2Y = hy + size * 0.72;
      pupilOffY = 1;
    } else if (direction.name === 'LEFT') {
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

    // 眼白
    this.ctx.fillStyle = palette.snakeEye;
    this.ctx.beginPath();
    this.ctx.arc(eye1X, eye1Y, eyeRadius, 0, Math.PI * 2);
    this.ctx.arc(eye2X, eye2Y, eyeRadius, 0, Math.PI * 2);
    this.ctx.fill();

    // 瞳孔
    this.ctx.fillStyle = palette.snakePupil;
    this.ctx.beginPath();
    this.ctx.arc(eye1X + pupilOffX, eye1Y + pupilOffY, pupilRadius, 0, Math.PI * 2);
    this.ctx.arc(eye2X + pupilOffX, eye2Y + pupilOffY, pupilRadius, 0, Math.PI * 2);
    this.ctx.fill();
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

// ===== End js/presentation/CanvasRenderer.js =====

// ===== Begin js/presentation/UIManager.js =====
/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/UIManager.js
 * @description: DOM 界面管理与控制，包含看板、模态框、事件挂载及 XSS 防御渲染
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
      btnLeaderboard: document.getElementById('btn-leaderboard'),
      btnSettings: document.getElementById('btn-settings'),

      // 遮罩提示
      readyOverlay: document.getElementById('ready-overlay'),
      pauseOverlay: document.getElementById('pause-overlay'),

      // 结算弹窗
      gameOverModal: document.getElementById('gameover-modal'),
      modalTitle: document.getElementById('modal-title'),
      modalFinalScore: document.getElementById('modal-final-score'),
      rankFormContainer: document.getElementById('rank-form-container'),
      playerNameInput: document.getElementById('player-name-input'),
      btnSubmitRank: document.getElementById('btn-submit-rank'),
      btnPlayAgain: document.getElementById('btn-play-again'),

      // 排行榜弹窗
      leaderboardModal: document.getElementById('leaderboard-modal'),
      leaderboardList: document.getElementById('leaderboard-list'),
      btnClearLeaderboard: document.getElementById('btn-clear-leaderboard'),
      btnCloseLeaderboard: document.getElementById('btn-close-leaderboard'),

      // 设置弹窗
      settingsModal: document.getElementById('settings-modal'),
      selectTheme: document.getElementById('select-theme'),
      selectDifficulty: document.getElementById('select-difficulty'),
      toggleSound: document.getElementById('toggle-sound'),
      btnCloseSettings: document.getElementById('btn-close-settings'),

      // 移动端控制器
      mobileControls: document.getElementById('mobile-controls')
    };
  }

  /**
   * 刷新顶部计分看板
   * @param {number} currentScore 
   * @param {number} highScore 
   */
  updateScoreboard(currentScore, highScore) {
    if (this.dom.scoreValue) {
      this.dom.scoreValue.textContent = String(currentScore);
    }
    if (this.dom.highScoreValue) {
      this.dom.highScoreValue.textContent = String(highScore);
    }
  }

  /**
   * 状态流转时更新界面提示
   * @param {string} state - READY | PLAYING | PAUSED | GAME_OVER | VICTORY
   */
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

  /**
   * 弹出游戏结算弹窗
   * @param {Object} options
   */
  showGameOverModal({ isVictory, score, isEligible, defaultName = 'Player 1' }) {
    if (!this.dom.gameOverModal) return;

    if (this.dom.modalTitle) {
      this.dom.modalTitle.textContent = isVictory ? '🏆 恭喜通关！' : '💀 游戏结束';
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

  /**
   * 弹出并渲染排行榜（严格使用 textContent 防御 XSS）
   * @param {Array} list 
   */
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
        nameSpan.textContent = item.playerName || 'Unknown'; // textContent 防御 XSS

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
      this.dom.btnMute.setAttribute('aria-label', soundEnabled ? '点击静音' : '点击开启声音');
    }
  }
}

// ===== End js/presentation/UIManager.js =====

// ===== Begin js/application/GameCoordinator.js =====
/**
 * @file: /Users/zwl/Desktop/test2/js/application/GameCoordinator.js
 * @description: 游戏主协调器与循环驱动引擎（采用 rAF 渲染 + Accumulator 逻辑步进）
 */
const TICK_INTERVAL_MS = Object.freeze({
  easy: 180,
  normal: 120,
  hard: 75
});
class InputBuffer {
  constructor(maxSize = 2) {
    this.queue = [];
    this.maxSize = maxSize;
  }

  /**
   * @param {Object} direction 
   * @param {Object} currentDirection 
   * @returns {boolean}
   */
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
  /**
   * @param {Object} options
   * @param {Object} options.canvasRenderer
   * @param {Object} options.audioEngine
   * @param {Object} options.scoreboardService
   * @param {Object} options.preferenceService
   * @param {Object} options.uiManager
   */
  constructor({ canvasRenderer, audioEngine, scoreboardService, preferenceService, uiManager }) {
    this.renderer = canvasRenderer;
    this.audio = audioEngine;
    this.scoreboard = scoreboardService;
    this.preferences = preferenceService;
    this.ui = uiManager;

    this.session = null;
    this.inputBuffer = new InputBuffer(2);

    this.rafId = null;
    this.lastTime = 0;
    this.accumulator = 0;
    this.tickInterval = TICK_INTERVAL_MS[this.preferences.difficulty] || TICK_INTERVAL_MS.normal;

    // 绑定循环上下文
    this._loop = this._loop.bind(this);
  }

  get state() {
    return this.session ? this.session.state : SessionState.READY;
  }

  init() {
    const collisionDetector = new CollisionDetector(20, 20);
    const foodSpawner = new FoodSpawner(20, 20);
    this.session = new GameSession({
      difficulty: this.preferences.difficulty,
      collisionDetector,
      foodSpawner
    });
    this.tickInterval = TICK_INTERVAL_MS[this.preferences.difficulty] || TICK_INTERVAL_MS.normal;
    this.inputBuffer.clear();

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
      if (this.ui) {
        this.ui.onGameStateChange(this.session.state);
      }
    }
  }

  resume() {
    if (this.session && this.session.state === SessionState.PAUSED) {
      this.session.resume();
      this.audio.playClickSound();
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

  /**
   * 外部输入方向（键盘或手势）
   * @param {Object} direction 
   */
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

    // 逻辑步进累积更新（防止螺旋卡顿，单帧至多累积步进 5 次）
    let steps = 0;
    while (this.accumulator >= this.tickInterval && steps < 5) {
      // 消费一次防抖缓冲指令
      const nextDir = this.inputBuffer.pop();
      if (nextDir) {
        this.session.changeDirection(nextDir);
      }

      const result = this.session.step();
      this._handleStepResult(result);

      if (this.session.state !== SessionState.PLAYING) {
        break;
      }

      this.accumulator -= this.tickInterval;
      steps++;
    }

    if (this.accumulator >= this.tickInterval) {
      this.accumulator = 0; // 重置防止积压过大
    }

    // 渲染本帧
    if (this.renderer) {
      this.renderer.render(this.session);
    }

    if (this.session.state === SessionState.PLAYING) {
      this.rafId = requestAnimationFrame(this._loop);
    } else {
      this.rafId = null;
    }
  }

  _handleStepResult(result) {
    if (result.type === 'FOOD_EATEN') {
      this.audio.playEatSound();
      const currentScore = this.session.score;
      const displayHighScore = Math.max(currentScore, this.scoreboard.highScore);
      if (this.ui) {
        this.ui.updateScoreboard(currentScore, displayHighScore);
      }
    } else if (result.type === 'COLLISION') {
      this.audio.playGameOverSound();
      this._onGameEnded(false);
    } else if (result.type === 'VICTORY') {
      this.audio.playRecordSound();
      this._onGameEnded(true);
    }
  }

  _onGameEnded(isVictory) {
    this._stopLoop();
    const finalScore = this.session.score;
    // 持久化最高分
    this.scoreboard.recordHighScoreIfNeeded(finalScore);

    const isEligible = this.scoreboard.isEligibleForLeaderboard(finalScore);
    if (this.ui) {
      this.ui.onGameStateChange(this.session.state);
      this.ui.showGameOverModal({
        isVictory,
        score: finalScore,
        difficulty: this.session.difficulty,
        isEligible
      });
    }
  }
}

// ===== End js/application/GameCoordinator.js =====

// ===== Begin js/presentation/KeyboardHandler.js =====
/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/KeyboardHandler.js
 * @description: 键盘按键捕获与交互处理器
 */
class KeyboardHandler {
  /**
   * @param {Object} coordinator - GameCoordinator
   */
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
    // 弹窗输入框获得焦点时不拦截按键
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      return;
    }

    const key = e.code || e.key;

    // 方向键映射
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

      default:
        break;
    }
  }
}

// ===== End js/presentation/KeyboardHandler.js =====

// ===== Begin js/presentation/TouchHandler.js =====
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

// ===== End js/presentation/TouchHandler.js =====

// ===== Begin js/main.js =====
/**
 * @file: /Users/zwl/Desktop/test2/js/main.js
 * @description: 贪吃蛇单机网页版顶层启动入口与依赖装配 (Bootstrap)
 */









function initApp() {
  // 1. 实例化基础设施层
  const storageAdapter = new LocalStorageAdapter();
  const audioEngine = new WebAudioEngine();

  // 2. 实例化应用层服务
  const preferenceService = new PreferenceService(storageAdapter);
  const scoreboardService = new ScoreboardService(storageAdapter);

  // 同步用户初始偏好（声音与主题）
  audioEngine.setSoundEnabled(preferenceService.soundEnabled);
  document.documentElement.setAttribute('data-theme', preferenceService.theme);

  // 3. 表现层组件初始化
  const canvas = document.getElementById('game-canvas');
  const canvasRenderer = new CanvasRenderer(canvas, preferenceService.theme);
  const uiManager = new UIManager();
  uiManager.initElements();
  uiManager.updateMuteButton(preferenceService.soundEnabled);

  // 4. 总协调器装配
  const coordinator = new GameCoordinator({
    canvasRenderer,
    audioEngine,
    scoreboardService,
    preferenceService,
    uiManager
  });

  // 5. 输入交互挂接
  const keyboardHandler = new KeyboardHandler(coordinator);
  keyboardHandler.bind();

  const touchZone = document.getElementById('canvas-container');
  const touchHandler = new TouchHandler(coordinator, touchZone);
  touchHandler.bind();

  // 6. UI 事件绑定
  // 点击页面任何地方首次激活 Web Audio 限制
  const activateAudio = () => {
    audioEngine.initContext();
    window.removeEventListener('click', activateAudio);
    window.removeEventListener('keydown', activateAudio);
    window.removeEventListener('touchstart', activateAudio);
  };
  window.addEventListener('click', activateAudio);
  window.addEventListener('keydown', activateAudio);
  window.addEventListener('touchstart', activateAudio);

  // 控制按钮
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

  // 静音按钮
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

  // 排行榜展示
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

  // 提交新记录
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

  // 设置菜单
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
      if (coordinator.session) {
        canvasRenderer.render(coordinator.session);
      }
    });
  }

  if (uiManager.dom.selectDifficulty) {
    uiManager.dom.selectDifficulty.addEventListener('change', (e) => {
      const newDiff = e.target.value;
      preferenceService.setDifficulty(newDiff);
      // 若处于待机，立即更新 coordinator 的会话难度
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

  // 页面失焦自动暂停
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
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}

// ===== End js/main.js =====

})();
