/**
 * @file: /Users/zwl/Desktop/test2/js/application/GameCoordinator.js
 * @description: 游戏主协调器与循环驱动引擎 (v2.0: Roguelike 升级挂起、3选1抽卡、碎盾冲击波、相位触发)
 */
import { Direction } from '../domain/models/Direction.js';
import { GameSession, SessionState } from '../domain/models/GameSession.js';
import { CollisionDetector } from '../domain/services/CollisionDetector.js';
import { FoodSpawner } from '../domain/services/FoodSpawner.js';
import { SkillRegistry } from '../domain/services/SkillRegistry.js';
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

    this.skillRegistry = new SkillRegistry();
    this.session = null;
    this.inputBuffer = new InputBuffer(2);
    this.timerId = null;
    this.currentDrawnCards = []; // 当前待选卡牌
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
    this.ui.updateExpHUD(this.session.expState);
    this.ui.updateSkillTray(this.session.acquiredSkills, this.skillRegistry.getAllSkills());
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
    if (this.session && (this.session.state === SessionState.PAUSED || this.session.state === SessionState.LEVEL_UP)) {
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

        const isSame = (currentEffective === direction || (currentEffective.dx === direction.dx && currentEffective.dy === direction.dy));
        if (!isSame && !Direction.isOpposite(currentEffective, direction)) {
          if (this.inputBuffer.push(direction)) {
            this.audio.playTurnSound();
          }
        }
      }
    }
  }

  /**
   * 按空格键触发战术动作：就绪时开始，游戏中若已习得相位折跃则激活相位冲刺
   */
  handleActionKey() {
    if (!this.session) return;
    if (this.session.state === SessionState.READY) {
      this.start();
      return;
    }
    if (this.session.state === SessionState.PLAYING) {
      if (this.session.acquiredSkills.has('phase_shift')) {
        const activated = this.session.activatePhaseShift();
        if (activated) {
          this.audio.playPhaseSound();
          if (this.particleSystem) {
            this.particleSystem.spawnEatBurst(this.session.snake.head.x, this.session.snake.head.y, '#af52de');
          }
        }
      }
    }
  }

  /**
   * 处理升级卡牌快捷键 1/2/3
   * @param {number} index 0, 1, 2
   */
  handleCardSelectKey(index) {
    if (this.session && this.session.state === SessionState.LEVEL_UP) {
      if (this.currentDrawnCards && this.currentDrawnCards[index]) {
        this.selectSkillCard(this.currentDrawnCards[index]);
      }
    }
  }

  /**
   * 玩家选定一张卡牌
   * @param {Object} card 
   */
  selectSkillCard(card) {
    if (!this.session || !card) return;
    this.session.acquireSkill(card.id);
    this.audio.playSkillSelectSound();

    if (this.particleSystem) {
      this.particleSystem.spawnEatBurst(this.session.snake.head.x, this.session.snake.head.y, '#ffd700');
    }

    this.ui.updateSkillTray(this.session.acquiredSkills, this.skillRegistry.getAllSkills());
    this.ui.hideRoguelikeCardsModal();
    this.currentDrawnCards = [];

    // 平滑恢复游戏时钟
    this.resume();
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

    // 3. 穿墙折跃处理
    if (stepResult.didWrap) {
      this.audio.playPortalSound();
      if (this.particleSystem && this.session.lastTeleport) {
        const to = this.session.lastTeleport.to;
        this.particleSystem.spawnEatBurst(to.x, to.y, '#00f3ff');
      }
    }

    // 4. 护盾碎裂冲击反馈
    if (stepResult.shieldBroken) {
      this.audio.playShieldBreakSound();
      if (this.screenShaker) {
        this.screenShaker.trigger(250, 8);
      }
      if (this.particleSystem) {
        this.particleSystem.spawnEatBurst(this.session.snake.head.x, this.session.snake.head.y, '#00f3ff');
      }
      this.ui.updateSkillTray(this.session.acquiredSkills, this.skillRegistry.getAllSkills());
    }

    // 5. 事件分支处理
    if (stepResult.type === 'EAT') {
      this.handleEatEvent(stepResult);
      if (stepResult.leveledUp) {
        this.handleLevelUpEvent();
        return; // 挂起，不安排下一步时钟
      }
    } else if (stepResult.type === 'COLLISION') {
      this.handleCollisionEvent(stepResult);
      return;
    }

    // 6. 更新 HUD、EXP 进度与飘字
    this.ui.updateScore(this.session.score);
    this.ui.updateComboHUD(this.session.comboCount);
    this.ui.updateExpHUD(this.session.expState);

    // 7. 实时检测成就解锁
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

    // 8. 渲染视图
    this.renderer.render(this.session);

    // 9. 循环驱动
    this.scheduleNextTick();
  }

  handleLevelUpEvent() {
    this.clearTimer();
    this.audio.playLevelUpSound();

    if (this.particleSystem) {
      this.particleSystem.spawnEatBurst(this.session.snake.head.x, this.session.snake.head.y, '#ffd700');
    }

    this.renderer.addFloatingText('⚡ LEVEL UP!', this.session.snake.head.x, this.session.snake.head.y - 1, true);
    this.ui.updateExpHUD(this.session.expState);
    this.renderer.render(this.session);

    // 抽取 3 张卡牌
    const cards = this.skillRegistry.drawThreeCards(Array.from(this.session.acquiredSkills));
    this.currentDrawnCards = cards;

    setTimeout(() => {
      this.ui.showRoguelikeCardsModal(cards, (selectedCard) => {
        this.selectSkillCard(selectedCard);
      });
    }, 200);
  }

  handleEatEvent(result) {
    const head = this.session.snake.head;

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
