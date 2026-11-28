/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/UIManager.js
 * @description: DOM 界面管理与控制 (v2.0: Roguelike 3选1卡牌弹窗、EXP 经验条与技能 HUD 联动)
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
      btnThemeToggle: document.getElementById('btn-theme-toggle'),
      btnSettings: document.getElementById('btn-settings'),
      btnLeaderboard: document.getElementById('btn-leaderboard'),
      btnAchievements: document.getElementById('btn-achievements'),

      // 遮罩层
      readyOverlay: document.getElementById('ready-overlay'),
      pauseOverlay: document.getElementById('pause-overlay'),

      // 弹窗
      gameOverModal: document.getElementById('gameover-modal'),
      modalTitle: document.getElementById('modal-title'),
      modalReason: document.getElementById('modal-reason'),
      modalFinalScore: document.getElementById('modal-final-score'),
      inputPlayerName: document.getElementById('input-player-name'),
      btnSaveScore: document.getElementById('btn-save-score'),
      btnPlayAgain: document.getElementById('btn-play-again'),

      leaderboardModal: document.getElementById('leaderboard-modal'),
      leaderboardList: document.getElementById('leaderboard-list'),
      btnCloseLeaderboard: document.getElementById('btn-close-leaderboard'),
      btnClearLeaderboard: document.getElementById('btn-clear-leaderboard'),

      settingsModal: document.getElementById('settings-modal'),
      btnCloseSettings: document.getElementById('btn-close-settings'),
      selectTheme: document.getElementById('select-theme'),
      selectSkin: document.getElementById('select-skin'),
      selectDifficulty: document.getElementById('select-difficulty'),
      toggleSound: document.getElementById('toggle-sound'),
      toggleBgm: document.getElementById('toggle-bgm'),
      togglePortal: document.getElementById('toggle-portal'),

      achievementsModal: document.getElementById('achievements-modal'),
      achievementsList: document.getElementById('achievements-list'),
      btnCloseAchievements: document.getElementById('btn-close-achievements'),

      // 连击与状态 HUD
      hudPortalBadge: document.getElementById('hud-portal-badge'),
      hudComboBadge: document.getElementById('hud-combo-badge'),
      achievementToast: document.getElementById('achievement-toast'),
      toastTitle: document.getElementById('toast-title'),
      toastDesc: document.getElementById('toast-desc'),
      toastIcon: document.getElementById('toast-icon'),

      // ==========================================
      // v2.0 Roguelike UI 元素
      // ==========================================
      expBarFill: document.getElementById('exp-bar-fill'),
      expLevelText: document.getElementById('exp-level-text'),
      expValueText: document.getElementById('exp-value-text'),
      skillTray: document.getElementById('hud-skill-tray'),
      roguelikeModal: document.getElementById('roguelike-modal'),
      roguelikeCardsContainer: document.getElementById('roguelike-cards-container')
    };
  }

  updateScore(score) {
    if (this.dom.scoreValue) {
      this.dom.scoreValue.textContent = String(score);
    }
  }

  updateHighScore(highScore) {
    if (this.dom.highScoreValue) {
      this.dom.highScoreValue.textContent = String(highScore);
    }
  }

  updatePlayPauseButton(isPlaying) {
    if (this.dom.btnPlayPause) {
      this.dom.btnPlayPause.textContent = isPlaying ? '⏸ 暂停' : '▶ 开始';
    }
  }

  updateMuteButton(soundEnabled) {
    if (this.dom.btnMute) {
      this.dom.btnMute.textContent = soundEnabled ? '🔊 音效:开' : '🔇 音效:关';
    }
  }

  updateBgmButton(bgmEnabled) {
    if (this.dom.btnBgm) {
      this.dom.btnBgm.textContent = bgmEnabled ? '🎵 音乐:开' : '🔇 音乐:关';
    }
  }

  updateThemeButton(themeName) {
    if (this.dom.btnThemeToggle) {
      this.dom.btnThemeToggle.textContent = (themeName === 'day') ? '☀️ 浅色' : '🌙 深色';
    }
  }

  updatePortalBadge(isPortal) {
    if (this.dom.hudPortalBadge) {
      if (isPortal) {
        this.dom.hudPortalBadge.classList.remove('hidden');
      } else {
        this.dom.hudPortalBadge.classList.add('hidden');
      }
    }
  }

  updateComboHUD(comboCount) {
    if (this.dom.hudComboBadge) {
      if (comboCount >= 2) {
        this.dom.hudComboBadge.classList.remove('hidden');
        if (comboCount >= 4) {
          this.dom.hudComboBadge.textContent = `🔥 FEVER x${comboCount}`;
          this.dom.hudComboBadge.classList.add('fever');
        } else {
          this.dom.hudComboBadge.textContent = `⚡ Combo x${comboCount}`;
          this.dom.hudComboBadge.classList.remove('fever');
        }
      } else {
        this.dom.hudComboBadge.classList.add('hidden');
      }
    }
  }

  /**
   * v2.0: 更新 EXP 经验进度条与等级
   * @param {Object} expState 
   */
  updateExpHUD(expState) {
    if (!expState) return;
    if (this.dom.expLevelText) {
      this.dom.expLevelText.textContent = `Lv.${expState.level}`;
    }
    if (this.dom.expBarFill) {
      const pct = Math.floor(expState.progressRatio * 100);
      this.dom.expBarFill.style.width = `${pct}%`;
    }
    if (this.dom.expValueText) {
      this.dom.expValueText.textContent = `${expState.currentExp} / ${expState.targetExp} EXP`;
    }
  }

  /**
   * v2.0: 更新已装备战术技能栏
   * @param {Set<string>|Array<string>} acquiredSkillIds 
   * @param {Array<Object>} allSkills 
   */
  updateSkillTray(acquiredSkillIds, allSkills = []) {
    if (!this.dom.skillTray) return;
    this.dom.skillTray.innerHTML = '';
    const ids = Array.from(acquiredSkillIds || []);
    ids.forEach(id => {
      const skillDef = allSkills.find(s => s.id === id);
      if (skillDef) {
        const badge = document.createElement('div');
        badge.className = 'hud-skill-badge';
        badge.title = `${skillDef.name}: ${skillDef.desc}`;
        badge.innerHTML = `<span class="icon">${skillDef.icon}</span><span class="name">${skillDef.name}</span>`;
        this.dom.skillTray.appendChild(badge);
      }
    });
  }

  /**
   * v2.0: 弹出 Roguelike 3 选 1 升级卡牌弹窗
   * @param {Array<Object>} cards 
   * @param {Function} onSelectCallback 
   */
  showRoguelikeCardsModal(cards, onSelectCallback) {
    if (!this.dom.roguelikeModal || !this.dom.roguelikeCardsContainer) return;
    this.dom.roguelikeCardsContainer.innerHTML = '';

    cards.forEach((card, index) => {
      const cardEl = document.createElement('div');
      cardEl.className = 'rogue-card';
      cardEl.setAttribute('data-skill-id', card.id);
      cardEl.innerHTML = `
        <div class="card-key-tag">[ ${index + 1} ]</div>
        <div class="card-icon">${card.icon}</div>
        <div class="card-title">${card.name}</div>
        <div class="card-type-tag">${card.tag || '战术增益'}</div>
        <div class="card-desc">${card.desc}</div>
        <button class="btn btn-primary card-select-btn">装配此技能</button>
      `;

      cardEl.addEventListener('click', () => {
        this.hideRoguelikeCardsModal();
        if (typeof onSelectCallback === 'function') {
          onSelectCallback(card);
        }
      });

      this.dom.roguelikeCardsContainer.appendChild(cardEl);
    });

    this.dom.roguelikeModal.classList.remove('hidden');
  }

  hideRoguelikeCardsModal() {
    if (this.dom.roguelikeModal) {
      this.dom.roguelikeModal.classList.add('hidden');
    }
  }

  showAchievementToast(definition) {
    if (!this.dom.achievementToast) return;
    if (this.dom.toastTitle) this.dom.toastTitle.textContent = definition.name || '获得新成就';
    if (this.dom.toastDesc) this.dom.toastDesc.textContent = definition.desc || '';
    if (this.dom.toastIcon) this.dom.toastIcon.textContent = definition.icon || '🏆';

    this.dom.achievementToast.classList.remove('hidden');
    this.dom.achievementToast.classList.add('show');

    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.dom.achievementToast.classList.remove('show');
      setTimeout(() => this.dom.achievementToast.classList.add('hidden'), 300);
    }, 3200);
  }

  showAchievementsModal(achievements) {
    if (!this.dom.achievementsModal) return;
    if (this.dom.achievementsList) {
      this.dom.achievementsList.innerHTML = '';
      achievements.forEach(item => {
        const row = document.createElement('div');
        row.className = `achievement-item ${item.unlocked ? 'unlocked' : 'locked'}`;
        row.innerHTML = `
          <div class="ach-icon">${item.icon || '🏆'}</div>
          <div class="ach-info">
            <div class="ach-name">${item.name} <span class="ach-status">${item.unlocked ? '✓ 已达成' : '🔒 未解锁'}</span></div>
            <div class="ach-desc">${item.desc}</div>
          </div>
        `;
        this.dom.achievementsList.appendChild(row);
      });
    }
    this.dom.achievementsModal.classList.remove('hidden');
  }

  hideAchievementsModal() {
    if (this.dom.achievementsModal) {
      this.dom.achievementsModal.classList.add('hidden');
    }
  }

  showReadyOverlay() {
    if (this.dom.readyOverlay) this.dom.readyOverlay.classList.remove('hidden');
    if (this.dom.pauseOverlay) this.dom.pauseOverlay.classList.add('hidden');
  }

  hideReadyOverlay() {
    if (this.dom.readyOverlay) this.dom.readyOverlay.classList.add('hidden');
  }

  showPauseOverlay() {
    if (this.dom.pauseOverlay) this.dom.pauseOverlay.classList.remove('hidden');
  }

  hidePauseOverlay() {
    if (this.dom.pauseOverlay) this.dom.pauseOverlay.classList.add('hidden');
  }

  showGameOverModal(reason, score, defaultName = 'Player 1') {
    if (this.dom.gameOverModal) {
      if (this.dom.modalReason) {
        this.dom.modalReason.textContent = reason === 'WALL' ? '💥 撞击墙壁，游戏结束！' : '💥 咬中自身，游戏结束！';
      }
      if (this.dom.modalFinalScore) {
        this.dom.modalFinalScore.textContent = String(score);
      }
      if (this.dom.inputPlayerName) {
        this.dom.inputPlayerName.value = defaultName;
      }
      this.dom.gameOverModal.classList.remove('hidden');
    }
  }

  hideGameOverModal() {
    if (this.dom.gameOverModal) {
      this.dom.gameOverModal.classList.add('hidden');
    }
  }

  showLeaderboardModal(leaderboard = []) {
    if (!this.dom.leaderboardModal) return;
    if (this.dom.leaderboardList) {
      this.dom.leaderboardList.innerHTML = '';
      if (leaderboard.length === 0) {
        const emptyLi = document.createElement('li');
        emptyLi.className = 'leaderboard-empty';
        emptyLi.textContent = '暂无英雄战报，快开始一局吧！';
        this.dom.leaderboardList.appendChild(emptyLi);
      } else {
        leaderboard.forEach((item, index) => {
          const li = document.createElement('li');
          li.className = 'leaderboard-item';
          li.innerHTML = `
            <span class="rank">#${index + 1}</span>
            <span class="player-name">${this.escapeHtml(item.playerName)}</span>
            <span class="score">${item.score} 分</span>
          `;
          this.dom.leaderboardList.appendChild(li);
        });
      }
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

  escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/[&<>"']/g, m => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[m]));
  }
}
