# Harness 工程规则集

本目录存放约束 Harness 工程全生命周期的规则文件。所有角色（人与 Agent）在参与本工程协作时，**必须**遵循本目录定义的流程、交付物规范与门禁标准。

> ⚠️ **主 Agent 长会话必读**：接到任何新任务、跨阶段、或感觉"上下文有点远了"时，**先读** [`../INDEX.md`](../INDEX.md)（200 行以内，按触发场景 / 阶段 / 角色三视角给出 rule + skill 加载路径）+ 对应 [`../stage-checklists/<阶段>-entry.md`](../stage-checklists/)，再按需加载具体 rule 正文。

---

## 术语锁定（RFC 2119 语义）

本目录所有规则文件使用以下关键词时遵循 RFC 2119 语义，**不得**随意替换或用中文近义词混用：

| 关键词 | 语义 | 违反后果 |
|--------|------|---------|
| **MUST** / **必须** | 硬约束，任一违反即门禁 Reject；不接受 Conditional Pass | 被评审项直接判定不满足 |
| **MUST NOT** / **不得** | 硬禁止，任一违反即视为越位 / 流程违规 | 动作立即中止，上报 `pm` |
| **SHOULD** / **应当** | 强烈建议，违反计入 Conditional Pass 的整改条件（不阻塞通过） | 进入整改项清单，限期闭合 |
| **SHOULD NOT** / **不应** | 强烈不建议，违反需在交付物中给出理由并记录风险 | 进入整改项清单 |
| **MAY** / **可以** | 可选项，由角色自行判断；违反不触发任何处置 | — |

- 规则文件新增条目时**只能**使用上述关键词；禁止使用"需要""建议""尽量""原则上""理论上"等含糊表述。
- `gate-reviewer` 在评审时按关键词判定：MUST 未满足 → Reject；SHOULD 未满足 → Conditional Pass 整改项；MAY → 不评估。
- 已有文件中若发现含糊表述（非上述关键词），由 `pm` 在下一次规则维护时统一收敛。

---

## 规则文件索引

| 文件 | 约束域 | 适用对象 |
|------|--------|---------|
| [`00-workflow.md`](./00-workflow.md) | 主流程总览 · 11 阶段顺序强约束（含 4 道门禁）+ §3A PM 自动连棒 Auto-Relay 单一真源 | 全体角色 |
| [`01-stage-entry-exit.md`](./01-stage-entry-exit.md) | 各阶段准入/准出（Entry/Exit）标准 | `gate-reviewer` 必读；其他角色按阶段参照 |
| [`02-deliverables.md`](./02-deliverables.md) | 各阶段交付物规范（路径、命名、模板）+ 跨文档字面量单一真源 | 产出阶段交付物的角色 |
| [`03-role-mapping.md`](./03-role-mapping.md) | 阶段 ↔ 角色映射，禁止越位 | 全体角色（含主 Agent 委派时） |
| [`04-gate-policy.md`](./04-gate-policy.md) | 门禁判定策略（Pass / Conditional Pass / Reject / GateSkipped）+ §6 G3 档位单一真源 + §12 门禁决议重开 | `gate-reviewer`、`pm` |

| [`06-subagent-mandate.md`](./06-subagent-mandate.md) ⭐ | **Subagent 强制使用规则**：S5/G1~G4 门禁/跨模块等场景必须 spawn subagent，禁止主 agent 直执；含判定标准与违规处理 | 全体角色（含主 Agent） |

### 配套 Checklist 与索引

| 文件 | 用途 |
|------|------|
| [`../INDEX.md`](../INDEX.md) | 主 Agent 长会话入口：触发场景 / 阶段 / 角色三视角导航 |
| [`../stage-checklists/`](../stage-checklists/) | 各阶段准入 / 准出 Checklist（S1~S6 + G1~G4） |
| [`../skills/`](../skills/) | 各角色的操作级 SOP（rule 定"做什么"，skill 定"怎么做"） |

> **rule → skill 引用约定**：rule 文件引用 skill 时**只引用 skill 文件路径 + 小节标题名**（如 `skills/pm/progress-maintenance.md §append-only 规则`），**不**引用 skill 内部的 § 编号（skill 章节号可能重排）。skill 内部跨文件引用 rule 时可放心引用 `§<数字>`（rule 章节号已稳定）。

---

## 核心流程

```
S1 需求 → G1 → S2 设计 → G2 → S3 开发 → S4 UT → S5 CR → G3 → S6 QA → G4 → 交付
          强制          强制                              分级        强制
```

- **G1 / G2 / G4** = **强制门禁**，无豁免档位。
- **G3** = **分级门禁**（高风险完整 / 中风险轻量 / 低风险免审），档位单一真源见 `04-gate-policy.md §6.1`。
- **G4** = **发布准入门禁**（S6 结束后强制执行），G4 通过后方可对外发布/交付。

---

## 三条铁律

1. **流程不可跳步**：11 个阶段的顺序不可颠倒；下游阶段的启动必须以上游阶段的 `Done`（或门禁 `Pass` / `Conditional Pass` / `GateSkipped`）为前置条件。
2. **门禁不可绕过**：G1 / G2 / G4 任何情况下都必须执行；G3 可按风险档位分级处理，但**免审必须留痕**（复核人 + 依据）。
3. **交付物不可缺失**：阶段准出标准要求的交付物必须以文件形式存在于约定路径，口头承诺、"基本完成"等不作为通过依据。

---

## ⭐ PM 自动连棒（Auto-Relay · 永久授权）

> **单一真源**：完整规则（授权来源、核心原则、硬停闸 4 类事项、3 处留痕要求）见 [`00-workflow.md §3A`](./00-workflow.md)。
> 本节仅提示"主 Agent 到对应阶段直接切换人设接棒，不再等待 User 触发"；早期 14:26 临时授权（方案甲串行）已作废，被 §3A 永久授权取代。

---

## 优先级

当本目录规则与其他规则（如用户自定义 rule、agent 个人设定）冲突时，优先级为：

```
security_rules > harness-conf/rules/* > agent 个人设定 > 用户临时偏好
```

违反 `harness-conf/rules/*` 的操作，任何角色都应立即停止并提示需人类决策。
