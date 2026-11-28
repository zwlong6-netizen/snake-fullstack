/**
 * @file: /Users/zwl/Desktop/test2/build.js
 * @description: 零外部依赖的轻量打包脚本，将所有 ES 模块与 CSS 内联打包为真正的 100% 纯自包含 standalone HTML，
 *               同时生成根目录 bundle.js 与升级 index.html 自动探测降级运行，确保 file:/// 本地双击 100% 可玩。
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getBundleScript() {
  const files = [
    // 1. 常量
    'js/common/Constants.js',
    // 2. 领域层
    'js/domain/models/CellCoordinate.js',
    'js/domain/models/Direction.js',
    'js/domain/models/Food.js',
    'js/domain/models/Snake.js',
    'js/domain/services/CollisionDetector.js',
    'js/domain/services/FoodSpawner.js',
    'js/domain/models/RoguelikeExpState.js',
    'js/domain/services/SkillRegistry.js',
    'js/domain/models/GameSession.js',
    // 3. 基础设施层
    'js/infrastructure/storage/InMemoryStorageAdapter.js',
    'js/infrastructure/storage/LocalStorageAdapter.js',
    'js/infrastructure/audio/BgmSynthesizer.js',
    'js/infrastructure/audio/WebAudioEngine.js',
    // 4. 表现层
    'js/presentation/Particle.js',
    'js/presentation/ParticleSystem.js',
    'js/presentation/ScreenShaker.js',
    'js/presentation/CanvasRenderer.js',
    'js/presentation/UIManager.js',
    // 5. 应用层
    'js/application/ScoreboardService.js',
    'js/application/AchievementService.js',
    'js/application/PreferenceService.js',
    'js/application/GameCoordinator.js',
    // 6. 输入处理
    'js/presentation/KeyboardHandler.js',
    'js/presentation/TouchHandler.js',
    // 7. 入口执行
    'js/main.js'
  ];

  let bundledCode = `(function() {\n'use strict';\n\n`;

  for (const relPath of files) {
    const fullPath = path.join(__dirname, relPath);
    let content = fs.readFileSync(fullPath, 'utf-8');

    // 清洗 ES module 的 import / export 语法，使之在单个 IIFE 作用域下无缝运行
    content = content.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?/gm, '');
    content = content.replace(/^export\s+(class|function|const|let|var)\s+/gm, '$1 ');
    content = content.replace(/^export\s*\{[\s\S]*?\};?/gm, '');
    content = content.replace(/^export\s+default\s+/gm, '');

    bundledCode += `// >>>>> File: ${relPath} >>>>>\n`;
    bundledCode += content.trim() + '\n\n';
  }

  bundledCode += `\n})();\n`;
  return bundledCode;
}

function build() {
  console.log('▶ [Build] 开始构建纯内联独立单文件与 bundle.js...');

  const bundleJs = getBundleScript();

  // 1. 写入根目录 bundle.js
  const bundlePath = path.join(__dirname, 'bundle.js');
  fs.writeFileSync(bundlePath, bundleJs, 'utf-8');
  console.log('  ✓ 写入 bundle.js 成功');

  // 2. 读取 CSS 资源
  const cssThemes = fs.readFileSync(path.join(__dirname, 'css/themes.css'), 'utf-8');
  const cssMain = fs.readFileSync(path.join(__dirname, 'css/main.css'), 'utf-8');
  const cssResponsive = fs.readFileSync(path.join(__dirname, 'css/responsive.css'), 'utf-8');

  // 3. 构建 100% 纯自包含单文件 (snake-standalone.html / dist/index.html)
  let rawHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf-8');

  const inlineStyles = `
  <style>
    /* Inlined themes.css */
    ${cssThemes}
    /* Inlined main.css */
    ${cssMain}
    /* Inlined responsive.css */
    ${cssResponsive}
  </style>`;

  // 3.1 替换所有外部 CSS link 为纯内联样式
  rawHtml = rawHtml.replace(
    /<link\s+rel="stylesheet"\s+href="css\/themes\.css">[\s\S]*?<link\s+rel="stylesheet"\s+href="css\/responsive\.css">/i,
    inlineStyles
  );

  // 3.2 找到 </body> 闭合标签前的所有脚本，彻底替换为纯内联 JavaScript 引擎代码！
  const pureInlineScript = `
  <!-- 100% 纯自包含离线运行脚本 (零外部依赖，本地双击 100% 顺畅游玩) -->
  <script>
${bundleJs}
  </script>`;

  // 严格从最后一个 <script> 到 </body> 之间替换
  const lastScriptIdx = rawHtml.lastIndexOf('<script');
  const bodyCloseIdx = rawHtml.lastIndexOf('</body>');
  if (lastScriptIdx !== -1 && bodyCloseIdx !== -1 && bodyCloseIdx > lastScriptIdx) {
    rawHtml = rawHtml.slice(0, lastScriptIdx) + pureInlineScript + '\n' + rawHtml.slice(bodyCloseIdx);
  }

  const standalonePath = path.join(__dirname, 'snake-standalone.html');
  fs.writeFileSync(standalonePath, rawHtml, 'utf-8');
  console.log('  ✓ 写入 snake-standalone.html (真正 100% 纯内联自包含单文件，本地双击秒开)');

  const distDir = path.join(__dirname, 'dist');
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }
  fs.writeFileSync(path.join(distDir, 'index.html'), rawHtml, 'utf-8');
  console.log('  ✓ 写入 dist/index.html');

  // 4. 优化 index.html 主入口
  const hybridScriptTag = `
  <!-- 本地双击与现代 ESM 智能双模兼容加载器 -->
  <script>
    if (window.location.protocol === 'file:') {
      // 本地双击 file:/// 协议：尝试加载 bundle.js，如遇浏览器同源限制可直接使用 snake-standalone.html
      const s = document.createElement('script');
      s.src = 'bundle.js';
      s.onerror = function() {
        console.warn('本地跨文件加载受阻，推荐直接打开 snake-standalone.html 畅玩');
      };
      document.head.appendChild(s);
    } else {
      // 现代静态托管服务器：直接使用原生 ES Modules
      const s = document.createElement('script');
      s.type = 'module';
      s.src = 'js/main.js';
      document.head.appendChild(s);
    }
  </script>`;

  let indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf-8');
  // 替换 index.html 最后一个 script 块
  const idxLastScript = indexHtml.lastIndexOf('<script');
  const idxBodyClose = indexHtml.lastIndexOf('</body>');
  if (idxLastScript !== -1 && idxBodyClose !== -1 && idxBodyClose > idxLastScript) {
    indexHtml = indexHtml.slice(0, idxLastScript) + hybridScriptTag.trim() + '\n' + indexHtml.slice(idxBodyClose);
    fs.writeFileSync(path.join(__dirname, 'index.html'), indexHtml, 'utf-8');
  }
  console.log('  ✓ 更新 index.html 智能双模加载器');

  console.log('✔ [Build] 纯内联打包构建全部完成！\n');
}

build();
