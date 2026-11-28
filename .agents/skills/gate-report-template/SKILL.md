---
name: gate-report-template
description: "Standardized quality gate review report output template for G1-G4."
title: gate-reviewer · 门禁评审报告输出模板
skill-id: gate-reviewer.gate-report-template
owner: gate-reviewer
scope: project-local
status: Baseline
version: v1.0.0
date: 2026-05-11
applies-to: [G1, G2, G3, G4]
depends-on:
  - harness-conf/skills/gate-reviewer/gate-criteria.md
---

# gate-reviewer · 门禁评审报告输出模板 v1.0.0

> 本 skill 固化门禁评审报告的输出格式（front-matter + 报告骨架 + 同步评论体），供 gate-reviewer 统一使用。
> 与 code-reviewer 的 `review-output-guide.md` 对齐，确保两份报告的同步机制一致。

---

## §1 报告 front-matter（MUST）

```yaml
---
sync: required
entry_type: stories     # G1/G2/G4 多挂主 Story；G3 按 Task 粒度时挂 tasks
entry_id: <需求对象ID>
gate: G1 | G2 | G3 | G4
---
```

> 缺任一字段 → 报告视为不完整，pm 不得执行回写。

---

## §2 报告骨架

```markdown
# 门禁评审报告 · <阶段名>
- 评审时间：YYYY-MM-DD
- 交付物清单：...
- 关联需求：Story/Task <id>（必填）

## §0 交付物存在性校验（MUST · 门禁首步）

> 在进入逐项质量检查之前，gate-reviewer 必须先确认本阶段所有要求的交付物文件**物理存在**。
> 任一文件缺失 → 直接 Reject（证据不足），不进入 §1 逐项检查。
> 校验规则来源：`04-gate-policy.md §6.6` + `rules/08-deliverable-verification.md §1`。

### POC 精简模式声明（若适用 · MUST）

> 若本次评审按 POC 精简模式执行，gate-reviewer MUST 在 §0 中显式声明降级项：

```markdown
**本次评审按 POC 精简模式执行，以下项已降级为 SHOULD：**
- [列出具体降级项，含安全相关：SQL 注入防护 / 硬编码凭据 / 鉴权机制 / 越权访问防护 / 异常信息泄露]
- 未声明即按生产级 MUST 判定 → 评审结论无效。
```

### 校验清单

| # | 交付物 | 规范路径（引用 02-deliverables.md） | 存在？ | 文件路径 |
|---|--------|-----------------------------------|:------:|---------|
| 1 | ... | `docs/xxx/...` | ✅/❌ | 实际路径或"不存在" |

**校验规则**：
- 路径中的 `<feature>` 和 `<date>` 可模糊匹配（glob），但必须能找到至少一个文件
- 文件存在但内容为空（0 字节）等同于不存在
- Front Matter 缺失或 stage 字段与当前门禁不匹配 → 视为"文件不合规"，等同于不存在
- G4 门禁必须额外按 `02-deliverables.md` 逐阶段（S1~S6）校验全部交付物

## 逐项检查
| 检查项 | 期望 | 实际 | 结论 | 证据（文件:行号） |
|--------|------|------|------|---------------|
| ...    | ...  | ...  | ✅ / ⚠️ / ❌ | ... |

## 综合质量评分
得分：x / 100（计算方式说明）

## 风险评估
- 风险 1：...（影响级别、应对建议）

## 最终决定
**Pass / Conditional Pass / Reject**（G3 低档可用 **GateSkipped**）

## 下一步行动
- 如 Conditional Pass：整改项、限期、负责人
- 如 Reject：必须解决的关键问题清单
```

---

## §3 同步评论体（MUST）

报告末尾必须生成此段落，由 pm 回写：

```
【<Gx> 门禁结论 · <阶段名>】
- 结论：Pass / Conditional Pass / Reject / GateSkipped
- 检查项通过率：<通过>/<总数>
- 关键未通过项：
  1. <检查项>：<证据文件:行号>
  2. ...
- 复核的档位建议（G3 专属）：<独立复核后的档位>
- 本地报告路径：docs/reviews/gate/Gx-*.md
- 签字：gate-reviewer（司马懿）<YYYY-MM-DD HH:mm>
- 双签（仅 G4）：pm（刘备）<YYYY-MM-DD HH:mm>
```

> **G4 双签约束**：G4 报告的"双签"栏必须留占位给 pm，未双签的 G4 结论无效。

---

## §4 与 rules 的衔接

| 规则 | 条款 | 衔接点 |
|------|------|--------|
| `rules/01-stage-entry-exit.md` | G1~G4 产出物 | 本 skill §2 报告骨架对齐准出标准 |
