# 任务书 · G1 贪吃蛇网站 v1.1 需求门禁评审

**Task ID**：`TASK-20261127-010`
**派发时间**：2026-11-27 08:44
**派发人**：项目经理（刘备）
**接单人（Bot）**：质量门禁评审员（司马懿）
**任务阶段**：G1（v1.1 需求门禁评审）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 版本 | 说明 |
|------|-------------|------|------|
| v1.1 PRD 规格说明书 | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.1.md` | v1.1 | 诸葛亮交付：新增 FR-012 BGM 系统与 FR-013 炫酷视效重构 |
| 基线 PRD | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md` | v1.0 | 原有已通过门禁的基础功能基线 |
| 准入准出标准 | `/Users/zwl/.orca/shared-harness/rules/01-stage-entry-exit.md` §S1 准出 | Baseline | G1 裁决基准 |
| 门禁判定策略 | `/Users/zwl/.orca/shared-harness/rules/04-gate-policy.md` §G1 | Baseline | Pass / Conditional Pass / Reject |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | - | 当前阶段 `G1 (v1.1)` |

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/reviews/gate/G1-snake-prd-v1.1-2026-11-27.md` | 新建 | G1 需求门禁评审报告（v1.1）：<br>1. 交付物物理存在性与 Front Matter 校验；<br>2. 准出标准逐项核查（FR 验收标准 AC、DDD 上下文与聚合演进、NFR 量化）；<br>3. **单机纯粹性硬约束核验**（BGM 必须是原生 Web Audio API 程序化合成，严禁引入外部 mp3 资源导致离线/跨域失效）；<br>4. 明确裁决结论（Pass / Conditional Pass / Reject）及同步评论体。 |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 报告落盘至 `/Users/zwl/Desktop/test2/docs/reviews/gate/G1-snake-prd-v1.1-2026-11-27.md` 且结构规范
- [ ] 裁决结论严格为三选一：`Pass`、`Conditional Pass` 或 `Reject`
- [ ] 重点核查 v1.1 的增量需求是否与 v1.0 兼容，且完全满足纯单机、零网络依赖、双击即玩的架构约束

**MUST NOT**：
- [ ] 不得将报告写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 12:00 (Asia/Shanghai) | `G1-snake-prd-v1.1-2026-11-27.md` 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

评审完成后，请通过以下命令回传 PM，以便 PM 立即组织安排 S2 架构与视觉方案设计：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[G1结论] 贪吃蛇网站 v1.1 需求门禁评审已完成" --body "评审报告：/Users/zwl/Desktop/test2/docs/reviews/gate/G1-snake-prd-v1.1-2026-11-27.md，裁决结论：<Pass | Conditional Pass | Reject>。"
```
