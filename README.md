# 贪吃蛇网站 · 纯前端单机版 (Snake Web v1.1)

纯前端单机版赛博朋克贪吃蛇网页小游戏。完全依赖现代浏览器原生能力（HTML5 Canvas + 原生 ES6+ 模块 + CSS3 + Web Audio API），零服务端依赖、零外部网络资源，支持离线环境与 `file:///` 双击直接运行。

## 运行与游玩（开箱即用）
- **方式一（单文件双击直开 · 极力推荐）**：直接双击 [snake-standalone.html](file:///Users/zwl/Desktop/test2/snake-standalone.html)（或 [dist/index.html](file:///Users/zwl/Desktop/test2/dist/index.html)），已将全量 HTML/CSS/JS 内联打包为一个独立自包含文件，任何断网离线电脑均可秒开畅玩！
- **方式二（自适应模式）**：直接双击 [index.html](file:///Users/zwl/Desktop/test2/index.html)，内建协议自适应加载器（`file:///` 自动回退至 `bundle.js`，HTTP 静态服务自动使用 ESM 模块）。
- **方式三（现代静态托管）**：在本地运行任意轻量 HTTP 静态服务（如 `npx serve .` 或 VSCode Live Server）访问 `index.html`。

### 操作说明
- **方向控制**：键盘 `W`/`A`/`S`/`D` 或 `↑`/`←`/`↓`/`→`
- **开始 / 暂停 / 继续**：`空格键` 或 `P`
- **重新开始**：`R`
- **BGM 音乐开关**：`M`
- **移动端**：支持在屏幕区域滑动手势操控，或点击下方的虚拟方向键 (D-Pad)

## 打包构建与自动化测试
```bash
# 执行零外部依赖打包构建（生成 bundle.js, snake-standalone.html 与 dist/index.html）
node build.js
# 或使用 npm 命令
npm run build

# 运行全模块自动化单元测试 (111 项断言)
node tests/run-tests.js
# 或使用 npm 命令
npm test

# 或在浏览器中打开 tests/index.html 查看可视化测试报告
```
