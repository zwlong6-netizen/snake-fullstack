/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/KeyboardHandler.js
 * @description: 键盘按键捕获与交互处理器 (v1.1: 增补 M 键快捷切换 BGM)
 */
import { Direction } from '../domain/models/Direction.js';

export class KeyboardHandler {
  /**
   * @param {Object} coordinator - GameCoordinator
   */
  constructor(coordinator) {
    this.coordinator = coordinator;
    this._onKeyDown = this._onKeyDown.bind(this);
    this._bound = false;
  }

  bind() {
    if (typeof window === 'undefined' || this._bound) return;
    window.addEventListener('keydown', this._onKeyDown);
    this._bound = true;
  }

  unbind() {
    if (typeof window === 'undefined' || !this._bound) return;
    window.removeEventListener('keydown', this._onKeyDown);
    this._bound = false;
  }

  _onKeyDown(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      return;
    }

    const key = e.code || e.key;

    switch (key) {
      case 'ArrowUp':
      case 'KeyW':
      case 'w':
      case 'W':
        e.preventDefault();
        this.coordinator.queueDirection(Direction.UP);
        break;

      case 'ArrowDown':
      case 'KeyS':
      case 's':
      case 'S':
        e.preventDefault();
        this.coordinator.queueDirection(Direction.DOWN);
        break;

      case 'ArrowLeft':
      case 'KeyA':
      case 'a':
      case 'A':
        e.preventDefault();
        this.coordinator.queueDirection(Direction.LEFT);
        break;

      case 'ArrowRight':
      case 'KeyD':
      case 'd':
      case 'D':
        e.preventDefault();
        this.coordinator.queueDirection(Direction.RIGHT);
        break;

      case 'Space':
      case ' ':
        e.preventDefault();
        if (this.coordinator.state === 'READY') {
          this.coordinator.start();
        } else if (this.coordinator.state === 'PLAYING') {
          this.coordinator.pause();
        } else if (this.coordinator.state === 'PAUSED') {
          this.coordinator.resume();
        } else if (this.coordinator.state === 'GAME_OVER' || this.coordinator.state === 'VICTORY') {
          this.coordinator.restart();
        }
        break;

      case 'KeyP':
      case 'p':
      case 'P':
        e.preventDefault();
        if (this.coordinator.state === 'PLAYING') {
          this.coordinator.pause();
        } else if (this.coordinator.state === 'PAUSED') {
          this.coordinator.resume();
        }
        break;

      case 'KeyR':
      case 'r':
      case 'R':
        e.preventDefault();
        this.coordinator.restart();
        break;

      // v1.1 增补：M 键快捷切换 BGM 静音
      case 'KeyM':
      case 'm':
      case 'M':
        e.preventDefault();
        this.coordinator.toggleBgm();
        break;

      default:
        break;
    }
  }
}
