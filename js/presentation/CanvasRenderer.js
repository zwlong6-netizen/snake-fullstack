/**
 * @file: /Users/zwl/Desktop/test2/js/presentation/CanvasRenderer.js
 * @description: Canvas 网格高频渲染引擎（支持双缓冲与 3 套主题调色方案）
 */
export const THEME_PALETTES = Object.freeze({
  classic: {
    bg: '#121212',
    grid: 'rgba(76, 175, 80, 0.08)',
    snakeHead: '#4CAF50',
    snakeBody: '#81C784',
    snakeEye: '#ffffff',
    snakePupil: '#121212',
    food: '#F44336',
    foodGlow: 'rgba(244, 67, 54, 0.4)'
  },
  neon: {
    bg: '#0d0f18',
    grid: 'rgba(0, 243, 255, 0.08)',
    snakeHead: '#00f3ff',
    snakeBody: '#00a8ff',
    snakeEye: '#ffffff',
    snakePupil: '#0d0f18',
    food: '#ff0055',
    foodGlow: 'rgba(255, 0, 85, 0.6)'
  },
  retro: {
    bg: '#8b956d',
    grid: 'rgba(31, 36, 10, 0.12)',
    snakeHead: '#1f240a',
    snakeBody: '#2d3510',
    snakeEye: '#8b956d',
    snakePupil: '#1f240a',
    food: '#0f1304',
    foodGlow: 'transparent'
  }
});

export class CanvasRenderer {
  /**
   * @param {HTMLCanvasElement} canvas 
   * @param {string} [theme='classic']
   */
  constructor(canvas, theme = 'classic') {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.gridWidth = 20;
    this.gridHeight = 20;
    this.cellSize = 30; // 600 / 20 = 30px
    this.theme = theme;
  }

  setTheme(themeName) {
    if (THEME_PALETTES[themeName]) {
      this.theme = themeName;
    }
  }

  /**
   * 渲染当帧
   * @param {Object} session - GameSession
   */
  render(session) {
    if (!this.ctx || !session) return;

    const palette = THEME_PALETTES[this.theme] || THEME_PALETTES.classic;
    const width = this.canvas.width;
    const height = this.canvas.height;

    // 1. 清空画布并绘制背景
    this.ctx.fillStyle = palette.bg;
    this.ctx.fillRect(0, 0, width, height);

    // 2. 绘制微暗网格辅助线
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

    // 3. 绘制食物
    if (session.food) {
      this._renderFood(session.food, palette);
    }

    // 4. 绘制蛇身
    if (session.snake) {
      this._renderSnake(session.snake, palette);
    }
  }

  _renderFood(food, palette) {
    const px = food.x * this.cellSize;
    const py = food.y * this.cellSize;
    const radius = this.cellSize / 2 - 2;
    const cx = px + this.cellSize / 2;
    const cy = py + this.cellSize / 2;

    this.ctx.save();
    if (palette.foodGlow !== 'transparent') {
      this.ctx.shadowColor = palette.foodGlow;
      this.ctx.shadowBlur = 10;
    }

    this.ctx.fillStyle = palette.food;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    this.ctx.fill();

    // 苹果高光微点
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    this.ctx.beginPath();
    this.ctx.arc(cx - radius * 0.3, cy - radius * 0.3, radius * 0.25, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.restore();
  }

  _renderSnake(snake, palette) {
    const segments = snake.segments;
    const head = snake.head;

    // 绘制蛇身身体（首节之后）
    for (let i = 1; i < segments.length; i++) {
      const seg = segments[i];
      const px = seg.x * this.cellSize;
      const py = seg.y * this.cellSize;
      const pad = 1.5;

      this.ctx.fillStyle = palette.snakeBody;
      this._roundRect(
        this.ctx,
        px + pad,
        py + pad,
        this.cellSize - pad * 2,
        this.cellSize - pad * 2,
        4
      );
      this.ctx.fill();
    }

    // 绘制蛇头
    if (head) {
      const hx = head.x * this.cellSize;
      const hy = head.y * this.cellSize;
      const pad = 1;

      this.ctx.save();
      if (this.theme === 'neon') {
        this.ctx.shadowColor = palette.snakeHead;
        this.ctx.shadowBlur = 8;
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

      // 绘制蛇头眼睛（根据前进方向确定眼位）
      this._renderEyes(head, snake.currentDirection, palette);
    }
  }

  _renderEyes(head, direction, palette) {
    const hx = head.x * this.cellSize;
    const hy = head.y * this.cellSize;
    const size = this.cellSize;
    const eyeRadius = 3;
    const pupilRadius = 1.5;

    let eye1X, eye1Y, eye2X, eye2Y;
    let pupilOffX = 0, pupilOffY = 0;

    if (direction.name === 'UP') {
      eye1X = hx + size * 0.28;
      eye1Y = hy + size * 0.28;
      eye2X = hx + size * 0.72;
      eye2Y = hy + size * 0.28;
      pupilOffY = -1;
    } else if (direction.name === 'DOWN') {
      eye1X = hx + size * 0.28;
      eye1Y = hy + size * 0.72;
      eye2X = hx + size * 0.72;
      eye2Y = hy + size * 0.72;
      pupilOffY = 1;
    } else if (direction.name === 'LEFT') {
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

    // 眼白
    this.ctx.fillStyle = palette.snakeEye;
    this.ctx.beginPath();
    this.ctx.arc(eye1X, eye1Y, eyeRadius, 0, Math.PI * 2);
    this.ctx.arc(eye2X, eye2Y, eyeRadius, 0, Math.PI * 2);
    this.ctx.fill();

    // 瞳孔
    this.ctx.fillStyle = palette.snakePupil;
    this.ctx.beginPath();
    this.ctx.arc(eye1X + pupilOffX, eye1Y + pupilOffY, pupilRadius, 0, Math.PI * 2);
    this.ctx.arc(eye2X + pupilOffX, eye2Y + pupilOffY, pupilRadius, 0, Math.PI * 2);
    this.ctx.fill();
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
