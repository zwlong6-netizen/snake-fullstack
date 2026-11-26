# 任务书 · G3 贪吃蛇网站代码准入门禁评审

**Task ID**：`TASK-20261127-006`
**派发时间**：2026-11-27 00:15
**派发人**：项目经理（刘备）
**接单人（Bot）**：质量门禁评审员（司马懿）
**任务阶段**：G3（代码准入门禁评审）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 说明 |
|------|-------------|------|
| S5 代码审查报告 | `/Users/zwl/Desktop/test2/docs/reviews/code/S5-snake-code-review-2026-11-27.md` | 陆逊交付：结论 Pass (0 Blocker, 0 Major)，建议档位 Low |
| S4 单元测试报告 | `/Users/zwl/Desktop/test2/docs/testing/snake-unit-test-report-2026-11-27.md` | 关羽交付：88 项用例 100% 通过 |
| 源码全集 | `/Users/zwl/Desktop/test2/index.html`<br>`/Users/zwl/Desktop/test2/js/`<br>`/Users/zwl/Desktop/test2/css/` | 前端工程源码 |
| 架构设计说明书 | `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.0.md` | 架构规范单一真源 |
| 门禁规则基线 | `/Users/zwl/.orca/shared-harness/rules/04-gate-policy.md` §6 | G3 档位判定、仲裁算法与门禁准出标准 |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | 当前阶段 `G3` |

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/reviews/gate/G3-snake-code-2026-11-27.md` | 新建 | G3 代码准入门禁裁决报告：<br>1. 交付物物理存在性核验；<br>2. 风险档位独立仲裁（核查代码行数、模块跨度、敏感路径定义）；<br>3. 准出检查项逐项核查（S5 结论闭合、UT 通过率、安全合规性）；<br>4. 最终裁决结论（Pass / Conditional Pass / Reject / GateSkipped）；<br>5. 下一步行动建议（进入 S6 系统与集成测试）。 |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 报告落盘至 `/Users/zwl/Desktop/test2/docs/reviews/gate/G3-snake-code-2026-11-27.md` 且结构完整
- [ ] 依据 `04-gate-policy.md §6.1~§6.2` 严格执行档位复核（代码 ~1850 行，但无资金/鉴权等敏感路径且为纯单机前端静态应用）
- [ ] 结论明确为三选一（Pass / Conditional Pass / Reject）或合规免审（GateSkipped 并附依据）

**MUST NOT**：
- [ ] 不得将报告写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 18:00 (Asia/Shanghai) | `G3-snake-code-2026-11-27.md` 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

评审完成后，请通过以下命令回传 PM，以便立即驱动 S6 系统测试（赵云）：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[G3结论] 贪吃蛇网站代码准入门禁已完成" --body "门禁报告：/Users/zwl/Desktop/test2/docs/reviews/gate/G3-snake-code-2026-11-27.md，裁决结论：<Pass | Conditional Pass | GateSkipped | Reject>。"
```
