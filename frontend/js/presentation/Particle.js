/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/Particle.js
 * @description: 粒子对象池复用实体 (零堆内存增量分配)
 */
export class Particle {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.radius = 0;
    this.color = '#00f3ff';
    this.life = 0;
    this.maxLife = 30;
    this.gravity = 0.05;
    this.drag = 0.96; // 空气阻尼
    this.active = false;
  }

  reset(x, y, vx, vy, radius, color, maxLife = 30) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.color = color;
    this.maxLife = maxLife;
    this.life = maxLife;
    this.active = true;
  }

  update() {
    if (!this.active) return;
    this.vx *= this.drag;
    this.vy = this.vy * this.drag + this.gravity;
    this.x += this.vx;
    this.y += this.vy;
    this.life--;
    if (this.life <= 0) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active) return;
    const progress = this.life / this.maxLife; // 1.0 -> 0.0
    const alpha = Math.max(0, progress);
    const size = Math.max(0.5, this.radius * progress);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 8;
    ctx.shadowColor = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
