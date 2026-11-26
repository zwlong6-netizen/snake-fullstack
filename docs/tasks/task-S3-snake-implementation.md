# 任务书 · S3 贪吃蛇网站全模块代码实现与单元测试

**Task ID**：`TASK-20261127-004`
**派发时间**：2026-11-27 00:07
**派发人**：项目经理（刘备）
**接单人（Bot）**：开发工程师（关羽）
**任务阶段**：S3（功能开发与单元测试）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 版本 | 说明 |
|------|-------------|------|------|
| 架构设计说明书 | `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.0.md` | v1.0 | 系统分层、类契约与实现规范单一真源 |
| 设计对齐纪要 | `/Users/zwl/Desktop/test2/docs/design/handoff/snake-web-design-handoff-2026-11-27.md` | v1.0 | 架构与开发签署的 9 项实现约定 |
| PRD 需求规格说明书 | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md` | v1.0 | 业务规则与验收标准追溯 |
| G2 门禁评审报告 | `/Users/zwl/Desktop/test2/docs/reviews/gate/G2-snake-architecture-2026-11-27.md` | Pass | 门禁通过结论与开发落地提示 |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | - | 当前阶段 `S3` |

**开发落地强制提示（来自 G2 评审报告与对齐纪要）**：
1. **零外部网络与构建依赖**：代码采用现代原生 ES6+ Modules + 原生 CSS3，页面直接引用模块，支持 `file:///` 本地双击直接打开或任意静态 HTTP 服务器托管运行。
2. **两级输入防抖与容量为 2 的转向缓冲**：严格落地 `InputBuffer`（最大容量 2），防止单 Tick 内连续快速击键导致 180 度即时掉头反向自咬。
3. **Canvas 与 DOM 双层渲染**：
   - Canvas（600x600 逻辑网格）：只绘制蛇身、食物、网格背景与特效。
   - DOM 覆盖层：计分板、控制面板、弹窗、本地排行榜列表（使用 `textContent` 渲染防 XSS）。
4. **原生 Web Audio API 合成音效**：通过振荡器实时算法合成，无需外部音频文件；在用户首次交互（点击/按键/触控）时调用 `ctx.resume()` 解除浏览器自动播放限制。
5. **本地存储防崩与降级**：包裹 `try-catch` 解析，提供 Schema 校验与内存模式自动降级。

---

## 2. 预期产出（E2）

请按架构设计说明书 §2 目录拓扑完整实现并落盘以下源码与测试：

### 2.1 源码产出目录规范
```
/Users/zwl/Desktop/test2/
├── index.html                           # 页面主入口（HTML5 结构、DOM 视口与 Canvas 布局）
├── css/
│   ├── main.css                         # 主样式表（重置、布局、动画）
│   ├── themes.css                       # 主题皮肤变量（经典像素/暗夜霓虹/复古GameBoy）
│   └── responsive.css                   # 响应式布局与移动端触控面板适配
├── js/
│   ├── main.js                          # 应用程序启动入口引导
│   ├── domain/                          # 领域层（核心业务模型，零外界依赖）
│   │   ├── models/
│   │   │   ├── CellCoordinate.js        # 坐标不可变值对象
│   │   │   ├── Direction.js             # 方向枚举与反向判定
│   │   │   ├── Snake.js                 # 蛇实体（身躯增长、碰撞与状态）
│   │   │   ├── Food.js                  # 食物值对象
│   │   │   └── GameSession.js           # 游戏会话聚合根与状态机
│   │   └── services/
│   │       ├── CollisionDetector.js     # 碰撞判定领域服务
│   │       └── FoodSpawner.js           # 食物安全生成算法
│   ├── application/                     # 应用层（业务编排）
│   │   ├── GameCoordinator.js           # 游戏总协调器与主循环驱动
│   │   ├── ScoreboardService.js         # 排行榜与得分业务服务
│   │   └── PreferenceService.js         # 用户设置服务
│   ├── infrastructure/                  # 基础设施层
│   │   ├── storage/
│   │   │   ├── LocalStorageAdapter.js   # localStorage 适配器与容错
│   │   │   └── InMemoryStorageAdapter.js# 内存降级存储适配器
│   │   └── audio/
│   │       └── WebAudioEngine.js        # Web Audio API 振荡器音效引擎
│   └── presentation/                    # 表现层
│       ├── CanvasRenderer.js            # Canvas 网格渲染引擎
│       ├── UIManager.js                 # DOM 交互、弹窗与排行榜渲染
│       ├── KeyboardHandler.js           # 键盘输入监听器
│       └── TouchHandler.js              # 移动端手势与虚拟方向键监听器
└── tests/                               # 自动化单元测试
    ├── run-tests.js                     # 轻量级脱机自动化测试套件运行器
    ├── domain.test.js                   # 蛇运动、转向防抖、进食生长、碰撞判定单测
    └── storage.test.js                  # 存储读写、异常容错与降级单测
```

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 所有代码文件均落盘至 `/Users/zwl/Desktop/test2/` 指定目录，结构与架构说明书 100% 一致
- [ ] 零服务端依赖，双击 `index.html` 或通过任意轻量静态服务打开即可顺畅游玩
- [ ] 完整实现 PRD 定义的所有 P0/P1 特性（FR-001 ~ FR-011）：
  - 网格移动、防抖转向、进食加分、自身与边界碰撞死亡判定
  - 难度分级（简单/普通/困难速度梯度）
  - 主题皮肤动态切换（Classic / Neon / Retro）
  - 本地最高分与排行榜（Top 10）存取与重置
  - 原生 Web Audio 8-bit 音效与全局静音控制
  - 移动端虚拟按键与响应式适配
- [ ] 自动化测试全部通过：执行 `node tests/run-tests.js` 必须 100% PASS，无报错
- [ ] 严格遵循封装与安全规范：排行榜昵称渲染使用 `textContent` 防 XSS，无内存泄露隐患

**MUST NOT**：
- [ ] 不得引入 NPM 生产运行时外部依赖或打包工具（保持纯原生 ES6+ 现代模块）
- [ ] 不得将代码写到 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 18:00 (Asia/Shanghai) | 全量代码与测试落盘，单测 100% 通过，并通知 PM |

---

## 5. 升级路径与回传方式（E5）

- 编码过程中如遇到架构或设计契约疑问，可随时向 PM 提问。
- 代码编写及自测完成后，请**务必**通过以下命令回传 PM，以便立即启动 **S5 独立代码评审（陆逊）**：
  ```bash
  orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[S3完成] 贪吃蛇网站全模块代码实现与单测已交付" --body "代码已全量落盘至 /Users/zwl/Desktop/test2，自测单测 node tests/run-tests.js 100% 通过，请安排 S5 代码评审。"
  ```
