/**
 * @file: /Users/zwl/Desktop/test2/js/application/GameCoordinator.js
 * @description: 游戏主协调器与循环驱动引擎 (v1.1: 深度集成 Lookahead BGM、粒子爆发与屏幕微震)
 */
import { Direction } from '../domain/models/Direction.js';
import { GameSession, SessionState } from '../domain/models/GameSession.js';
import { CollisionDetector } from '../domain/services/CollisionDetector.js';
import { FoodSpawner } from '../domain/services/FoodSpawner.js';
import { TICK_INTERVAL_MS } from '../common/Constants.js';

export { TICK_INTERVAL_MS };

export class InputBuffer {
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

export class GameCoordinator {
  /**
   * @param {Object} options
   * @param {Object} options.canvasRenderer
   * @param {Object} options.audioEngine
   * @param {Object} options.scoreboardService
   * @param {Object} options.preferenceService
   * @param {Object} options.uiManager
   * @param {Object} [options.particleSystem=null]
   * @param {Object} [options.screenShaker=null]
   */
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
    this.tickInterval = TICK_INTERVAL_MS[this.preferences.difficulty] || TICK_INTERVAL_MS.normal;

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
      this.audio.startBgm(); // 启动 128 BPM 律动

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
      this.audio.pauseBgm(); // 低通滤波沉闷定格
      if (this.ui) {
        this.ui.onGameStateChange(this.session.state);
      }
    }
  }

  resume() {
    if (this.session && this.session.state === SessionState.PAUSED) {
      this.session.resume();
      this.audio.playClickSound();
      this.audio.resumeBgm(); // 恢复清亮高频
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
    while (this.accumulator >= this.tickInterval && steps < 5) {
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
      this.accumulator = 0;
    }

    // 粒子步进更新
    if (this.particles) {
      this.particles.update();
    }

    // 渲染当帧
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
      this.audio.playEatSound();
      const currentScore = this.session.score;
      const displayHighScore = Math.max(currentScore, this.scoreboard.highScore);
      if (this.ui) {
        this.ui.updateScoreboard(currentScore, displayHighScore);
      }

      // 触发进食爆破微粒子 (20 颗)
      if (this.particles && this.session.food) {
        const cellSize = 30;
        const px = this.session.snake.head.x * cellSize + cellSize / 2;
        const py = this.session.snake.head.y * cellSize + cellSize / 2;
        const color = this.preferences.theme === 'neon' ? '#ff0055' : '#F44336';
        this.particles.spawnEatBurst(px, py, color);
      }
    } else if (result.type === 'COLLISION') {
      this.audio.playGameOverSound();
      this.audio.triggerBgmGameOver(); // BGM 降调下坠

      // 触发屏幕微震 (±3px 150ms)
      if (this.shaker) {
        this.shaker.shake(150, 3);
      }

      // 触发蛇身逐节解体连锁光爆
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
