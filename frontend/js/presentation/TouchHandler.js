/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/TouchHandler.js
 * @description: 移动端手势滑动与虚拟方向键交互监听器
 */
import { Direction } from '../domain/models/Direction.js';

export class TouchHandler {
  /**
   * @param {Object} coordinator - GameCoordinator
   * @param {HTMLElement} touchZone - 游戏画布或触摸响应区域
   */
  constructor(coordinator, touchZone) {
    this.coordinator = coordinator;
    this.touchZone = touchZone;

    this.startX = 0;
    this.startY = 0;
    this.minSwipeDistance = 25; // 触发有效滑动的最小像素距离

    this._onTouchStart = this._onTouchStart.bind(this);
    this._onTouchMove = this._onTouchMove.bind(this);
    this._onTouchEnd = this._onTouchEnd.bind(this);
  }

  bind() {
    if (!this.touchZone) return;
    this.touchZone.addEventListener('touchstart', this._onTouchStart, { passive: false });
    this.touchZone.addEventListener('touchmove', this._onTouchMove, { passive: false });
    this.touchZone.addEventListener('touchend', this._onTouchEnd, { passive: false });

    // 绑定屏幕虚拟方向键
    this._bindVirtualButtons();
  }

  _bindVirtualButtons() {
    if (typeof document === 'undefined') return;

    const btnUp = document.getElementById('vbtn-up');
    const btnDown = document.getElementById('vbtn-down');
    const btnLeft = document.getElementById('vbtn-left');
    const btnRight = document.getElementById('vbtn-right');

    const handlePress = (dir) => (e) => {
      e.preventDefault();
      this.coordinator.queueDirection(dir);
    };

    if (btnUp) {
      btnUp.addEventListener('touchstart', handlePress(Direction.UP), { passive: false });
      btnUp.addEventListener('click', handlePress(Direction.UP));
    }
    if (btnDown) {
      btnDown.addEventListener('touchstart', handlePress(Direction.DOWN), { passive: false });
      btnDown.addEventListener('click', handlePress(Direction.DOWN));
    }
    if (btnLeft) {
      btnLeft.addEventListener('touchstart', handlePress(Direction.LEFT), { passive: false });
      btnLeft.addEventListener('click', handlePress(Direction.LEFT));
    }
    if (btnRight) {
      btnRight.addEventListener('touchstart', handlePress(Direction.RIGHT), { passive: false });
      btnRight.addEventListener('click', handlePress(Direction.RIGHT));
    }
  }

  _onTouchStart(e) {
    if (!e.touches || e.touches.length === 0) return;
    const touch = e.touches[0];
    this.startX = touch.clientX;
    this.startY = touch.clientY;
  }

  _onTouchMove(e) {
    // 阻断画布上的默认页面滚动行为
    if (e.cancelable) {
      e.preventDefault();
    }
  }

  _onTouchEnd(e) {
    if (!e.changedTouches || e.changedTouches.length === 0) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - this.startX;
    const dy = touch.clientY - this.startY;

    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (Math.max(absDx, absDy) < this.minSwipeDistance) {
      // 滑动距离过小，判定为点击
      return;
    }

    if (absDx > absDy) {
      // 水平方向滑动
      if (dx > 0) {
        this.coordinator.queueDirection(Direction.RIGHT);
      } else {
        this.coordinator.queueDirection(Direction.LEFT);
      }
    } else {
      // 垂直方向滑动
      if (dy > 0) {
        this.coordinator.queueDirection(Direction.DOWN);
      } else {
        this.coordinator.queueDirection(Direction.UP);
      }
    }
  }
}
