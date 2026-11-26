# 技术架构与模块契约设计说明书 · 贪吃蛇网站（纯前端单机版）

**版本**：v1.0  
**状态**：定稿待审（Ready for G2 Review）  
**文档编号**：`ARCH-SNAKE-20261127-001`  
**编写人**：方案架构师（周瑜）  
**主责阶段**：S2 技术架构与功能设计  
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）  
**关联需求（PRD）**：[docs/requirements/snake-web-prd-v1.0.md](file:///Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md) (v1.0 / `REQ-SNAKE-20261126-001`)  
**门禁输入**：[docs/reviews/gate/G1-snake-prd-2026-11-26.md](file:///Users/zwl/Desktop/test2/docs/reviews/gate/G1-snake-prd-2026-11-26.md) (G1 100% Pass)  

---

## 1. 架构目标、技术选型与原则约束

### 1.1 系统架构目标
1. **纯前端单机与零外部依赖**：彻底摆脱对服务端 API、数据库和外部网络 CDN 的依赖，支持浏览器本地双击运行（`file:///` 协议）及任意静态资源服务器托管。
2. **极速首屏与高帧率稳定**：整包体积控制在 500KB 以内，渲染稳定在 60 FPS（帧耗时峰值 ≤ 16.6ms），无卡顿与内存泄漏。
3. **DDD + OOP 领域驱动设计**：核心游戏逻辑、计分规则与状态机高内聚在领域层中，保持高度可维护性与可测试性；通过接口契约与基础设施层解耦。
4. **多端平滑自适应**：同一套前端代码适配桌面端（键盘方向键 / WASD）与移动端触控屏（虚拟手柄 / 滑动手势），Canvas 逻辑网格与视口无损等比缩放。

### 1.2 技术选型清单

| 层次 / 领域 | 选型技术 | 版本 / 标准 | 选型依据与优势 |
|-------------|----------|-------------|----------------|
| **核心运行时** | 现代浏览器 ECMAScript | ES6+ (ES2020+) | 原生支持 ES Modules、Class 语法、可选链与空值合并，代码结构规范清晰 |
| **表现展示层** | HTML5 Canvas + 响应式 DOM / CSS3 | HTML5 / CSS3 | **分层渲染**：Canvas 专注游戏网格高速绘制（60 FPS），DOM 承载控制面板、排行榜与弹窗，兼顾性能与响应式布局 |
| **音频引擎** | 浏览器原生 Web Audio API | W3C Web Audio | 基于 `AudioContext` 振荡器动态合成音效，完全免除外部音频文件加载、解码耗时与跨域安全问题 |
| **数据持久化** | 浏览器原生 Web Storage | `localStorage` API | 纯前端键值持久化，搭配内存暂存（In-Memory Cache）与 JSON Schema 校验容错防崩 |
| **工程构建形态** | 原生模块化规范（Zero-Build / ESM） | 原生原生加载 | 零打包工具链依赖（免配置 Webpack/Vite/Node.js），可直接本地或静态部署调试，降低维护心智负担 |

### 1.3 核心设计原则（OOP & DDD）
- **SOLID 原则严格落实**：
  - **S（单一职责）**：`Snake` 仅管理蛇体行为，`CollisionDetector` 仅负责碰撞判定，`LeaderboardService` 仅维护榜单持久化，`GameSession` 仅负责单局调度编排。
  - **O（开闭原则）**：主题渲染采用策略模式（`ThemeStrategy`），新增主题只需扩展主题配置对象或实现渲染策略，无需改动核心绘制逻辑。
  - **L（里氏替换）**：存储接口 `IStorageAdapter` 统一抽象，`LocalStorageAdapter` 与 `MemoryStorageAdapter` 相互替换，无缝支持无痕模式或测试环境。
  - **I（接口隔离）**：控制器各取所需，音频事件通过发布订阅（`AudioEventObserver`）与核心游戏逻辑解耦。
  - **D（依赖倒置）**：领域层（Domain）完全独立，不直接引用 DOM 对象或 `localStorage` 全局变量，全部通过端口/服务注入。
- **不变式自保（Invariants Protection）**：
  - 蛇身节点不可直接被外部数组篡改，所有运动与进食均通过聚合根方法驱动（Tell, Don't Ask）。
  - 坐标值对象 `CellCoordinate` 与记录值对象 `ScoreEntry` 具备不可变性（`Object.freeze`）。

---

## 2. 总体逻辑架构与模块拓扑

### 2.1 系统四层分层架构

系统逻辑上遵循 DDD 四层架构，包与模块按照职责清晰隔离：

```
┌────────────────────────────────────────────────────────────────────────┐
│ 1. 用户接口层 (User Interface Layer / Presentation)                    │
│    ├── View: CanvasRenderer (游戏画布双缓冲渲染器)                      │
│    ├── UI: UIController (DOM控制面板、顶部看板、弹窗挂载)                │
│    └── Input: InputManager (键盘监听、移动端手势滑动手柄、虚拟 D-Pad)     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 2. 应用层 (Application Layer)                                          │
│    ├── GameCoordinator (游戏总编排器 / 门面 Facade)                      │
│    ├── LeaderboardApplicationService (排行榜查询与入榜用例编排)         │
│    └── PreferenceApplicationService (偏好设置加载与更新用例编排)         │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 3. 领域层 (Domain Layer - 核心业务逻辑，零外界依赖)                    │
│    ├── Aggregates (聚合根): GameSession, Leaderboard, UserPreferences  │
│    ├── Entities (实体): Snake                                          │
│    ├── Value Objects (值对象): CellCoordinate, Food, Direction, Score  │
│    ├── Domain Services (领域服务): CollisionDetector, FoodSpawner      │
│    └── Ports (仓储与设施端口接口): IStorageRepository, IAudioPort       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 4. 基础设施层 (Infrastructure Layer - 技术实现与适配器)                 │
│    ├── Storage: LocalStorageAdapter, InMemoryStorageFallback           │
│    ├── Audio: WebAudioSynthEngine (振荡器 8-bit 音效合成器)             │
│    └── Common: EventBus (轻量发布订阅信标总线)                          │
└────────────────────────────────────────────────────────────────────────┘
```

### 2.2 目录结构拓扑规范

项目工作区严格按照如下模块拓扑组织代码（`docs/design/` 作为架构基准，源码归属 S3 落地）：

```
/Users/zwl/Desktop/test2/
├── index.html                     # 单机主入口页面（宿主 DOM 骨架与脚本挂载）
├── css/
│   ├── style.css                  # 全局重置、排版与核心布局样式
│   ├── components.css             # 按钮、看板、弹窗与虚拟手柄组件样式
│   └── themes.css                 # 3 套视觉主题 CSS 变量与滤镜
├── js/
│   ├── app.js                     # 顶层引导入口（Bootstrap & DI 依赖注入初始化）
│   ├── common/
│   │   ├── Constants.js           # 业务常量（网格尺寸、按键码、存储 Key）
│   │   ├── EventBus.js            # 模块解耦事件总线（EventBus）
│   │   └── Types.js               # JSDoc 类型定义与枚举
│   ├── domain/                    # 纯净领域层
│   │   ├── model/
│   │   │   ├── CellCoordinate.js  # 坐标值对象 (x, y)
│   │   │   ├── Direction.js       # 运动矢量枚举与反向判定
│   │   │   ├── Food.js            # 食物值对象
│   │   │   ├── ScoreEntry.js      # 排行榜条目值对象
│   │   │   ├── Snake.js           # 蛇实体（身躯节点链与前进逻辑）
│   │   │   └── GameSession.js     # 游戏会话聚合根（状态机与生命周期）
│   │   └── service/
│   │       ├── CollisionDetector.js # 碰撞检测领域服务
│   │       └── FoodSpawner.js     # 食物防重安全随机生成算法
│   ├── application/               # 应用编排层
│   │   ├── GameCoordinator.js     # 游戏循环驱动与总体协调
│   │   ├── LeaderboardService.js  # 排行榜用例服务
│   │   └── PreferenceService.js   # 用户偏好用例服务
│   ├── infrastructure/            # 基础设施层
│   │   ├── storage/
│   │   │   ├── StorageInterface.js # 存储端口契约接口
│   │   │   ├── LocalStorageAdapter.js # 本地存储适配器 (含容错防崩)
│   │   │   └── MemoryStorageAdapter.js # 内存降级适配器
│   │   └── audio/
│   │       └── WebAudioEngine.js  # Web Audio API 振荡器音效引擎
│   └── presentation/              # 展示层
│       ├── renderer/
│       │   ├── CanvasRenderer.js  # Canvas 网格高频渲染器 (双缓冲)
│       │   └── ThemePalette.js    # 主题调色板映射
│       ├── input/
│       │   ├── KeyboardHandler.js # 键盘按键捕获与队列防抖
│       │   └── TouchHandler.js    # 触屏滑动手势与虚拟手柄
│       └── ui/
│           ├── ScoreboardView.js  # 顶部即时得分与最高分看板
│           ├── ModalView.js       # 模态对话框（昵称输入、排行榜、设置）
│           └── NotificationView.js# 轻量 Toast 提示
└── docs/                          # 项目工程文档集（单一真源）
    ├── requirements/              # 需求文档 (PRD)
    ├── reviews/                   # 门禁报告与评审记录
    ├── design/                    # 架构与模块契约（本设计）
    │   └── registry/adr/          # 架构决策记录 (ADR)
    └── status/                    # 进度与状态台账
```

---

## 3. DDD 领域模型设计与核心类契约

### 3.1 限界上下文映射与落地表

| PRD 限界上下文 | 架构模块划分 | 对应核心类 | 职责与边界 |
|----------------|--------------|------------|------------|
| `GameSessionContext` | `domain/model/GameSession.js`<br>`domain/model/Snake.js`<br>`domain/service/*` | `GameSession`<br>`Snake`<br>`FoodSpawner`<br>`CollisionDetector` | 单局核心逻辑、状态机跃迁、节点移动判定、食物生成，不关心音效播放细节与本地物理持久化。 |
| `ScoreboardContext` | `domain/model/ScoreEntry.js`<br>`application/LeaderboardService.js` | `Leaderboard`<br>`ScoreEntry`<br>`LeaderboardService` | Top 10 榜单排序（得分降序、时间先后）、入榜门槛裁决、清空榜单，依赖存储端口。 |
| `PreferenceContext` | `domain/model/UserPreferences.js`<br>`application/PreferenceService.js` | `UserPreferences`<br>`PreferenceService` | 维护主题皮肤标识、难度时钟级别、全局静音状态与历史昵称。 |

### 3.2 核心类接口定义与契约规范

#### 3.2.1 基础值对象：`CellCoordinate` & `Direction`

```javascript
/**
 * @file: /js/domain/model/CellCoordinate.js
 * @description: 离散网格单元格坐标不可变值对象
 */
export class CellCoordinate {
  /**
   * @param {number} x - 横向坐标 [0, 19]
   * @param {number} y - 纵向坐标 [0, 19]
   */
  constructor(x, y) {
    this.x = Object.freeze(Math.floor(x));
    this.y = Object.freeze(Math.floor(y));
    Object.freeze(this);
  }

  /**
   * 判断两坐标是否等价
   * @param {CellCoordinate} other 
   * @returns {boolean}
   */
  equals(other) {
    if (!other) return false;
    return this.x === other.x && this.y === other.y;
  }

  /**
   * 按照偏移生成新坐标
   * @param {number} dx 
   * @param {number} dy 
   * @returns {CellCoordinate}
   */
  translate(dx, dy) {
    return new CellCoordinate(this.x + dx, this.y + dy);
  }
}

/**
 * @file: /js/domain/model/Direction.js
 * @description: 移动方向枚举与反向判定
 */
export const Direction = Object.freeze({
  UP:    Object.freeze({ name: 'UP', dx: 0, dy: -1 }),
  DOWN:  Object.freeze({ name: 'DOWN', dx: 0, dy: 1 }),
  LEFT:  Object.freeze({ name: 'LEFT', dx: -1, dy: 0 }),
  RIGHT: Object.freeze({ name: 'RIGHT', dx: 1, dy: 0 }),

  /**
   * 判定两个方向是否互为 180 度反向
   * @param {Direction} d1 
   * @param {Direction} d2 
   * @returns {boolean}
   */
  isOpposite(d1, d2) {
    if (!d1 || !d2) return false;
    return (d1.dx + d2.dx === 0) && (d1.dy + d2.dy === 0);
  }
});
```

#### 3.2.2 实体类：`Snake`

```javascript
/**
 * @file: /js/domain/model/Snake.js
 * @description: 蛇实体，严格封装节点状态与移动进食行为
 */
export class Snake {
  /**
   * @param {CellCoordinate[]} initialSegments - 初始节点序列，首位为蛇头
   * @param {Direction} initialDirection - 初始方向
   */
  constructor(initialSegments, initialDirection = Direction.RIGHT) {
    /** @type {CellCoordinate[]} */
    this._segments = [...initialSegments];
    /** @type {Direction} */
    this._currentDirection = initialDirection;
  }

  get head() {
    return this._segments[0];
  }

  get body() {
    return this._segments.slice(1);
  }

  get segments() {
    return [...this._segments];
  }

  get length() {
    return this._segments.length;
  }

  get currentDirection() {
    return this._currentDirection;
  }

  /**
   * 预判下一步移动将到达的蛇头目标坐标
   * @param {Direction} direction 
   * @returns {CellCoordinate}
   */
  peekNextHead(direction = this._currentDirection) {
    return this.head.translate(direction.dx, direction.dy);
  }

  /**
   * 转向（自保：反向无效）
   * @param {Direction} newDirection 
   * @returns {boolean} 是否成功改变方向
   */
  changeDirection(newDirection) {
    if (Direction.isOpposite(this._currentDirection, newDirection)) {
      return false;
    }
    this._currentDirection = newDirection;
    return true;
  }

  /**
   * 执行一步标准前进（无进食，末尾弹出）
   * @param {CellCoordinate} nextHead 
   */
  move(nextHead) {
    this._segments.unshift(nextHead);
    this._segments.pop();
  }

  /**
   * 执行进食成长前进（末尾不弹出，身长+1）
   * @param {CellCoordinate} nextHead 
   */
  growAndMove(nextHead) {
    this._segments.unshift(nextHead);
  }

  /**
   * 检查目标坐标是否在自身身躯上（除蛇头）
   * @param {CellCoordinate} coord 
   * @returns {boolean}
   */
  occupiesBody(coord) {
    return this.body.some(seg => seg.equals(coord));
  }

  /**
   * 检查目标坐标是否在包含蛇头的整条蛇身上
   * @param {CellCoordinate} coord 
   * @returns {boolean}
   */
  occupies(coord) {
    return this._segments.some(seg => seg.equals(coord));
  }
}
```

#### 3.2.3 领域服务：`CollisionDetector` & `FoodSpawner`

```javascript
/**
 * @file: /js/domain/service/CollisionDetector.js
 * @description: 碰撞检测纯领域服务
 */
export class CollisionDetector {
  /**
   * @param {number} gridWidth 默认 20
   * @param {number} gridHeight 默认 20
   */
  constructor(gridWidth = 20, gridHeight = 20) {
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;
  }

  /**
   * 检查是否发生越界撞墙
   * @param {CellCoordinate} targetCoord 
   * @returns {boolean}
   */
  isOutOfBounds(targetCoord) {
    return (
      targetCoord.x < 0 ||
      targetCoord.x >= this.gridWidth ||
      targetCoord.y < 0 ||
      targetCoord.y >= this.gridHeight
    );
  }

  /**
   * 检查是否自咬
   * @param {CellCoordinate} targetCoord 
   * @param {Snake} snake 
   * @returns {boolean}
   */
  isSelfBite(targetCoord, snake) {
    return snake.occupiesBody(targetCoord);
  }
}

/**
 * @file: /js/domain/service/FoodSpawner.js
 * @description: 食物防刷在蛇身的安全随机生成算法
 */
export class FoodSpawner {
  /**
   * @param {number} gridWidth 
   * @param {number} gridHeight 
   */
  constructor(gridWidth = 20, gridHeight = 20) {
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;
  }

  /**
   * 在剩余可用空网格中随机选取并实例化 Food
   * @param {Snake} snake 
   * @returns {CellCoordinate|null} 当占满全屏时返回 null 表示通关
   */
  spawn(snake) {
    const occupiedSet = new Set(snake.segments.map(s => `${s.x},${s.y}`));
    const availableCells = [];

    for (let x = 0; x < this.gridWidth; x++) {
      for (let y = 0; y < this.gridHeight; y++) {
        if (!occupiedSet.has(`${x},${y}`)) {
          availableCells.push(new CellCoordinate(x, y));
        }
      }
    }

    if (availableCells.length === 0) {
      return null; // 全棋盘占满胜利
    }

    const randomIndex = Math.floor(Math.random() * availableCells.length);
    return availableCells[randomIndex];
  }
}
```

#### 3.2.4 聚合根：`GameSession`

```javascript
/**
 * @file: /js/domain/model/GameSession.js
 * @description: 单局游戏会话聚合根，管理生命周期与状态跃迁
 */
export const SessionState = Object.freeze({
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY'
});

export class GameSession {
  /**
   * @param {Object} options
   * @param {string} options.difficulty - 'easy' | 'normal' | 'hard'
   * @param {CollisionDetector} options.collisionDetector
   * @param {FoodSpawner} options.foodSpawner
   */
  constructor({ difficulty = 'normal', collisionDetector, foodSpawner }) {
    this.id = 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    this.difficulty = difficulty;
    this.state = SessionState.READY;
    this.score = 0;
    this.collisionDetector = collisionDetector;
    this.foodSpawner = foodSpawner;

    // 初始化蛇身：默认 (9,10), (8,10), (7,10)
    const initHead = new CellCoordinate(9, 10);
    const initBody1 = new CellCoordinate(8, 10);
    const initBody2 = new CellCoordinate(7, 10);
    this.snake = new Snake([initHead, initBody1, initBody2], Direction.RIGHT);

    // 生成首个食物
    this.food = this.foodSpawner.spawn(this.snake);
    
    // 得分基数映射表
    this.scoreMap = { easy: 10, normal: 20, hard: 30 };
  }

  start() {
    if (this.state === SessionState.READY) {
      this.state = SessionState.PLAYING;
      return true;
    }
    return false;
  }

  pause() {
    if (this.state === SessionState.PLAYING) {
      this.state = SessionState.PAUSED;
      return true;
    }
    return false;
  }

  resume() {
    if (this.state === SessionState.PAUSED) {
      this.state = SessionState.PLAYING;
      return true;
    }
    return false;
  }

  /**
   * 处理方向转向指令
   * @param {Direction} newDirection 
   * @returns {boolean}
   */
  changeDirection(newDirection) {
    if (this.state !== SessionState.PLAYING) return false;
    return this.snake.changeDirection(newDirection);
  }

  /**
   * 核心驱动方法：由外部时钟每个 Tick 触发一次步进
   * @returns {Object} 步进结果事件包 { type, score, foodEaten, reason }
   */
  step() {
    if (this.state !== SessionState.PLAYING) {
      return { type: 'NOOP' };
    }

    const nextHead = this.snake.peekNextHead();

    // 1. 边界撞墙检查
    if (this.collisionDetector.isOutOfBounds(nextHead)) {
      this.state = SessionState.GAME_OVER;
      return { type: 'COLLISION', reason: 'WALL', score: this.score };
    }

    // 2. 自咬检查
    if (this.collisionDetector.isSelfBite(nextHead, this.snake)) {
      this.state = SessionState.GAME_OVER;
      return { type: 'COLLISION', reason: 'SELF', score: this.score };
    }

    // 3. 进食判定
    if (this.food && nextHead.equals(this.food)) {
      this.snake.growAndMove(nextHead);
      const points = this.scoreMap[this.difficulty] || 20;
      this.score += points;

      const nextFood = this.foodSpawner.spawn(this.snake);
      if (!nextFood) {
        this.state = SessionState.VICTORY;
        return { type: 'VICTORY', score: this.score };
      }
      this.food = nextFood;
      return { type: 'FOOD_EATEN', score: this.score, pointsAdded: points, food: this.food };
    }

    // 4. 普通移动
    this.snake.move(nextHead);
    return { type: 'MOVED', head: nextHead };
  }
}
```

---

## 4. 核心系统机制与算法设计

### 4.1 游戏主循环机制（Game Loop）

为兼顾**平滑渲染（60 FPS）**与**确定性离散步进（固定步长 Tick）**，系统采用“`requestAnimationFrame` 驱动高频画面重绘 + 累积时间片驱动固定逻辑 Tick”的高精度游戏循环机制：

```mermaid
flowchart TD
    RAF[requestAnimationFrame 循环触发] --> CalcDelta[计算当前帧耗时 delta = now - lastTime]
    CalcDelta --> Accumulate[累积至 accumulator += delta]
    Accumulate --> CheckTick{accumulator >= tickInterval ?}
    CheckTick -- 是 --> ProcessInput[消费一次输入防抖队列中的有效转向]
    ProcessInput --> GameStep[执行 session.step 进行逻辑步进]
    GameStep --> TriggerEvent[广播领域事件: 食物被吃/移动/碰撞死亡]
    TriggerEvent --> SubAccumulator[accumulator -= tickInterval]
    SubAccumulator --> CheckTick
    CheckTick -- 否 --> RenderFrame[执行 CanvasRenderer.render 渲染当帧]
    RenderFrame --> NextRAF[请求下一帧 requestAnimationFrame]
```

#### 速度分级配置对应表

```javascript
export const TICK_INTERVAL_MS = Object.freeze({
  easy: 180,   // 简单模式：步长 180ms
  normal: 120, // 普通模式：步长 120ms
  hard: 75     // 困难模式：步长 75ms
});
```

### 4.2 按键输入防抖与安全队列（Input Queue）

**缺陷杜绝**：在标准网格贪吃蛇中，如果玩家在单次 Tick 周期内极速连续敲击例如 `Right` 和 `Down`，若未做防抖缓冲，蛇可能在一次 Tick 判定中连续转向导致 180 度折返自咬。  
**解决方案**：输入控制器维护一个固定容量为 2 的有序指令队列 `directionQueue`：
1. 监听 `keydown` / 手势输入，过滤非方向按键。
2. 输入的新方向不得与队列中最后一个预备方向反向，也不得与当前运动方向反向。
3. 队列最多只缓存 2 个未决转向指令，防止用户狂按按键导致队列延迟滞后。
4. 每次逻辑 `Tick` 到来时，从队列首部弹出（`shift`）且仅弹出 1 个有效方向应用到 `snake.changeDirection()`。

```javascript
export class InputBuffer {
  constructor() {
    this.queue = [];
    this.maxQueueSize = 2;
  }

  push(direction, currentDirection) {
    const referenceDir = this.queue.length > 0 ? this.queue[this.queue.length - 1] : currentDirection;
    if (Direction.isOpposite(referenceDir, direction) || referenceDir === direction) {
      return false; // 无效或反向
    }
    if (this.queue.length < this.maxQueueSize) {
      this.queue.push(direction);
      return true;
    }
    return false;
  }

  pop() {
    return this.queue.shift() || null;
  }

  clear() {
    this.queue = [];
  }
}
```

### 4.3 渲染引擎与 Canvas / DOM 分层架构（G1 评审建议落地）

采用 Canvas + DOM 分层架构：
1. **下层（Background / Grid Canvas）**：使用 `<canvas id="game-canvas">`。仅负责网格线、蛇体各节像素/圆角矩形、食物粒子与主题发光渲染，充分利用硬件 GPU 加速。
2. **上层（Interactive DOM Overlay）**：采用绝对定位覆盖在 Canvas 之上的 HTML5 语义化节点：
   - 顶部仪表盘：`#scoreboard`（即时得分、最高分、难度标签、喇叭按钮、设置按钮）。
   - 交互提示层：`#pause-overlay`（暂停提示与继续倒计时）、`#gameover-modal`（结算面板、昵称输入与上榜动效）。
   - 移动端控制器：`#mobile-controls`（虚拟方向键十字 D-Pad 与操作功能键）。

**响应式缩放方案**：Canvas 画布内部固定逻辑分辨率为 `600px × 600px`（每格固定逻辑尺寸 `30px × 30px`，20×20 网格）。通过 CSS `aspect-ratio: 1 / 1; width: min(90vw, 560px); height: auto;` 保持等比自适应，确保像素坐标映射完全一致。

---

## 5. Web Audio 原生合成音频引擎设计

为彻底实现“零外部静态资源依赖”，音频引擎基于浏览器 W3C 原生 `AudioContext` 实时合成声音：

### 5.1 音效合成参数配置表

| 音效类型 | 触发时机 | 振荡器波形 (WaveType) | 频率包络 (Frequency Envelope) | 增益曲线 (Gain Envelope) | 持续时长 (s) |
|----------|----------|------------------------|--------------------------------|--------------------------|--------------|
| **进食 (Eat)** | 蛇头坐标与食物重合 | `sine` (正弦波) | 600Hz 线性跃升至 880Hz | 0.25 线性衰减至 0.01 | 0.08 秒 |
| **死亡 (Die)** | 撞墙或自咬触发 Game Over | `sawtooth` (锯齿波) | 320Hz 骤降至 65Hz | 0.35 指数衰减至 0.001 | 0.30 秒 |
| **按键 (Click)** | 界面按钮点击或开始游戏 | `square` (方波) | 固定 440Hz 短促脉冲 | 0.15 极速降至 0.01 | 0.03 秒 |
| **上榜 (Victory/Record)** | 创下历史新高或入榜 Top 10 | `triangle` (三角波) | 523Hz(C5) -> 659Hz(E5) -> 784Hz(G5) 琶音 | 0.3 渐弱 | 0.35 秒 |

### 5.2 核心代码骨架

```javascript
/**
 * @file: /js/infrastructure/audio/WebAudioEngine.js
 * @description: 原生 Web Audio 振荡器无外部资源音效合成器
 */
export class WebAudioEngine {
  constructor() {
    this.ctx = null;
    this.soundEnabled = true;
  }

  _initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    // 浏览器用户手势激活音频上下文
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = !!enabled;
  }

  playEatSound() {
    if (!this.soundEnabled) return;
    this._initContext();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.linearRampToValueAtTime(880, now + 0.08);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.08);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.08);
  }

  playGameOverSound() {
    if (!this.soundEnabled) return;
    this._initContext();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.3);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.3);
  }

  playClickSound() {
    if (!this.soundEnabled) return;
    this._initContext();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;

    osc.type = 'square';
    osc.frequency.setValueAtTime(440, now);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.03);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.03);
  }
}
```

---

## 6. 存储契约、读写优化与容错设计

### 6.1 物理存储键与单一真源

所有 Key 统一添加 `snake_game_v1_` 前缀，严格按照 PRD §5 契约执行：

```javascript
export const STORAGE_KEYS = Object.freeze({
  PREFERENCES: 'snake_game_v1_preferences',
  LEADERBOARD: 'snake_game_v1_leaderboard',
  HIGHSCORE:   'snake_game_v1_highscore'
});
```

### 6.2 最高分写入时机优化（G1 评审建议 1 落地）

**性能问题**：若在每次蛇进食增加分数时都执行 `localStorage.setItem(HIGHSCORE, ...)`，频繁的同步磁盘写操作会引发主线程 I/O 阻塞或掉帧。  
**架构决策**：
1. **内存暂存机制**：应用层维持会话最高分 `sessionHighScore = Math.max(storageHighScore, currentScore)`，在内存中随当前得分同步跳动，驱动页面顶部看板实时更新。
2. **结算时持久化**：仅在当局状态跃迁为 `GAME_OVER` 或 `VICTORY` 结算时，或者用户刷新/关闭网页前夕（`beforeunload` 事件），才将新创造的历史最高分物理序列化写入 `localStorage`。

### 6.3 存储适配器异常容错与降级矩阵

```mermaid
flowchart TD
    Req[Storage 读写请求] --> TryBlock{执行 try 块}
    TryBlock -- 正常 --> CheckSchema{Schema 结构完整性校验}
    CheckSchema -- 校验通过 --> ReturnData[返回纯净数据]
    CheckSchema -- 字段缺失 --> DefenseMerge[Object.assign 防御性合并默认值]
    DefenseMerge --> ReturnData

    TryBlock -- 捕获异常 JSON.parse 出错 --> LogWarn[打印 Warning 日志并自动重置默认值]
    LogWarn --> ResetDefault[重置物理 Key 为默认 Schema]
    ResetDefault --> ReturnData

    TryBlock -- 捕获 QuotaExceeded / Safari无痕 --> MemoryFallback[无缝降级为 InMemoryStorageAdapter]
    MemoryFallback --> NotifyUser[Toast 提示: 存储受限, 当次会话有效]
    NotifyUser --> ReturnData
```

---

## 7. 详细时序图与状态跃迁图

### 7.1 单局完整生命周期时序图

```mermaid
sequenceDiagram
    autonumber
    actor Player as 玩家
    participant UI as UIController / View
    participant Coordinator as GameCoordinator
    participant Session as GameSession (聚合根)
    participant Audio as WebAudioEngine
    participant LB as LeaderboardService
    participant Storage as LocalStorageAdapter

    Player->>UI: 点击开始 / 按空格键
    UI->>Audio: playClickSound()
    UI->>Coordinator: startGame()
    Coordinator->>Session: start()
    Session-->>Coordinator: state=PLAYING

    loop 游戏主循环 (requestAnimationFrame + Tick)
        Player->>UI: 输入方向 (ArrowDown / 滑动)
        UI->>Coordinator: queueDirection(DOWN)
        Note over Coordinator: 消费输入缓冲队列
        Coordinator->>Session: step()
        
        alt 进食事件 (FOOD_EATEN)
            Session-->>Coordinator: FOOD_EATEN (score=20)
            Coordinator->>Audio: playEatSound()
            Coordinator->>UI: updateScore(20), renderNewFood()
        else 撞墙或自咬 (COLLISION)
            Session-->>Coordinator: COLLISION (reason=WALL)
            Coordinator->>Audio: playGameOverSound()
            Coordinator->>UI: triggerGameOver(finalScore)
        else 正常前进 (MOVED)
            Session-->>Coordinator: MOVED
            Coordinator->>UI: render()
        end
    end

    Note over Coordinator,LB: 游戏结束结算流程
    Coordinator->>Storage: flushHighScore(finalScore)
    Coordinator->>LB: checkEligibleForTop10(finalScore)
    alt 符合前 10 名入榜门槛
        LB-->>UI: showNameInputModal()
        Player->>UI: 输入昵称 "Zhuge" 提交
        UI->>LB: addRecord({ name: "Zhuge", score: finalScore })
        LB->>Storage: saveLeaderboard()
        LB-->>UI: refreshLeaderboardView()
    else 未入榜
        UI->>UI: showGameOverSummaryModal()
    end
```

---

## 8. 需求可追溯性矩阵（RTM 承接）

| PRD 功能编号 | 功能特性名称 | 优先级 | 架构承接模块与实现类 | 关键设计保证 |
|--------------|--------------|:------:|----------------------|--------------|
| **FR-001** | 网格与世界设定 | P0 | `Constants.js`, `CanvasRenderer.js` | 20×20 逻辑坐标系，CSS 视口等比自适应 |
| **FR-002** | 蛇体初始化与移动机制 | P0 | `Snake.js`, `GameSession.js` | 长度 3 节居中，单 Tick 防抖队列杜绝 180 度自咬 |
| **FR-003** | 食物生成与进食机制 | P0 | `FoodSpawner.js`, `GameSession.js` | 防刷在蛇身的安全随机生成，吃满 400 节胜利结算 |
| **FR-004** | 碰撞检测与死亡判定 | P0 | `CollisionDetector.js`, `GameSession.js` | 越界检测与自咬检测，严格冻结状态机 |
| **FR-005** | 游戏控制状态与快捷键 | P0 | `GameCoordinator.js`, `KeyboardHandler.js` | 空格/P/R 映射，失焦自动切 PAUSED |
| **FR-006** | 移动端触控交互适配 | P1 | `TouchHandler.js`, DOM D-Pad | 滑动偏角判定与虚拟按键，阻止默认上下滚动 |
| **FR-007** | 难度分级与速度调节 | P1 | `Constants.js`, `GameCoordinator.js` | Easy(180ms), Normal(120ms), Hard(75ms) 定时器控制 |
| **FR-008** | 多套主题皮肤切换 | P1 | `ThemePalette.js`, `themes.css` | Classic / Neon / Retro，Canvas 调色板与 CSS 变量解耦 |
| **FR-009** | Web Audio 原生合成音效 | P1 | `WebAudioEngine.js` | 振荡器合成 4 种音效，全局静音开关持久化 |
| **FR-010** | 即时得分与最高分看板 | P0 | `ScoreboardView.js`, `GameCoordinator.js` | 内存暂存刷新最高分看板，结算物理写入 |
| **FR-011** | 本地排行榜与数据入榜 | P1 | `LeaderboardService.js`, `ModalView.js` | 严格 Top 10 得分降序与时间戳排序，清空二次确认 |

---

## 9. S3 编码实现建议与模块实施路线图

为开发工程师（关羽）实施 S3 编码提供清晰的拆解与实施依赖次序：

```mermaid
flowchart TD
    Step1["Step 1: 基础设施与公共契约<br/>Constants, EventBus, StorageAdapters, WebAudioEngine"] --> Step2["Step 2: 纯净领域层构建<br/>CellCoordinate, Direction, Snake, FoodSpawner, CollisionDetector, GameSession"]
    Step2 --> Step3["Step 3: 应用编排层与存储联通<br/>PreferenceService, LeaderboardService, GameCoordinator"]
    Step3 --> Step4["Step 4: 渲染与输入控制层<br/>CanvasRenderer, KeyboardHandler, TouchHandler"]
    Step4 --> Step5["Step 5: DOM UI 交互层与装配<br/>ScoreboardView, ModalView, themes.css, app.js (DI 组合)"]
```

1. **Step 1（基础设施基石）**：优先编写 `Constants.js`、`StorageAdapter.js`、`WebAudioEngine.js`，保证本地存储的读写健壮性。
2. **Step 2（核心领域逻辑）**：完成 `Snake`、`CollisionDetector`、`FoodSpawner` 及 `GameSession`，通过离线单测或断言验证移动、碰撞与进食机制。
3. **Step 3（状态编排与用例）**：实现 `GameCoordinator`，将输入队列、固定时间片驱动与领域状态机紧密联结。
4. **Step 4（图形与交互挂接）**：实现 `CanvasRenderer` 绘制蛇头眼睛、身体圆角与发光效果，集成键盘监听与移动端手势。
5. **Step 5（UI 弹窗与最终集成）**：编写 DOM 控制面板、排行榜弹窗与设置菜单，通过 `app.js` 完成依赖注入与事件编排。
