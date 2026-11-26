# 贪吃蛇网站 · 纯前端单机版 (Snake Web)

纯前端单机版贪吃蛇网页小游戏。完全依赖现代浏览器原生能力（HTML5 Canvas + 原生 ES6+ 模块 + CSS3 + Web Audio API），零服务端依赖、零打包构建依赖，支持离线环境与 `file:///` 双击直接运行。

## 目录结构
```
├── index.html                           # 页面主入口（双击直接在浏览器打开游玩）
├── package.json                         # npm 模块声明与测试脚本配置
├── css/
│   ├── main.css                         # 主样式表（重置、排版、布局、弹窗动画）
│   ├── themes.css                       # 3 套主题调色方案（经典像素/暗夜霓虹/复古掌机）
│   └── responsive.css                   # 响应式布局与移动端触控面板适配
├── js/
│   ├── main.js                          # 应用程序启动入口引导与依赖注入
│   ├── domain/                          # DDD 领域层（核心业务模型，零外界依赖）
│   │   ├── models/
│   │   │   ├── CellCoordinate.js        # 坐标不可变值对象
│   │   │   ├── Direction.js             # 方向枚举与反向判定
│   │   │   ├── Snake.js                 # 蛇实体（身躯增长、碰撞与状态封装）
│   │   │   ├── Food.js                  # 食物值对象
│   │   │   └── GameSession.js           # 游戏会话聚合根与状态机
│   │   └── services/
│   │       ├── CollisionDetector.js     # 碰撞判定领域服务
│   │       └── FoodSpawner.js           # 食物安全随机生成算法
│   ├── application/                     # 应用层（业务用例编排）
│   │   ├── GameCoordinator.js           # 游戏总协调器、rAF 主循环与输入防抖缓冲
│   │   ├── ScoreboardService.js         # 排行榜与得分业务服务
│   │   └── PreferenceService.js         # 用户设置服务
│   ├── infrastructure/                  # 基础设施层
│   │   ├── storage/
│   │   │   ├── LocalStorageAdapter.js   # localStorage 适配器与容错防崩
│   │   │   └── InMemoryStorageAdapter.js# 内存降级存储适配器
│   │   └── audio/
│   │       └── WebAudioEngine.js        # 原生 Web Audio 振荡器 8-bit 音效合成
│   └── presentation/                    # 表现层
│       ├── CanvasRenderer.js            # Canvas 网格高频渲染引擎
│       ├── UIManager.js                 # DOM 交互、弹窗与排行榜渲染（防 XSS）
│       ├── KeyboardHandler.js           # 键盘输入监听器
│       └── TouchHandler.js              # 移动端手势与虚拟方向键监听器
└── tests/                               # 自动化单元测试
    ├── run-tests.js                     # 脱机自动化测试套件运行器
    ├── domain.test.js                   # 蛇运动、转向防抖、进食生长、碰撞判定单测
    ├── storage.test.js                  # 存储读写、异常容错与降级单测
    └── index.html                       # 浏览器端可视化单测运行器
```

## 运行与游玩
直接在浏览器中打开 `index.html` 即可畅玩。

### 操作说明
- **方向控制**：键盘 `W`/`A`/`S`/`D` 或 `↑`/`←`/`↓`/`→`
- **开始 / 暂停 / 继续**：`空格键` 或 `P`
- **重新开始**：`R`
- **移动端**：支持在屏幕区域滑动手势操控，或点击下方的虚拟方向键 (D-Pad)

## 自动化测试
```bash
# 通过 Node.js 运行自动化单测
node tests/run-tests.js

# 或直接在浏览器打开 tests/index.html 查看测试报告
```
