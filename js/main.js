/**
 * @file: /Users/zwl/Desktop/test2/js/main.js
 * @description: 贪吃蛇 v1.2 单机网页版顶层启动入口与依赖装配 (Bootstrap)
 */
import { LocalStorageAdapter } from './infrastructure/storage/LocalStorageAdapter.js';
import { WebAudioEngine } from './infrastructure/audio/WebAudioEngine.js';
import { ScoreboardService } from './application/ScoreboardService.js';
import { PreferenceService } from './application/PreferenceService.js';
import { GameCoordinator } from './application/GameCoordinator.js';
import { CanvasRenderer } from './presentation/CanvasRenderer.js';
import { UIManager } from './presentation/UIManager.js';
import { KeyboardHandler } from './presentation/KeyboardHandler.js';
import { TouchHandler } from './presentation/TouchHandler.js';
import { ParticleSystem } from './presentation/ParticleSystem.js';
import { ScreenShaker } from './presentation/ScreenShaker.js';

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
