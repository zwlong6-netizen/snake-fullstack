# 任务书：[S3-整改] 贪吃蛇网站 v1.1 M-1 缺陷修复与单文件独立打包 (TASK-20261127-016)

## 任务背景
- 项目名称：贪吃蛇单机网页版 (Snake Web)
- 当前版本：v1.1 迭代
- 问题来源：S5 独立代码审查 (陆逊) 与 G3 代码门禁 (司马懿) 指出：
  - `index.html` 默认依赖 `<script type="module" src="js/main.js">`，当用户直接在本地文件系统双击 `index.html`（`file:///` 协议）运行时，主流浏览器会因 `origin=null` 的安全策略拒绝加载 ES Module，导致单机双击“点击无反应”。
  - G3 门禁裁决 `Conditional Pass`，要求开发工程师（关羽）在 S6 期间闭环提供单文件免服务运行版本或自动打包兼容机制。

## 目标与整改要求
1. **工作区绝对路径**：`/Users/zwl/Desktop/test2`
2. **打包脚本/产物交付**：
   - 更新或新增轻量打包构建脚本（如 `build.js`），将原生 ES Modules 及其 CSS/HTML 依赖整合成一个完全自包含的独立 HTML 文件（如 `dist/index.html` 或 `snake-standalone.html`），或者在根目录产出 `bundle.js` 并在 `index.html` 中提供非 module 的本地 fallback/自适应脚本；
   - 确保生成的独立文件在完全无 Node.js、无本地 Web Server、直接双击 `file:///` 打开的离线浏览器沙盒中 100% 正常运行：BGM 播放正常、画布与粒子渲染正常、操作响应正常；
   - 保持原有的 ES Module 模块化源码结构完整性，打包过程不可破坏 111 项单元测试。
3. **验证与报告**：
   - 运行单元测试 `node tests/run-tests.js` 确保 111/111 依然全绿；
   - 输出整改与打包验证说明。

## 目标产出
- 独立打包产物或打包脚本（如 `build.js` 及生成的可直接双击运行的独立单文件）
- 简要整改说明：`docs/testing/M1-remediation-report.md`

