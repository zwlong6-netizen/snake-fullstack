/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/CanvasRenderer.js
 * @description: Canvas 网格高频渲染引擎 (v1.2: 昼夜双主题、5类特殊道具食物专属材质图标与光晕)
 */
import { FoodType } from '../common/Constants.js';

export const THEME_PALETTES = Object.freeze({
  day: {
    bg: '#ffffff',
    grid: 'rgba(0, 0, 0, 0.04)',
    snakeHead: '#0052cc',
    snakeHeadGlow: 'rgba(0, 82, 204, 0.4)',
    snakeBodyStart: '#0052cc',
    snakeBodyEnd: '#00b894',
    snakeEye: '#ffffff',
    snakePupil: '#1a202c',
    food: '#ff334b',
    foodGlow: 'rgba(255, 51, 75, 0.4)'
  },
  night: {
    bg: '#0a0b12',
    grid: 'rgba(0, 243, 255, 0.07)',
    snakeHead: '#00f3ff',
    snakeHeadGlow: 'rgba(0, 243, 255, 0.85)',
    snakeBodyStart: '#00f3ff',
    snakeBodyEnd: '#b026ff',
    snakeEye: '#ffffff',
    snakePupil: '#0d0f18',
    food: '#ff0055',
    foodGlow: 'rgba(255, 0, 85, 0.85)'
  },
  neon: {
    bg: '#0a0b12',
    grid: 'rgba(0, 243, 255, 0.07)',
    snakeHead: '#00f3ff',
    snakeHeadGlow: 'rgba(0, 243, 255, 0.85)',
    snakeBodyStart: '#00f3ff',
    snakeBodyEnd: '#b026ff',
    snakeEye: '#ffffff',
    snakePupil: '#0d0f18',
    food: '#ff0055',
    foodGlow: 'rgba(255, 0, 85, 0.85)'
  },
  classic: {
    bg: '#121212',
    grid: 'rgba(76, 175, 80, 0.08)',
    snakeHead: '#4CAF50',
    snakeHeadGlow: 'rgba(76, 175, 80, 0.5)',
    snakeBodyStart: '#4CAF50',
    snakeBodyEnd: '#81C784',
    snakeEye: '#ffffff',
    snakePupil: '#121212',
    food: '#F44336',
    foodGlow: 'rgba(244, 67, 54, 0.6)'
  },
  retro: {
    bg: '#8b956d',
    grid: 'rgba(31, 36, 10, 0.12)',
    snakeHead: '#1f240a',
    snakeHeadGlow: 'transparent',
    snakeBodyStart: '#1f240a',
    snakeBodyEnd: '#2d3510',
    snakeEye: '#8b956d',
    snakePupil: '#1f240a',
    food: '#0f1304',
    foodGlow: 'transparent'
  }
});

