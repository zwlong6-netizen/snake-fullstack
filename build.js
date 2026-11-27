/**
 * @file: /Users/zwl/Desktop/test2/build.js
 * @description: 零外部依赖的轻量打包脚本，将所有 ES 模块与 CSS 内联打包为单文件 standalone HTML，
 *               同时生成根目录 bundle.js 与升级 index.html 自动探测降级运行，确保 file:/// 本地双击 100% 可玩。
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getBundleScript() {
  // 按照依赖拓扑顺序读取并组装模块代码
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
    // 1. 移除 import 语句
    content = content.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?/gm, '');
    // 2. 替换 export class / export function / export const / export let
    content = content.replace(/^export\s+(class|function|const|let|var)\s+/gm, '$1 ');
    // 3. 替换 export { ... }
    content = content.replace(/^export\s*\{[\s\S]*?\};?/gm, '');
    // 4. 替换 export default
    content = content.replace(/^export\s+default\s+/gm, '');

    bundledCode += `// >>>>> File: ${relPath} >>>>>\n`;
    bundledCode += content.trim() + '\n\n';
  }

  bundledCode += `\n})();\n`;
  return bundledCode;
}

function build() {
  console.log('▶ [Build] 开始构建离线单文件与 bundle.js...');

  const bundleJs = getBundleScript();

  // 1. 写入根目录 bundle.js
  const bundlePath = path.join(__dirname, 'bundle.js');
  fs.writeFileSync(bundlePath, bundleJs, 'utf-8');
  console.log('  ✓ 写入 bundle.js 成功');

  // 2. 读取 CSS 资源并生成内联独立单文件 snake-standalone.html
  const cssThemes = fs.readFileSync(path.join(__dirname, 'css/themes.css'), 'utf-8');
  const cssMain = fs.readFileSync(path.join(__dirname, 'css/main.css'), 'utf-8');
  const cssResponsive = fs.readFileSync(path.join(__dirname, 'css/responsive.css'), 'utf-8');

  let htmlContent = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf-8');

  // 将 CSS 替换为 inline style
  const inlineStyles = `
  <style>
    /* Inlined themes.css */
    ${cssThemes}
    /* Inlined main.css */
    ${cssMain}
    /* Inlined responsive.css */
    ${cssResponsive}
  </style>`;

  htmlContent = htmlContent.replace(/<link rel="stylesheet" href="css\/themes\.css">[\s\S]*?<link rel="stylesheet" href="css\/responsive\.css">/, inlineStyles);

  // 将 script 替换为内联 bundle 脚本
  const inlineScript = `
  <script>
${bundleJs}
  </script>`;

  const standaloneHtml = htmlContent.replace(/<script type="module" src="js\/main\.js"><\/script>/, inlineScript);

  // 3. 产出 snake-standalone.html 与 dist/index.html
  const standalonePath = path.join(__dirname, 'snake-standalone.html');
  fs.writeFileSync(standalonePath, standaloneHtml, 'utf-8');
  console.log('  ✓ 写入 snake-standalone.html (完全自包含单文件，本地双击直开)');

  const distDir = path.join(__dirname, 'dist');
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }
  fs.writeFileSync(path.join(distDir, 'index.html'), standaloneHtml, 'utf-8');
  console.log('  ✓ 写入 dist/index.html');

  // 4. 优化 index.html：同时支持本地 file:/// 协议与 http 服务器托管协议自动兼容降级
  // 如果是 file:/// 协议打开，自动回退加载 bundle.js，避免 origin=null 导致模块加载受阻
  const hybridScriptTag = `
  <!-- 本地双击与现代 ESM 智能双模兼容加载器 -->
  <script>
    if (window.location.protocol === 'file:') {
      // 本地双击 file:/// 协议：加载非 module 的打包 bundle.js，彻底规避 CORS/null origin 限制
      const s = document.createElement('script');
      s.src = 'bundle.js';
      document.head.appendChild(s);
    } else {
      // 现代静态托管服务器：直接使用原生 ES Modules
      const s = document.createElement('script');
      s.type = 'module';
      s.src = 'js/main.js';
      document.head.appendChild(s);
    }
  </script>`;

  const updatedIndexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf-8')
    .replace(/<script type="module" src="js\/main\.js"><\/script>/, hybridScriptTag.trim());

  fs.writeFileSync(path.join(__dirname, 'index.html'), updatedIndexHtml, 'utf-8');
  console.log('  ✓ 更新 index.html：支持本地双击 (file:///) 与静态服务双模式智能自适应');

  console.log('✔ [Build] 打包构建全部完成！\n');
}

build();
