/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/CanvasRenderer.js
 * @description: Canvas 高频渲染引擎 (v1.3: 4款专属皮肤霓虹/彩虹/机甲/幽灵、连击漂浮字动效)
 */
import { FoodType, SKINS } from '../common/Constants.js';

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
    grid: 'rgba(0, 243, 255, 0.05)',
    snakeHead: '#00f3ff',
    snakeHeadGlow: 'rgba(0, 243, 255, 0.8)',
    snakeBodyStart: '#00f3ff',
    snakeBodyEnd: '#ff0055',
    snakeEye: '#ffffff',
    snakePupil: '#000000',
    food: '#ff0055',
    foodGlow: 'rgba(255, 0, 85, 0.8)'
  },
  classic: {
    bg: '#9bbc0f',
    grid: 'rgba(15, 56, 15, 0.08)',
    snakeHead: '#0f380f',
    snakeHeadGlow: 'rgba(15, 56, 15, 0.2)',
    snakeBodyStart: '#0f380f',
    snakeBodyEnd: '#306230',
    snakeEye: '#8bac0f',
    snakePupil: '#0f380f',
    food: '#0f380f',
    foodGlow: 'transparent'
  },
  neon: {
    bg: '#050508',
    grid: 'rgba(255, 0, 128, 0.08)',
    snakeHead: '#ffe600',
    snakeHeadGlow: 'rgba(255, 230, 0, 0.9)',
    snakeBodyStart: '#ffe600',
    snakeBodyEnd: '#00f3ff',
    snakeEye: '#ffffff',
    snakePupil: '#000000',
    food: '#ff0055',
    foodGlow: 'rgba(255, 0, 85, 0.8)'
  },
  retro: {
    bg: '#202020',
    grid: 'rgba(255, 255, 255, 0.04)',
    snakeHead: '#33ff33',
    snakeHeadGlow: 'rgba(51, 255, 51, 0.6)',
    snakeBodyStart: '#33ff33',
    snakeBodyEnd: '#118811',
    snakeEye: '#000000',
    snakePupil: '#33ff33',
    food: '#ff3333',
    foodGlow: 'rgba(255, 51, 51, 0.6)'
  }
});