export class CanvasRenderer {
  constructor(canvas, theme = 'day', particleSystem = null) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.gridWidth = 20;
    this.gridHeight = 20;
    this.cellSize = 30; // 600 / 20 = 30px
    this.theme = theme;
    this.particles = particleSystem;
  }

  setTheme(themeName) {
    if (THEME_PALETTES[themeName]) {
      this.theme = themeName;
    }
  }

  setParticleSystem(particleSystem) {
    this.particles = particleSystem;
  }

  render(session, timestamp = performance.now()) {
    if (!this.ctx || !session) return;

    const palette = THEME_PALETTES[this.theme] || THEME_PALETTES.day;
    const width = this.canvas.width;
    const height = this.canvas.height;

    // 1. 清空画布并绘制背景
    this.ctx.fillStyle = palette.bg;
    this.ctx.fillRect(0, 0, width, height);

    // 2. 绘制微暗网格
    this.ctx.strokeStyle = palette.grid;
    this.ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += this.cellSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
      this.ctx.stroke();
    }
    for (let y = 0; y <= height; y += this.cellSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
      this.ctx.stroke();
    }

    // 3. 绘制特殊食物与道具
    if (session.food) {
      this._renderFoodItem(session.food, palette, timestamp);
    }

    // 4. 绘制蛇身 (渐变流光 + 灵动朝向眼)
    if (session.snake) {
      this._renderSnake(session.snake, palette);
    }

    // 5. 绘制上层粒子 (爆裂火花)
    if (this.particles) {
      this.particles.draw(this.ctx);
    }
  }

  _renderFoodItem(food, palette, now) {
    const px = food.x * this.cellSize;
    const py = food.y * this.cellSize;
    const baseRadius = this.cellSize / 2 - 3;
    const cx = px + this.cellSize / 2;
    const cy = py + this.cellSize / 2;

    const type = food.type || FoodType.APPLE;

    // 正弦波 1.5Hz 呼吸脉冲缩放
    let pulseRate = 0.009;
    // 若金苹果倒计时最后 20 ticks，脉冲加速频闪
    if (food.isTemporary && food.ttl <= 20) {
      pulseRate = 0.025;
    }
    const pulse = Math.sin(now * pulseRate);
    const currentRadius = baseRadius + pulse * 1.6;

    this.ctx.save();

    // 根据不同食物道具类型配置色彩与光效
    let mainColor = palette.food;
    let glowColor = palette.foodGlow;
    let symbol = '';

    switch (type) {
      case FoodType.GOLDEN:
        mainColor = '#ffd700';
        glowColor = 'rgba(255, 215, 0, 0.85)';
        symbol = '★';
        break;
      case FoodType.SPEED_UP:
        mainColor = '#ff6600';
        glowColor = 'rgba(255, 102, 0, 0.8)';
        symbol = '⚡';
        break;
      case FoodType.SLOW_DOWN:
        mainColor = '#00ccff';
        glowColor = 'rgba(0, 204, 255, 0.8)';
        symbol = '❄';
        break;
      case FoodType.SHRINK:
        mainColor = '#00ff88';
        glowColor = 'rgba(0, 255, 136, 0.8)';
        symbol = '✂';
        break;
      case FoodType.APPLE:
      default:
        mainColor = palette.food;
        glowColor = palette.foodGlow;
        break;
    }

    if (glowColor !== 'transparent') {
      this.ctx.shadowColor = glowColor;
      this.ctx.shadowBlur = 12 + pulse * 4;
    }

    this.ctx.fillStyle = mainColor;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, Math.max(2, currentRadius), 0, Math.PI * 2);
    this.ctx.fill();

    // 外晕扩散环
    if (this.theme !== 'retro') {
      this.ctx.strokeStyle = mainColor;
      this.ctx.lineWidth = 1.2;
      this.ctx.globalAlpha = 0.4 + pulse * 0.2;
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, currentRadius + 3, 0, Math.PI * 2);
      this.ctx.stroke();
    }

    // 绘制特殊道具内嵌符文 (★, ⚡, ❄, ✂)
    if (symbol) {
      this.ctx.globalAlpha = 1.0;
      this.ctx.fillStyle = (type === FoodType.GOLDEN) ? '#332200' : '#ffffff';
      this.ctx.font = 'bold 12px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(symbol, cx, cy);
    } else {
      // 普通苹果高光点
      this.ctx.globalAlpha = 0.6;
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(cx - baseRadius * 0.3, cy - baseRadius * 0.3, baseRadius * 0.25, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.restore();
  }

  _renderSnake(snake, palette) {
    const segments = snake.segments;
    const head = snake.head;
    const total = segments.length;

    // 绘制蛇身 (双色线性插值流光渐变)
    for (let i = 1; i < total; i++) {
      const seg = segments[i];
      const px = seg.x * this.cellSize;
      const py = seg.y * this.cellSize;
      const pad = 1.5;

      const t = (i - 1) / Math.max(1, total - 2);
      const bodyColor = this._interpolateColor(palette.snakeBodyStart, palette.snakeBodyEnd, t);

      this.ctx.save();
      if (this.theme === 'neon' || this.theme === 'night') {
        this.ctx.shadowColor = bodyColor;
        this.ctx.shadowBlur = 6;
      }
      this.ctx.fillStyle = bodyColor;
      this._roundRect(
        this.ctx,
        px + pad,
        py + pad,
        this.cellSize - pad * 2,
        this.cellSize - pad * 2,
        5
      );
      this.ctx.fill();
      this.ctx.restore();
    }

    // 绘制蛇头
    if (head) {
      const hx = head.x * this.cellSize;
      const hy = head.y * this.cellSize;
      const pad = 1;

      this.ctx.save();
      if (palette.snakeHeadGlow !== 'transparent') {
        this.ctx.shadowColor = palette.snakeHeadGlow;
        this.ctx.shadowBlur = 12;
      }
      this.ctx.fillStyle = palette.snakeHead;
      this._roundRect(
        this.ctx,
        hx + pad,
        hy + pad,
        this.cellSize - pad * 2,
        this.cellSize - pad * 2,
        6
      );
      this.ctx.fill();
      this.ctx.restore();

      // 绘制朝向双眼
      this._renderEyes(head, snake.currentDirection, palette);
    }
  }

  _renderEyes(head, direction, palette) {
    const hx = head.x * this.cellSize;
    const hy = head.y * this.cellSize;
    const size = this.cellSize;
    const eyeRadius = 3.2;
    const pupilRadius = 1.6;

    let eye1X, eye1Y, eye2X, eye2Y;
    let pupilOffX = 0, pupilOffY = 0;

    const dirName = direction ? direction.name : 'RIGHT';
    if (dirName === 'UP') {
      eye1X = hx + size * 0.28;
      eye1Y = hy + size * 0.28;
      eye2X = hx + size * 0.72;
      eye2Y = hy + size * 0.28;
      pupilOffY = -1;
    } else if (dirName === 'DOWN') {
      eye1X = hx + size * 0.28;
      eye1Y = hy + size * 0.72;
      eye2X = hx + size * 0.72;
      eye2Y = hy + size * 0.72;
      pupilOffY = 1;
    } else if (dirName === 'LEFT') {
      eye1X = hx + size * 0.28;
      eye1Y = hy + size * 0.28;
      eye2X = hx + size * 0.28;
      eye2Y = hy + size * 0.72;
      pupilOffX = -1;
    } else { // RIGHT
      eye1X = hx + size * 0.72;
      eye1Y = hy + size * 0.28;
      eye2X = hx + size * 0.72;
      eye2Y = hy + size * 0.72;
      pupilOffX = 1;
    }

    this.ctx.save();
    this.ctx.fillStyle = palette.snakeEye;
    this.ctx.beginPath();
    this.ctx.arc(eye1X, eye1Y, eyeRadius, 0, Math.PI * 2);
    this.ctx.arc(eye2X, eye2Y, eyeRadius, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = palette.snakePupil;
    this.ctx.beginPath();
    this.ctx.arc(eye1X + pupilOffX, eye1Y + pupilOffY, pupilRadius, 0, Math.PI * 2);
    this.ctx.arc(eye2X + pupilOffX, eye2Y + pupilOffY, pupilRadius, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();
  }

  _interpolateColor(c1, c2, factor) {
    if (c1 === c2 || !c1.startsWith('#') || !c2.startsWith('#')) return c1;
    const r1 = parseInt(c1.substr(1, 2), 16);
    const g1 = parseInt(c1.substr(3, 2), 16);
    const b1 = parseInt(c1.substr(5, 2), 16);

    const r2 = parseInt(c2.substr(1, 2), 16);
    const g2 = parseInt(c2.substr(3, 2), 16);
    const b2 = parseInt(c2.substr(5, 2), 16);

    const r = Math.round(r1 + (r2 - r1) * factor);
    const g = Math.round(g1 + (g2 - g1) * factor);
    const b = Math.round(b1 + (b2 - b1) * factor);

    return `rgb(${r}, ${g}, ${b})`;
  }

  _roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
}
