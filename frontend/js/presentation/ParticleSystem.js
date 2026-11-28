/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/ParticleSystem.js
 * @description: 粒子系统对象池与爆破发射器 (定长 200 粒子，零 GC 压力)
 */
import { Particle } from './Particle.js';

export class ParticleSystem {
  constructor(maxParticles = 200) {
    this.pool = Array.from({ length: maxParticles }, () => new Particle());
  }

  /**
   * 触发进食爆破 (喷射 18~24 颗火花微粒子)
   * @param {number} x 画布逻辑坐标 X
   * @param {number} y 画布逻辑坐标 Y
   * @param {string} [color='#ff0055'] 粒子色彩
   */
  spawnEatBurst(x, y, color = '#ff0055') {
    const count = 18 + Math.floor(Math.random() * 7);
    for (let i = 0; i < count; i++) {
      const p = this._acquire();
      if (!p) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 3.5;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const radius = 2.5 + Math.random() * 2.0;
      const maxLife = 20 + Math.floor(Math.random() * 15);
      p.reset(x, y, vx, vy, radius, color, maxLife);
    }
  }

  /**
   * 触发死亡蛇身逐节解体连锁光爆 (每节 8 颗火花)
   * @param {Array<{x: number, y: number}>} segmentPixelCoords 蛇身各节像素坐标
   * @param {string} [headColor='#00f3ff']
   * @param {string} [bodyColor='#b026ff']
   */
  spawnDeathShatter(segmentPixelCoords, headColor = '#00f3ff', bodyColor = '#b026ff') {
    if (!Array.isArray(segmentPixelCoords)) return;
    segmentPixelCoords.forEach((seg, index) => {
      const color = index === 0 ? headColor : bodyColor;
      const count = 8;
      for (let i = 0; i < count; i++) {
        const p = this._acquire();
        if (!p) break;
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 4.0;
        p.reset(
          seg.x,
          seg.y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          2.0 + Math.random() * 2.5,
          color,
          30 + Math.floor(Math.random() * 20)
        );
      }
    });
  }

  update() {
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].active) {
        this.pool[i].update();
      }
    }
  }

  draw(ctx) {
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].active) {
        this.pool[i].draw(ctx);
      }
    }
  }

  clear() {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
    }
  }

  _acquire() {
    return this.pool.find(p => !p.active) || null;
  }
}
