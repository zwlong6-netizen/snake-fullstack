/**
 * @file: /Users/zwl/Desktop/test2/js/application/GameCoordinator.js
 * @description: 游戏主协调器与循环驱动引擎（采用 rAF 渲染 + Accumulator 逻辑步进）
 */
import { Direction } from '../domain/models/Direction.js';
import { GameSession, SessionState } from '../domain/models/GameSession.js';
import { CollisionDetector } from '../domain/services/CollisionDetector.js';
import { FoodSpawner } from '../domain/services/FoodSpawner.js';

export const TICK_INTERVAL_MS = Object.freeze({
  easy: 180,
  normal: 120,
  hard: 75
});

export class InputBuffer {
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

export class GameCoordinator {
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
