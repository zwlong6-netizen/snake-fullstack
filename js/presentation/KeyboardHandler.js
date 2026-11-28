/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/KeyboardHandler.js
 * @description: 键盘事件处理器 (v2.0: 支持升级卡牌 1/2/3 秒选与空格键激活相位折跃)
 */
import { Direction } from '../domain/models/Direction.js';

export class KeyboardHandler {
  /**
   * @param {Object} coordinator 
   * @param {Object} uiManager 
   * @param {Object} preferenceService 
   */
  constructor(coordinator, uiManager, preferenceService) {
    this.coordinator = coordinator;
    this.uiManager = uiManager;
    this.preferenceService = preferenceService;

    this.init();
  }

  init() {
    if (typeof window === 'undefined') return;

    window.addEventListener('keydown', (e) => {
      // 避免输入法或弹窗文本输入时捕获游戏按键
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) {
        return;
      }

      const key = e.key.toLowerCase();

      // v2.0: 升级选卡数字键 1 / 2 / 3
      if (['1', '2', '3'].includes(key)) {
        if (this.coordinator.state === 'LEVEL_UP') {
          e.preventDefault();
          this.coordinator.handleCardSelectKey(parseInt(key, 10) - 1);
          return;
        }
      }

      // 移动方向按键
      switch (key) {
        case 'arrowup':
        case 'w':
          e.preventDefault();
          this.coordinator.handleDirectionInput(Direction.UP);
          break;
        case 'arrowdown':
        case 's':
          e.preventDefault();
          this.coordinator.handleDirectionInput(Direction.DOWN);
          break;
        case 'arrowleft':
        case 'a':
          e.preventDefault();
          this.coordinator.handleDirectionInput(Direction.LEFT);
          break;
        case 'arrowright':
        case 'd':
          e.preventDefault();
          this.coordinator.handleDirectionInput(Direction.RIGHT);
          break;

        case ' ': // 空格键：开始 / 暂停 / 相位冲刺
          e.preventDefault();
          if (this.coordinator.state === 'READY') {
            this.coordinator.start();
          } else if (this.coordinator.state === 'PLAYING') {
            // 若习得相位折跃，空格优先触发冲刺；否则切换暂停
            if (this.coordinator.session && this.coordinator.session.acquiredSkills.has('phase_shift')) {
              this.coordinator.handleActionKey();
            } else {
              this.coordinator.togglePlayPause();
            }
          } else {
            this.coordinator.togglePlayPause();
          }
          break;

        case 'p': // P 键：专门暂停/恢复
          e.preventDefault();
          this.coordinator.togglePlayPause();
          break;

        case 'r': // 重启
          e.preventDefault();
          this.coordinator.restart();
          break;

        case 't': // 快捷切换昼夜
          e.preventDefault();
          if (this.uiManager.dom.btnThemeToggle) {
            this.uiManager.dom.btnThemeToggle.click();
          }
          break;

        case 'm': // 快捷切换音乐
          e.preventDefault();
          if (this.uiManager.dom.btnBgm) {
            this.uiManager.dom.btnBgm.click();
          }
          break;

        default:
          break;
      }
    });
  }
}
