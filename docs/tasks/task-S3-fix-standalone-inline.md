# 任务书：[S3-紧急修复] 修复 snake-standalone.html 内联打包彻底解决离线双击无响应 (TASK-20261127-022)

## 任务背景
- 老板反馈：“点击没反应啊”
- 根因分析：
  在 `snake-standalone.html` 中，底部的 `<script>` 并没有将 JS 代码真正内联在 HTML 文件中，而是依然保留了：
  ```javascript
  if (window.location.protocol === 'file:') {
    const s = document.createElement('script');
    s.src = 'bundle.js';
    document.head.appendChild(s);
  }
  ```
  在用户双击打开 `snake-standalone.html` 时，浏览器在 `file:///` 协议下动态注入外部 `<script src="bundle.js">`，受浏览器针对本地跨文件引用的严格同源安全策略限制，或由于当前工作目录相对路径解析偏差，导致 `bundle.js` 未能被执行，页面所有按钮点击无响应！
  同时，`build.js` 中的替换规则：
  ```javascript
  htmlContent.replace(/<script type="module" src="js\/main\.js"><\/script>/, inlineScript)
  ```
  因为 `index.html` 已经被改造成了智能加载器，导致该正则未匹配上，因此没有将 `bundleJs` 内联进 `snake-standalone.html`！

## 目标与修复要求
1. **工作区绝对路径**：`/Users/zwl/Desktop/test2`
2. **彻底修复 build.js**：
   - 确保 `snake-standalone.html` 是 **100% 纯自包含单文件**：所有 CSS 样式、所有 JavaScript 代码必须真正全部内嵌在 `snake-standalone.html` 自身的 `<style>` 与 `<script>` 标签内，绝对不要有任何动态加载外部 `bundle.js` 或外部文件的代码！
   - 确保即使把 `snake-standalone.html` 独立复制到桌面任何角落、移动到任何没有 `bundle.js` 的独立目录，双击后依然能秒开且所有按钮点击、按键控制、BGM、粒子、昼夜切换全部 100% 正常响应！
3. **修复 index.html 双模兼容**：
   - 如果用户直接双击 `index.html`，必须保证能优雅降级运行或者提供清晰直观的直开指引；但在单文件 `snake-standalone.html` 中必须彻底自包含。
4. **验证**：
   - 使用无头浏览器或浏览器沙盒验证双击独立打开 `snake-standalone.html` 后的 DOM、事件监听与点击响应；
   - 运行单元测试 `node tests/run-tests.js` 确保 126/126 项断言全部通过。

## 目标产出
- 修复后的 `build.js`、`snake-standalone.html`、`index.html`
- 修复说明

