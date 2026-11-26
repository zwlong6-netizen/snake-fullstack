# 任务书 · S2 贪吃蛇网站技术架构与模块契约设计

**Task ID**：`TASK-20261127-001`
**派发时间**：2026-11-27 00:01
**派发人**：项目经理（刘备）
**接单人（Bot）**：方案架构师（周瑜）
**任务阶段**：S2（技术架构与功能设计）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 版本 | 说明 |
|------|-------------|------|------|
| PRD 规格说明书 | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md` | v1.0 | 需求单一真源（诸葛亮产出） |
| G1 门禁评审报告 | `/Users/zwl/Desktop/test2/docs/reviews/gate/G1-snake-prd-2026-11-26.md` | Pass | 门禁结论与建议（司马懿产出） |
| 准入准出标准 | `/Users/zwl/.orca/shared-harness/rules/01-stage-entry-exit.md` §S2 | Baseline | S2 架构准入准出核查基准 |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | - | 当前阶段 `S2` |

**前置注意与评审建议吸收**：
- [x] G1 门禁已 100% Pass，业务范围锁定：**纯前端单机版、零后端依赖、零外部服务调用**。
- [x] G1 门禁建议 1：会话内最高分暂存内存，游戏结算时再持久化到 `localStorage`，避免高频写磁盘。
- [x] G1 门禁建议 2：Canvas 游戏网格画布与 DOM UI 控制面板/弹层分层渲染，兼顾渲染性能与响应式布局体验。

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.0.md` | 新建 | 完整架构设计文档：<br>1. **技术栈选型与约束**（原生 HTML5 Canvas + 模块化 ES6+ + CSS3，零外部依赖构建，支持现代浏览器即开即用与本地双击运行）；<br>2. **系统分层架构与目录拓扑**（展示层 View、领域核心层 Domain、基础设施层 Infra/Storage/Audio）；<br>3. **DDD+OOP 核心类与接口设计**（GameSession, Snake, Food, Grid, LeaderboardService, PreferenceService, AudioEngine 等类的属性、方法与职责契约）；<br>4. **核心机制设计**：游戏主循环（`requestAnimationFrame` + 固定 Tick 步长）、按键输入防抖队列、碰撞检测算法、食物随机生成（防刷在蛇身）；<br>5. **音频引擎设计**：基于浏览器原生 Web Audio API 合成各种游戏音效参数；<br>6. **存储契约与单一真源定义**：`localStorage` 读写规范、Key 常量与 Schema 校验兜底；<br>7. **S3 模块拆分与实现建议**（为关羽后续编码提供清晰模块切分与依赖次序）。 |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 架构文档落盘至 `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.0.md` 且可读
- [ ] 严格遵守纯前端单机运行、零后端 API 依赖、支持 `file:///` 本地直接打开或任意静态服务器托管
- [ ] 核心类和接口具备清晰的方法签名、入参类型与返回值定义，达到开发“零歧义落地”标准
- [ ] 吸收 G1 门禁提出的最高分写入优化与 Canvas/DOM 分层渲染建议
- [ ] 提供端到端的单局状态转换图与组件交互时序图（Mermaid 格式）

**MUST NOT**：
- [ ] 不得将架构文件写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录
- [ ] 不得引入 Node.js 服务端运行时、外部 CDN 强依赖或复杂重型编译工具链

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 12:00 (Asia/Shanghai) | `snake-web-architecture-v1.0.md` 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

架构设计完成后，请通过以下命令回传 PM，以便立即启动 **G2 设计门禁评审**：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[S2完成] 贪吃蛇网站技术架构设计已交付" --body "产出路径：/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.0.md，请安排 G2 设计门禁评审。"
```
