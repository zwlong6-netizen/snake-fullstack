/**
 * @file: /Users/zwl/Desktop/test2/js/application/GameCoordinator.js
 * @description: 游戏主协调器与循环驱动引擎 (v1.2: 支持道具速度 Buff 动态时钟调节、特殊食物音画联动)
 */
import { Direction } from '../domain/models/Direction.js';
import { GameSession, SessionState } from '../domain/models/GameSession.js';
import { CollisionDetector } from '../domain/services/CollisionDetector.js';
import { FoodSpawner } from '../domain/services/FoodSpawner.js';
import { TICK_INTERVAL_MS, FoodType } from '../common/Constants.js';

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
