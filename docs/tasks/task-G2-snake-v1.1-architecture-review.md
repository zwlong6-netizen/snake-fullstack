# 任务书 · G2 贪吃蛇网站 v1.1 设计门禁评审

**Task ID**：`TASK-20261127-012`
**派发时间**：2026-11-27 08:50
**派发人**：项目经理（刘备）
**接单人（Bot）**：质量门禁评审员（司马懿）
**任务阶段**：G2（v1.1 设计门禁评审）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 版本 | 说明 |
|------|-------------|------|------|
| v1.1 架构设计说明书 | `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.1.md` | v1.1 | 周瑜交付：Lookahead BGM 调度器、粒子对象池、赛博流光管线 |
| ADR-0003 | `/Users/zwl/Desktop/test2/docs/design/registry/adr/0003-web-audio-bgm-synthesizer-and-lookahead.md` | v1.0 | Web Audio 程序化 BGM 编排与 Lookahead 调度 |
| ADR-0004 | `/Users/zwl/Desktop/test2/docs/design/registry/adr/0004-canvas-particles-and-neon-visual-pipeline.md` | v1.0 | Canvas 粒子对象池与赛博霓虹流光管线 |
| 设计对齐纪要 | `/Users/zwl/Desktop/test2/docs/design/handoff/snake-web-v1.1-design-handoff-2026-11-27.md` | v1.1 | 架构师周瑜与开发关羽完成 9 项对齐签字 |
| 源头 PRD | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.1.md` | v1.1 | G1 已通过的 PRD v1.1 |
| 准入准出标准 | `/Users/zwl/.orca/shared-harness/rules/01-stage-entry-exit.md` §S2 准出 | Baseline | G2 裁决基准 |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | - | 当前阶段 `G2 (v1.1)` |

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/reviews/gate/G2-snake-architecture-v1.1-2026-11-27.md` | 新建 | G2 设计门禁评审报告（v1.1）：<br>1. 交付物物理存在性与 Front Matter 校验；<br>2. 准出检查项逐项核查（01-stage-entry-exit.md §S2 对齐）；<br>3. **架构合理性与性能保护核查**：Lookahead Audio 调度是否平稳抗抖动、粒子对象池是否杜绝 GC 内存微卡顿、屏幕轻震是否约束在安全阈值（±3px/150ms）、CSS 样式与 DOM 是否兼容；<br>4. 明确裁决结论（Pass / Conditional Pass / Reject）及同步评论体。 |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 报告落盘至 `/Users/zwl/Desktop/test2/docs/reviews/gate/G2-snake-architecture-v1.1-2026-11-27.md` 且结构严谨
- [ ] 裁决结论严格为三选一：`Pass`、`Conditional Pass` 或 `Reject`
- [ ] 严格确认架构设计是否完全遵守纯前端单机版、零外部后端/网络依赖的铁律

**MUST NOT**：
- [ ] 不得将报告写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 12:00 (Asia/Shanghai) | `G2-snake-architecture-v1.1-2026-11-27.md` 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

评审完成后，请通过以下命令回传 PM，以便立即派发 S3 功能开发给关羽：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[G2结论] 贪吃蛇网站 v1.1 设计门禁评审已完成" --body "评审报告：/Users/zwl/Desktop/test2/docs/reviews/gate/G2-snake-architecture-v1.1-2026-11-27.md，裁决结论：<Pass | Conditional Pass | Reject>。"
```
