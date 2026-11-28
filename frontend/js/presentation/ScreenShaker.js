/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/ScreenShaker.js
 * @description: 屏幕微震颤反馈控制器 (受控位移 ±3px，150ms 安全持续，防止频闪)
 */
export class ScreenShaker {
  /**
   * @param {HTMLElement} targetElement 
   */
  constructor(targetElement) {
    this.target = targetElement;
    this.isShaking = false;
    this.timerId = null;
    this.rafId = null;
  }

  /**
   * 触发微震反馈
   * @param {number} [durationMs=150]
   * @param {number} [intensity=3]
   */
  shake(durationMs = 150, intensity = 3) {
    if (!this.target) return;
    this.stop();
    this.isShaking = true;
    const startTime = performance.now();

    const applyFrame = (now) => {
      if (!this.isShaking) return;
      const elapsed = now - startTime;
      if (elapsed >= durationMs) {
        this.stop();
        return;
      }

      // 衰减比例 1.0 -> 0.0
      const damping = 1 - (elapsed / durationMs);
      const offsetX = (Math.random() * 2 - 1) * intensity * damping;
      const offsetY = (Math.random() * 2 - 1) * intensity * damping;

      this.target.style.transform = `translate(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px)`;
      this.rafId = requestAnimationFrame(applyFrame);
    };

    this.rafId = requestAnimationFrame(applyFrame);
  }

  stop() {
    this.isShaking = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.target) {
      this.target.style.transform = 'translate(0, 0)';
    }
  }
}
