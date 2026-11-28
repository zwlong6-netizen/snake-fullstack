/**
 * @file: /Users/zwl/Desktop/test2/js/application/GameCoordinator.js
 * @description: 游戏主协调器与循环驱动引擎 (v1.3: 穿墙折跃特效、Combo飘字、成就检测与HUD协同)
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

export class GameCoordinator {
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
