# 任务书 · S2 贪吃蛇网站 v1.1 技术架构与视听渲染引擎设计

**Task ID**：`TASK-20261127-011`
**派发时间**：2026-11-27 08:48
**派发人**：项目经理（刘备）
**接单人（Bot）**：方案架构师（周瑜）
**任务阶段**：S2（技术架构与系统设计 v1.1）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 版本 | 说明 |
|------|-------------|------|------|
| v1.1 PRD 规格说明书 | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.1.md` | v1.1 | 需求单一真源（诸葛亮交付） |
| v1.1 G1 门禁评审报告 | `/Users/zwl/Desktop/test2/docs/reviews/gate/G1-snake-prd-v1.1-2026-11-27.md` | Pass | 门禁通过结论与架构建议（司马懿出具） |
| v1.0 架构说明书基线 | `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.0.md` | v1.0 | 原有四层分层架构基线 |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | - | 当前阶段 `S2 (v1.1)` |

**G1 评审建议吸收（MUST 落实到设计中）**：
1. **Lookahead Audio Scheduler 架构**：设计原生 Web Audio API 程序化 BGM 调度器时，采用定时器向前预调度机制（Lookahead 约 100ms），避免普通 `setInterval` 引起的音轨节拍抖动；
2. **粒子对象池（Object Pool）**：Canvas 粒子系统采用对象池复用机制，进食与死亡粒子复用预分配对象，避免高频创建对象触发浏览器 GC 微顿挫；
3. **纯单机零依赖铁律**：严禁引入外部 mp3 音频，严禁引入重型外部 CSS/JS 库，保持纯原生现代 Web 技术栈。

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.1.md` | 新建 | v1.1 架构设计说明书：<br>1. **BGM 声音合成引擎设计**（`BgmSynthesizer` 架构、调频音色配置、循环乐段、低通滤波与死亡降调滑音算法）；<br>2. **Canvas 炫酷流光与粒子管线设计**（`ParticleSystem` 与对象池、双缓冲光晕发光通道、蛇头眼睛与蛇身渐变、屏幕微震 `ScreenShake`）；<br>3. **CSS 赛博霓虹机甲与毛玻璃 UI 设计**（主题色变量演进、发光阴影层级、按钮动效与响应式布局）；<br>4. **Schema 1.1 存储与向前兼容适配器设计**；<br>5. **核心类与接口契约更新**；<br>6. **S3 开发落地拆分建议与对齐纪要**。 |
| `/Users/zwl/Desktop/test2/docs/design/registry/adr/0003-web-audio-bgm-synthesizer-and-lookahead.md` | 新建 | ADR-0003: Web Audio 程序化 BGM 编排与 Lookahead 调度 |
| `/Users/zwl/Desktop/test2/docs/design/registry/adr/0004-canvas-particles-and-neon-visual-pipeline.md` | 新建 | ADR-0004: Canvas 粒子对象池与赛博霓虹流光管线 |
| `/Users/zwl/Desktop/test2/docs/design/handoff/snake-web-v1.1-design-handoff-2026-11-27.md` | 新建 | 架构与开发的设计对齐纪要 |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 架构说明书落盘至 `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.1.md` 且完备
- [ ] 严格贯彻纯前端单机版、零外部后端/网络依赖的既定规约
- [ ] 详细定义 `BgmSynthesizer` 与 `ParticleSystem` 的方法签名、入参出参与性能优化设计
- [ ] 确保与 v1.0 已有代码架构平滑集成与向下兼容

**MUST NOT**：
- [ ] 不得将文件写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 14:00 (Asia/Shanghai) | `snake-web-architecture-v1.1.md` 及 ADR 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

架构设计完成后，请通过以下命令回传 PM，以便立即启动 **G2 设计门禁评审**：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[S2完成] 贪吃蛇网站 v1.1 技术架构与渲染引擎设计已交付" --body "产出路径：/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.1.md，请安排 G2 设计门禁评审。"
```
