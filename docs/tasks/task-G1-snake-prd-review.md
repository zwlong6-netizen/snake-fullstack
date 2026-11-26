# 任务书 · G1 贪吃蛇网站需求门禁评审

**Task ID**：`TASK-20261126-002`
**派发时间**：2026-11-26 23:58
**派发人**：项目经理（刘备）
**接单人（Bot）**：质量门禁评审员（司马懿）
**任务阶段**：G1（需求门禁评审）
**目标项目**：`test2`（贪吃蛇网站）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 版本 | 说明 |
|------|-------------|------|------|
| PRD 待审稿 | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md` | v1.0 | 需求分析师（诸葛亮）交付 |
| 准入准出标准 | `/Users/zwl/.orca/shared-harness/rules/01-stage-entry-exit.md` §S1 准出 | Baseline | G1 裁决基准 |
| 门禁判定策略 | `/Users/zwl/.orca/shared-harness/rules/04-gate-policy.md` §G1 | Baseline | Pass / Conditional Pass / Reject |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | - | 当前阶段 `G1` |

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/reviews/gate/G1-snake-prd-2026-11-26.md` | 新建 | G1 门禁评审报告，包含：评审元数据、准入准出逐项核查结论（MUST / SHOULD 项）、轻量 DDD 建模核查（上下文映射与聚合识别）、发现的问题清单（如有）、明确裁决结论（Pass / Conditional Pass / Reject）、整改要求（如有） |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 报告落盘至 `/Users/zwl/Desktop/test2/docs/reviews/gate/G1-snake-prd-2026-11-26.md` 且可读
- [ ] 裁决结论严格为三选一：`Pass`、`Conditional Pass` 或 `Reject`
- [ ] 逐项核查 `01-stage-entry-exit.md §S1 准出` 的 10 项检查项（含轻量 DDD 限界上下文与聚合识别）
- [ ] 确认是否严格遵守业务方确认的“纯前端单机版、零后端依赖”范围约束

**MUST NOT**：
- [ ] 不得将报告写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 12:00 (Asia/Shanghai) | `G1-snake-prd-2026-11-26.md` 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

评审完成后，请通过以下命令回传 PM，以便立即驱动后续阶段（通过则派发 S2 架构设计，驳回则回退 S1 整改）：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[G1结论] 贪吃蛇网站需求门禁评审已完成" --body "评审报告：/Users/zwl/Desktop/test2/docs/reviews/gate/G1-snake-prd-2026-11-26.md，裁决结论：<Pass | Conditional Pass | Reject>。"
```
