# 任务书 · G4 贪吃蛇网站发布准入门禁终审

**Task ID**：`TASK-20261127-008`
**派发时间**：2026-11-27 00:21
**派发人**：项目经理（刘备）
**接单人（Bot）**：质量门禁评审员（司马懿）
**任务阶段**：G4（发布准入门禁终审）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 版本 / 状态 | 说明 |
|------|-------------|------------|------|
| S6 测试总结报告 | `/Users/zwl/Desktop/test2/docs/testing/snake-web-test-summary-2026-11-27.md` | Pass | 赵云交付：112 项用例 100% 通过，Blocker=0, Major=0 |
| S5 代码审查报告 | `/Users/zwl/Desktop/test2/docs/reviews/code/S5-snake-code-review-2026-11-27.md` | Pass | 陆逊交付：0 Blocker, 0 Major |
| G3 门禁裁决报告 | `/Users/zwl/Desktop/test2/docs/reviews/gate/G3-snake-code-2026-11-27.md` | Pass | 司马懿出具：轻量 G3 Checklist 100% 通过 |
| S4 单元测试报告 | `/Users/zwl/Desktop/test2/docs/testing/snake-unit-test-report-2026-11-27.md` | Pass | 关羽交付：88 项用例 100% 通过 |
| G2 门禁裁决报告 | `/Users/zwl/Desktop/test2/docs/reviews/gate/G2-snake-architecture-2026-11-27.md` | Pass | 司马懿出具：设计门禁 100% 通过 |
| 架构设计说明书 | `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.0.md` | v1.0 | 周瑜交付：架构单一真源 |
| G1 门禁裁决报告 | `/Users/zwl/Desktop/test2/docs/reviews/gate/G1-snake-prd-2026-11-26.md` | Pass | 司马懿出具：需求门禁 100% 通过 |
| PRD 规格说明书 | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md` | v1.0 | 诸葛亮交付：需求单一真源 |
| 前端工程交付资产 | `/Users/zwl/Desktop/test2/index.html`<br>`/Users/zwl/Desktop/test2/js/`<br>`/Users/zwl/Desktop/test2/css/` | v1.0 | 可直接双击或静态托管的前端全套资产 |
| 准入准出标准 | `/Users/zwl/.orca/shared-harness/rules/01-stage-entry-exit.md` §G4<br>`/Users/zwl/.orca/shared-harness/rules/04-gate-policy.md` §G4 | Baseline | G4 终审准入准出与双签发布规约 |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | - | 当前阶段 `G4` |

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/reviews/gate/G4-snake-release-2026-11-27.md` | 新建 | G4 发布准入门禁终审报告：<br>1. 全流程生命周期交付物（S1~S6、G1~G3）物理存在性与 Front Matter 完整性回溯核验；<br>2. 业务功能验收逐项对齐确认（FR-001 ~ FR-011 核心特性、NFR-001 ~ NFR-007）；<br>3. 纯前端单机版边界约束终审（零外部后端依赖、无网络外连、零 CDN 强依赖、支持本地 `file:///` 双击直开与静态托管）；<br>4. 缺陷归零确认（Blocker = 0, Major = 0）；<br>5. 最终裁决结论（Pass / Conditional Pass / Reject）；<br>6. 门禁签字体（司马懿出具，待 PM 双签批准上线交付）。 |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 报告落盘至 `/Users/zwl/Desktop/test2/docs/reviews/gate/G4-snake-release-2026-11-27.md` 且结构规范
- [ ] 严格对齐 `01-stage-entry-exit.md §G4` 检查项与 `02-deliverables.md` 交付物核验清单
- [ ] 确认全生命周期前置门禁（G1、G2、G3）均已闭环为 Pass
- [ ] 裁决结论严格为三选一（Pass / Conditional Pass / Reject）

**MUST NOT**：
- [ ] 不得将报告写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 18:00 (Asia/Shanghai) | `G4-snake-release-2026-11-27.md` 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

评审完成后，请通过以下命令回传 PM，以便 PM 执行双签批准并正式向 User 交付可运行的贪吃蛇网站：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[G4终审完成] 贪吃蛇网站发布准入门禁裁决已出具" --body "终审报告：/Users/zwl/Desktop/test2/docs/reviews/gate/G4-snake-release-2026-11-27.md，裁决结论：<Pass | Conditional Pass | Reject>，请 PM 进行最终批准与交付上线。"
```
