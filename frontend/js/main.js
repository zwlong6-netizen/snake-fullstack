/**
 * @file: /Users/zwl/Desktop/test2/js/main.js
 * @description: 贪吃蛇 v1.3 单机网页版顶层启动入口与依赖装配 (Bootstrap)
 */
import { LocalStorageAdapter } from './infrastructure/storage/LocalStorageAdapter.js';
import { WebAudioEngine } from './infrastructure/audio/WebAudioEngine.js';
import { ScoreboardService } from './application/ScoreboardService.js';
import { PreferenceService } from './application/PreferenceService.js';
import { AchievementService } from './application/AchievementService.js';
import { GameCoordinator } from './application/GameCoordinator.js';
import { CanvasRenderer } from './presentation/CanvasRenderer.js';
import { UIManager } from './presentation/UIManager.js';
import { KeyboardHandler } from './presentation/KeyboardHandler.js';
import { TouchHandler } from './presentation/TouchHandler.js';
import { ParticleSystem } from './presentation/ParticleSystem.js';
import { ScreenShaker } from './presentation/ScreenShaker.js';
import { AuthUI } from './presentation/AuthUI.js';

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

  // 初始化鉴权 UI 控制器
  const authUI = new AuthUI();
  authUI.init();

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
