/**
 * @file: /Users/zwl/Desktop/test2/js/main.js
 * @description: 贪吃蛇单机网页版顶层启动入口与依赖装配 (Bootstrap)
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

document.addEventListener('DOMContentLoaded', () => {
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
});