export class CanvasRenderer {
  /**
   * @param {HTMLCanvasElement} canvas 
   * @param {number} [gridSize=20] 
   */
  constructor(canvas, gridSize = 20) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.gridSize = gridSize;
    this.theme = 'day';
    this.skin = SKINS.NEON;
    this.floatingTexts = []; // Combo 飘字对象: { text, x, y, alpha, color, size, isFever }
  }

  setTheme(themeName) {
    this.theme = THEME_PALETTES[themeName] ? themeName : 'day';
  }

  setSkin(skinName) {
    this.skin = Object.values(SKINS).includes(skinName) ? skinName : SKINS.NEON;
  }

  /**
   * 添加连击浮动文字
   * @param {string} text 
   * @param {number} gridX 
   * @param {number} gridY 
   * @param {boolean} [isFever=false] 
   */
  addFloatingText(text, gridX, gridY, isFever = false) {
    if (!this.canvas) return;
    const cellWidth = this.canvas.width / this.gridSize;
    const cellHeight = this.canvas.height / this.gridSize;
    const px = gridX * cellWidth + cellWidth / 2;
    const py = gridY * cellHeight - 6;

    this.floatingTexts.push({
      text,
      x: px,
      y: py,
      alpha: 1.0,
      scale: isFever ? 1.3 : 1.0,
      color: isFever ? '#ff3b30' : '#ff9500',
      isFever
    });
  }

  updateFloatingTexts(deltaMs = 16) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const item = this.floatingTexts[i];
      item.y -= 0.6; // 向上漂移
      item.alpha -= 0.025; // 渐隐
      if (item.alpha <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  render(session) {
    if (!this.ctx || !session) return;
    const { width, height } = this.canvas;
    const cellWidth = width / this.gridSize;
    const cellHeight = height / this.gridSize;
    const palette = THEME_PALETTES[this.theme] || THEME_PALETTES.day;

    this.ctx.clearRect(0, 0, width, height);

    // 1. 背景底色
    this.ctx.fillStyle = palette.bg;
    this.ctx.fillRect(0, 0, width, height);

    // 2. 网格线绘制
    this.ctx.strokeStyle = palette.grid;
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    for (let x = 0; x <= width; x += cellWidth) {
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += cellHeight) {
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
    }
    this.ctx.stroke();

    // 3. 绘制食物与道具
    if (session.food) {
      this.renderFood(session.food, cellWidth, cellHeight, palette);
    }

    // 4. 绘制蛇身 (依据当前选择的皮肤执行策略渲染)
    if (session.snake) {
      this.renderSnake(session.snake, cellWidth, cellHeight, palette);
    }


    // 5. v2.0 Roguelike 特效绘制 (磁力力场圈、能量护盾光泡、相位虚化)
    if (session.snake) {
      this.renderRoguelikeFX(session, cellWidth, cellHeight);
    }

    // 6. 绘制 Combo 飘字
    this.renderFloatingTexts();
  }

  renderFood(food, cellWidth, cellHeight, palette) {
    const x = food.coordinate.x * cellWidth;
    const y = food.coordinate.y * cellHeight;
    const cx = x + cellWidth / 2;
    const cy = y + cellHeight / 2;
    const radius = Math.min(cellWidth, cellHeight) / 2 - 2;

    this.ctx.save();
    switch (food.type) {
      case FoodType.GOLDEN: {
        this.ctx.shadowColor = '#ffd700';
        this.ctx.shadowBlur = 15;
        this.ctx.fillStyle = '#ffd700';
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = `bold ${Math.floor(cellWidth * 0.55)}px sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('★', cx, cy);
        break;
      }
      case FoodType.SPEED_UP: {
        this.ctx.shadowColor = '#ff3b30';
        this.ctx.shadowBlur = 12;
        this.ctx.fillStyle = '#ff3b30';
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = `bold ${Math.floor(cellWidth * 0.5)}px sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('⚡', cx, cy + 1);
        break;
      }
      case FoodType.SLOW_DOWN: {
        this.ctx.shadowColor = '#00f3ff';
        this.ctx.shadowBlur = 12;
        this.ctx.fillStyle = '#00c7ff';
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = `bold ${Math.floor(cellWidth * 0.5)}px sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('❄', cx, cy + 1);
        break;
      }
      case FoodType.SHRINK: {
        this.ctx.shadowColor = '#af52de';
        this.ctx.shadowBlur = 12;
        this.ctx.fillStyle = '#af52de';
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = `bold ${Math.floor(cellWidth * 0.5)}px sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('✂', cx, cy);
        break;
      }
      case FoodType.APPLE:
      default: {
        this.ctx.shadowColor = palette.foodGlow;
        this.ctx.shadowBlur = 10;
        this.ctx.fillStyle = palette.food;
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        this.ctx.fill();

        // 苹果叶子
        this.ctx.fillStyle = '#00b894';
        this.ctx.beginPath();
        this.ctx.ellipse(cx + 2, cy - radius + 2, 3, 2, Math.PI / 4, 0, Math.PI * 2);
        this.ctx.fill();
        break;
      }
    }
    this.ctx.restore();
  }

  renderSnake(snake, cellWidth, cellHeight, palette) {
    const body = snake.body;
    const head = snake.head;
    const len = snake.length;

    this.ctx.save();

    // 依据所选皮肤定制渲染
    switch (this.skin) {
      case SKINS.RAINBOW: {
        // 1. 彩虹流光皮肤：依据节次比例按 HSL 色环平滑渐变
        body.forEach((segment, index) => {
          const x = segment.x * cellWidth;
          const y = segment.y * cellHeight;
          const hue = Math.floor((index / Math.max(1, len)) * 360);
          this.ctx.fillStyle = `hsl(${hue}, 95%, 55%)`;
          this.ctx.shadowColor = `hsla(${hue}, 95%, 55%, 0.5)`;
          this.ctx.shadowBlur = 6;
          this.ctx.beginPath();
          this.ctx.roundRect(x + 1.5, y + 1.5, cellWidth - 3, cellHeight - 3, 5);
          this.ctx.fill();
        });

        // 头部纯金高光
        const hx = head.x * cellWidth;
        const hy = head.y * cellHeight;
        this.ctx.fillStyle = '#ffd700';
        this.ctx.shadowColor = '#ffd700';
        this.ctx.shadowBlur = 14;
        this.ctx.beginPath();
        this.ctx.roundRect(hx + 1, hy + 1, cellWidth - 2, cellHeight - 2, 7);
        this.ctx.fill();

        this.renderEyes(head, snake.direction, cellWidth, cellHeight, '#ffffff', '#000000');
        break;
      }

      case SKINS.MECHA: {
        // 2. 机甲重炮皮肤：硬朗金属方块、装甲斑纹与机械瞄准红眼
        body.forEach((segment, index) => {
          const x = segment.x * cellWidth;
          const y = segment.y * cellHeight;
          const isStripe = index % 2 === 0;
          this.ctx.fillStyle = isStripe ? '#3d405b' : '#2b2d42';
          this.ctx.strokeStyle = '#f4a261';
          this.ctx.lineWidth = 1.5;
          this.ctx.shadowBlur = 0;
          this.ctx.fillRect(x + 2, y + 2, cellWidth - 4, cellHeight - 4);
          this.ctx.strokeRect(x + 2, y + 2, cellWidth - 4, cellHeight - 4);
        });

        // 机甲头部钛黑
        const hx = head.x * cellWidth;
        const hy = head.y * cellHeight;
        this.ctx.fillStyle = '#1f2421';
        this.ctx.strokeStyle = '#e63946';
        this.ctx.lineWidth = 2;
        this.ctx.fillRect(hx + 1, hy + 1, cellWidth - 2, cellHeight - 2);
        this.ctx.strokeRect(hx + 1, hy + 1, cellWidth - 2, cellHeight - 2);

        // 机械发光红眼
        this.renderEyes(head, snake.direction, cellWidth, cellHeight, '#ff0055', '#ffffff');
        break;
      }

      case SKINS.GHOST: {
        // 3. 虚空幽灵皮肤：半透明虚化 + 正弦波微脉冲
        const pulse = 0.65 + Math.sin(Date.now() / 200) * 0.12;
        this.ctx.globalAlpha = pulse;

        body.forEach((segment, index) => {
          const x = segment.x * cellWidth;
          const y = segment.y * cellHeight;
          this.ctx.fillStyle = '#80ffea';
          this.ctx.shadowColor = 'rgba(128, 255, 234, 0.8)';
          this.ctx.shadowBlur = 10;
          this.ctx.beginPath();
          this.ctx.roundRect(x + 2, y + 2, cellWidth - 4, cellHeight - 4, 8);
          this.ctx.fill();
        });

        const hx = head.x * cellWidth;
        const hy = head.y * cellHeight;
        this.ctx.fillStyle = '#b3ffee';
        this.ctx.shadowColor = '#80ffea';
        this.ctx.shadowBlur = 16;
        this.ctx.beginPath();
        this.ctx.roundRect(hx + 1, hy + 1, cellWidth - 2, cellHeight - 2, 9);
        this.ctx.fill();

        this.renderEyes(head, snake.direction, cellWidth, cellHeight, '#ffffff', '#00f3ff');
        break;
      }

      case SKINS.NEON:
      default: {
        // 4. 赛博霓虹皮肤 (与当前 UI 主题完美融合的渐变高亮)
        body.forEach((segment, index) => {
          const x = segment.x * cellWidth;
          const y = segment.y * cellHeight;
          const ratio = index / Math.max(1, len);
          this.ctx.fillStyle = this.interpolateColor(palette.snakeBodyStart, palette.snakeBodyEnd, ratio);
          this.ctx.shadowBlur = 0;
          this.ctx.beginPath();
          this.ctx.roundRect(x + 1.5, y + 1.5, cellWidth - 3, cellHeight - 3, 4);
          this.ctx.fill();
        });

        // 蛇头
        const hx = head.x * cellWidth;
        const hy = head.y * cellHeight;
        this.ctx.shadowColor = palette.snakeHeadGlow;
        this.ctx.shadowBlur = 12;
        this.ctx.fillStyle = palette.snakeHead;
        this.ctx.beginPath();
        this.ctx.roundRect(hx + 1, hy + 1, cellWidth - 2, cellHeight - 2, 6);
        this.ctx.fill();

        this.renderEyes(head, snake.direction, cellWidth, cellHeight, palette.snakeEye, palette.snakePupil);
        break;
      }
    }

    this.ctx.restore();
  }

  renderEyes(head, direction, cellWidth, cellHeight, eyeColor, pupilColor) {
    const hx = head.x * cellWidth;
    const hy = head.y * cellHeight;
    const eyeRadius = Math.max(1.5, cellWidth * 0.12);
    const pupilRadius = Math.max(1, eyeRadius * 0.6);

    let eye1X, eye1Y, eye2X, eye2Y;
    if (direction.x === 1) { // 向右
      eye1X = hx + cellWidth * 0.7; eye1Y = hy + cellHeight * 0.25;
      eye2X = hx + cellWidth * 0.7; eye2Y = hy + cellHeight * 0.75;
    } else if (direction.x === -1) { // 向左
      eye1X = hx + cellWidth * 0.3; eye1Y = hy + cellHeight * 0.25;
      eye2X = hx + cellWidth * 0.3; eye2Y = hy + cellHeight * 0.75;
    } else if (direction.y === -1) { // 向上
      eye1X = hx + cellWidth * 0.25; eye1Y = hy + cellHeight * 0.3;
      eye2X = hx + cellWidth * 0.75; eye2Y = hy + cellHeight * 0.3;
    } else { // 向下
      eye1X = hx + cellWidth * 0.25; eye1Y = hy + cellHeight * 0.7;
      eye2X = hx + cellWidth * 0.75; eye2Y = hy + cellHeight * 0.7;
    }

    this.ctx.shadowBlur = 0;
    [ [eye1X, eye1Y], [eye2X, eye2Y] ].forEach(([ex, ey]) => {
      this.ctx.fillStyle = eyeColor;
      this.ctx.beginPath();
      this.ctx.arc(ex, ey, eyeRadius, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = pupilColor;
      this.ctx.beginPath();
      this.ctx.arc(ex + direction.x * 0.8, ey + direction.y * 0.8, pupilRadius, 0, Math.PI * 2);
      this.ctx.fill();
    });
  }

  renderFloatingTexts() {
    this.updateFloatingTexts();
    if (this.floatingTexts.length === 0) return;

    this.ctx.save();
    this.floatingTexts.forEach(item => {
      this.ctx.globalAlpha = Math.max(0, item.alpha);
      this.ctx.shadowColor = item.color;
      this.ctx.shadowBlur = 8;
      this.ctx.fillStyle = item.color;
      const fontSize = item.isFever ? 18 : 14;
      this.ctx.font = `bold ${fontSize}px sans-serif`;
      this.ctx.textAlign = 'center';
      this.ctx.fillText(item.text, item.x, item.y);
    });
    this.ctx.restore();
  }

  interpolateColor(color1, color2, factor) {
    if (color1.startsWith('#') && color2.startsWith('#')) {
      const c1 = parseInt(color1.slice(1), 16);
      const c2 = parseInt(color2.slice(1), 16);
      const r1 = (c1 >> 16) & 255, g1 = (c1 >> 8) & 255, b1 = c1 & 255;
      const r2 = (c2 >> 16) & 255, g2 = (c2 >> 8) & 255, b2 = c2 & 255;
      const r = Math.round(r1 + factor * (r2 - r1));
      const g = Math.round(g1 + factor * (g2 - g1));
      const b = Math.round(b1 + factor * (b2 - b1));
      return `rgb(${r}, ${g}, ${b})`;
    }
    return color1;
  }

  renderRoguelikeFX(session, cellWidth, cellHeight) {
    const head = session.snake.head;
    const hx = head.x * cellWidth + cellWidth / 2;
    const hy = head.y * cellHeight + cellHeight / 2;

    this.ctx.save();

    // 1. 磁力领域光环 (展开 2 格范围波纹)
    if (session.hasMagnet) {
      const radius = cellWidth * 2.5;
      const pulse = Math.sin(Date.now() / 250) * 4;
      this.ctx.strokeStyle = 'rgba(0, 243, 255, 0.25)';
      this.ctx.lineWidth = 1.5;
      this.ctx.setLineDash([4, 4]);
      this.ctx.beginPath();
      this.ctx.arc(hx, hy, radius + pulse, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    }

    // 2. 能量护盾发光保护罩
    if (session.hasShield || session.invincibleTicks > 0) {
      const shieldRadius = Math.max(cellWidth, cellHeight) * 0.85;
      const pulse = Math.sin(Date.now() / 150) * 2;
      this.ctx.strokeStyle = session.invincibleTicks > 0 ? '#ffea00' : '#00f3ff';
      this.ctx.shadowColor = session.invincibleTicks > 0 ? '#ffea00' : '#00f3ff';
      this.ctx.shadowBlur = 12;
      this.ctx.lineWidth = 2.5;
      this.ctx.beginPath();
      this.ctx.arc(hx, hy, shieldRadius + pulse, 0, Math.PI * 2);
      this.ctx.stroke();
    }

    // 3. 相位折跃虚化高光波
    if (session.phaseActiveTicks > 0) {
      this.ctx.strokeStyle = '#af52de';
      this.ctx.shadowColor = '#af52de';
      this.ctx.shadowBlur = 15;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(hx, hy, cellWidth * 1.2, 0, Math.PI * 2);
      this.ctx.stroke();
    }

    this.ctx.restore();
  }

}
