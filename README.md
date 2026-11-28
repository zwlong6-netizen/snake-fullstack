# 赛博朋克贪吃蛇 · 前后端分离工程 (Snake Full-Stack)

本项目已全面重构成清晰规整的标准前后端工程结构： 

奋斗奋斗

```text
.
├── backend/          # Java Spring Boot 2.7.x 后端子工程 (端口 8080)
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/snake/backend/    # 控制器、DDD服务层、MyBatis持久层
│       ├── main/resources/                 # application.yml, schema.sql, mapper/
│       └── test/                           # 鉴权集成测试用例
├── frontend/         # 原生前端子工程 (HTML5 / ES Modules / CSS3 / Web Audio)
│   ├── css/          # 赛博朋克样式库 (含 auth.css 鉴权样式)
│   ├── js/           # 模块化领域模型与 UI/API 控制器
│   ├── tests/        # 213 项全模块前端自动化测试
│   ├── build.js      # 纯内联独立单文件打包脚本
│   ├── index.html    # 智能自适应加载主页
│   └── snake-standalone.html # 100% 纯自包含离线秒开单文件
├── docs/             # 需求、架构设计方案、测试验收报告与评审记录
└── package.json      # 根目录统一管理脚本 (Monorepo Scripts)
```

---

## 快速启动与命令

### 1. 根目录统一脚本
```bash
# 一键运行全栈自动化测试 (前端 213 项 + 后端 Spring Boot 3 项集成测试)
npm test

# 仅测试前端
npm run test:frontend

# 仅测试后端
npm run test:backend

# 启动后端服务
npm run start:backend

# 执行前端构建打包
npm run build:frontend
```

### 2. 独立运行说明
- **后端服务**：进入 `backend` 目录，执行 `mvn spring-boot:run` 启动于 `http://localhost:8080`（H2 控制台：`/h2-console`）。
- **前端游玩**：
  - **离线双击直开**：直接双击 [frontend/snake-standalone.html](file:///Users/zwl/Desktop/test2/frontend/snake-standalone.html) 即可单机畅玩。
  - **前后端联调体验**：在 `frontend` 目录下运行 `npx serve .` 访问 `index.html`，点击右上角【👤 登录 / 注册】即可与后端交互。
