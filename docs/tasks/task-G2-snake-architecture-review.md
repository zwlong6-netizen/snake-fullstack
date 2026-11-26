# 任务书 · G2 贪吃蛇网站设计门禁评审

**Task ID**：`TASK-20261127-003`
**派发时间**：2026-11-27 00:04
**派发人**：项目经理（刘备）
**接单人（Bot）**：质量门禁评审员（司马懿）
**任务阶段**：G2（设计门禁评审）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 版本 | 说明 |
|------|-------------|------|------|
| 架构设计文档 | `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.0.md` | v1.0 | 方案架构师（周瑜）交付 |
| ADR 架构决策记录 | `/Users/zwl/Desktop/test2/docs/design/registry/adr/` | 0001, 0002 | 技术栈分层渲染与高分批次持久化决策 |
| 设计对齐纪要 | `/Users/zwl/Desktop/test2/docs/design/handoff/snake-web-design-handoff-2026-11-27.md` | v1.0 | 架构与开发对齐纪要 |
| 源头 PRD | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md` | v1.0 | G1 已通过的 PRD |
| 准入准出标准 | `/Users/zwl/.orca/shared-harness/rules/01-stage-entry-exit.md` §S2 准出 | Baseline | G2 裁决基准（14项检查项） |
| 门禁判定策略 | `/Users/zwl/.orca/shared-harness/rules/04-gate-policy.md` §G2 | Baseline | Pass / Conditional Pass / Reject |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | - | 当前阶段 `G2` |

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/reviews/gate/G2-snake-architecture-2026-11-27.md` | 新建 | G2 门禁评审报告，包含：交付物物理存在性校验、准出标准逐项核查（01-stage-entry-exit.md §S2 对齐）、DDD+OOP 设计规范与分层合规性核查、关键机制与约束核验（纯前端单机、零后端依赖、Canvas/DOM 分层、内存缓存与批次持久化）、发现的问题清单（如有）、明确裁决结论（Pass / Conditional Pass / Reject）、同步评论体 |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 报告落盘至 `/Users/zwl/Desktop/test2/docs/reviews/gate/G2-snake-architecture-2026-11-27.md` 且可读
- [ ] 裁决结论严格为三选一：`Pass`、`Conditional Pass` 或 `Reject`
- [ ] 逐项核查 `01-stage-entry-exit.md §S2 准出` 的各项检查项（包含 DDD+OOP 四层架构与面向对象封装原则）
- [ ] 严格确认架构设计是否完全遵守业务方已确认的“纯前端单机版、零后端依赖、支持静态/本地直开”约束

**MUST NOT**：
- [ ] 不得将报告写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 12:00 (Asia/Shanghai) | `G2-snake-architecture-2026-11-27.md` 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

评审完成后，请通过以下命令回传 PM，以便立即驱动后续流转（通过则派发 S3 功能开发给关羽，驳回则回退 S2 整改）：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[G2结论] 贪吃蛇网站设计门禁评审已完成" --body "评审报告：/Users/zwl/Desktop/test2/docs/reviews/gate/G2-snake-architecture-2026-11-27.md，裁决结论：<Pass | Conditional Pass | Reject>。"
```
