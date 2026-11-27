/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/UIManager.js
 * @description: DOM 界面管理与控制 (v1.2: 增补昼夜模式快速切换按钮及图标联动)
 */
export class UIManager {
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
      btnThemeToggle: document.getElementById('btn-theme-toggle'), // v1.2 增补昼夜切换
      btnLeaderboard: document.getElementById('btn-leaderboard'),
      btnSettings: document.getElementById('btn-settings'),

      readyOverlay: document.getElementById('ready-overlay'),
      pauseOverlay: document.getElementById('pause-overlay'),

      gameOverModal: document.getElementById('gameover-modal'),
      modalTitle: document.getElementById('modal-title'),
      modalFinalScore: document.getElementById('modal-final-score'),
      rankFormContainer: document.getElementById('rank-form-container'),
      playerNameInput: document.getElementById('player-name-input'),
      btnSubmitRank: document.getElementById('btn-submit-rank'),
      btnPlayAgain: document.getElementById('btn-play-again'),

      leaderboardModal: document.getElementById('leaderboard-modal'),
      leaderboardList: document.getElementById('leaderboard-list'),
      btnClearLeaderboard: document.getElementById('btn-clear-leaderboard'),
      btnCloseLeaderboard: document.getElementById('btn-close-leaderboard'),

      settingsModal: document.getElementById('settings-modal'),
      selectTheme: document.getElementById('select-theme'),
      selectDifficulty: document.getElementById('select-difficulty'),
      toggleSound: document.getElementById('toggle-sound'),
      toggleBgm: document.getElementById('toggle-bgm'),
      btnCloseSettings: document.getElementById('btn-close-settings'),

      mobileControls: document.getElementById('mobile-controls')
    };
  }

  updateScoreboard(currentScore, highScore) {
    if (this.dom.scoreValue) {
      this.dom.scoreValue.textContent = String(currentScore);
      this.dom.scoreValue.classList.remove('score-bump');
      void this.dom.scoreValue.offsetWidth;
      this.dom.scoreValue.classList.add('score-bump');
    }
    if (this.dom.highScoreValue) {
      this.dom.highScoreValue.textContent = String(highScore);
    }
  }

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

  showGameOverModal({ isVictory, score, isEligible, defaultName = 'Player 1' }) {
    if (!this.dom.gameOverModal) return;

    if (this.dom.modalTitle) {
      this.dom.modalTitle.textContent = isVictory ? '🏆 恭喜通关！' : '💀 游戏结束 (Game Over)';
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
        nameSpan.textContent = item.playerName || 'Unknown';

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
      this.dom.btnMute.setAttribute('aria-label', soundEnabled ? '点击静音音效' : '点击开启音效');
    }
  }

  updateBgmButton(bgmEnabled) {
    if (this.dom.btnBgm) {
      this.dom.btnBgm.textContent = bgmEnabled ? '🎵' : '🔇';
      this.dom.btnBgm.setAttribute('aria-label', bgmEnabled ? '点击静音背景音乐 (M)' : '点击开启背景音乐 (M)');
    }
  }

  updateThemeButton(currentTheme) {
    if (this.dom.btnThemeToggle) {
      const isDay = currentTheme === 'day';
      this.dom.btnThemeToggle.textContent = isDay ? '☀️' : '🌙';
      this.dom.btnThemeToggle.setAttribute('aria-label', isDay ? '当前为白天模式，点击切换黑夜 (T)' : '当前为黑夜模式，点击切换白天 (T)');
    }
  }
}
