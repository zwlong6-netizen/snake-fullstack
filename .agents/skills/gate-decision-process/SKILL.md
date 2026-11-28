---
name: gate-decision-process
description: "Four-tier quality gate decision process (Pass / Conditional Pass / Reject / GateSkipped) and retry/reopen rules."
title: 门禁评审 · 四档判定决策流程
skill-id: gate-reviewer.gate-decision-process
owner: gate-reviewer
scope: project-local
status: Active
version: v1.0.0
date: 2026-05-11
applies-to: [G1, G2, G3, G4]
related:
  - rules/04-gate-policy.md（档位定义：Pass / Conditional Pass / Reject / GateSkipped）
  - skills/gate-reviewer/gate-criteria.md（各阶段准出标准数值）
  - skills/gate-reviewer/gate-report-template.md（结论输出模板）
trigger: 门禁判定 / Conditional Pass / Reject / retry / 整改限期 / 跨阶段回溯 / User 决议反转
---

# 门禁评审 · 四档判定决策流程 v1.0.0

> `rules/04-gate-policy.md` 定义"四档是什么"，`gate-criteria.md` 定义"每个阶段过线数值"。
> 本 skill 定义的是**判定路径的可执行步骤**：拿到一份准出材料后，gate-reviewer 按什么顺序做什么动作，retry 次数上限是多少，Conditional Pass 给多少天整改期，User 裁决打断时怎么复位之前的结论。
>
> 生效时点：每次 Gx 评审启动前，gate-reviewer MUST 先读本 skill；对照 `rules/04-gate-policy.md` 执行决策。

---

## §0 POC 精简模式安全降级声明（2026-05-13 新增）

> 与 `rules/04-gate-policy.md §1` "POC 下安全检查降级为 SHOULD"对齐。

**POC 精简模式下，安全相关检查项降级为 SHOULD**：
- SQL 注入防护 / 硬编码凭据 / 鉴权机制 / 越权访问防护 / 异常信息泄露
- 不满足时**不触发 Reject**，仅记录风险并在"下一步行动"中标注"正式迭代前补齐"
- `gate-reviewer` 仍须逐条检查安全项，以 ⚠️ 标注未满足项，不得跳过检查

**决策树影响**：POC 模式下，§1 决策树中安全类 MUST 项按 SHOULD 判定——安全项不满足不会产生 🔴 Blocker，而是产生 🟡 Major（计入 Conditional Pass 的 Major 计数）。

---

## §1 四档判定决策树

```
收到准出材料
     │
     ▼
(a) 准出材料齐全性检查
     │
     ├── 材料缺失（比如 ADR 应有但未提交）
     │         │
     │         ▼
     │   判：Reject（证据不足）→ 退回上游补齐，不进入实质评审
     │
     ├── 材料齐全
     │         │
     │         ▼
(b) 逐条跑 gate-criteria.md 对应阶段的硬性指标
     │
     ├── 全部通过
     │         │
     │         ▼
     │   判：Pass
     │
     ├── 有失败项，但全部为 🟡 Major / 非阻塞
     │         │
     │         ▼
     │   判：Conditional Pass（见 §2 整改管理）
     │
     └── 有 🔴 Blocker 失败项
               │
               ▼
        判：Reject（见 §3 retry 机制）
```

**极少见的第 5 档：GateSkipped**
- 仅在"该阶段本次交付范围内不适用"时使用（例如 S4 单元测试门禁，但本次交付是"纯文档变更"）
- **MUST** 由 pm 书面声明 GateSkipped 的业务理由
- gate-reviewer 仅盖章复核，不自发判定 GateSkipped

---

## §2 Conditional Pass 整改管理 SOP

### 2.1 判 Conditional Pass 的前置条件

**同时满足**：
- 无 🔴 Blocker
- 🟡 Major 数量 ≤ 3（> 3 条 Major 默认合并判 Reject）
- 所有 Major 的**整改方案可描述、可执行、可验收**（无"待调研"类未决项）

### 2.2 整改限期（MUST）

| 阶段 | 默认整改限期 | 可延长上限 | 备注 |
|------|:----:|:----:|------|
| G1（需求）| 2 工作日 | 5 工作日 | 限期内未关闭 → 自动升级为 Reject |
| G2（设计）| 3 工作日 | 7 工作日 | ADR 整改通常涉及跨 skill 联动 |
| G3（代码）| 1 工作日 | 3 工作日 | 代码类 Major 修复快，限期必须紧 |
| G4（发布）| **不允许** Conditional Pass | — | G4 必须 Pass 或 Reject，不允许带尾巴上线 |

**延长整改期**需同时满足：
1. Major 项**客观上**需要跨团队协调（如依赖外部组件升级）
2. pm 书面确认延期不影响下一阶段启动时点
3. 延长次数 ≤ 1 次（第二次整改超期 → 强制升级为 Reject）

### 2.3 整改验收路径

```
Conditional Pass 发出
     │
     ▼
① pm 建任务（关联 Gx 评审报告 ID）
     │
     ▼
② 整改责任人提交修复 PR / 更新文档
     │
     ▼
③ 提交"整改闭环说明"：逐条对照 Gx 报告的 Major 条目 + 修复证据（commit hash / 文件路径 / 测试结果）
     │
     ▼
④ gate-reviewer 重新评审（仅评审整改项，不回跑 Pass 项）
     │
     ├── 全部闭合 → 升级为 Pass
     └── 仍有未闭合 → 见 §3 retry 机制
```

### 2.4 整改闭环说明模板

```markdown
## Gx 整改闭环说明

**源评审报告**：`docs/reviews/gate-{Gx}-{yyyy-MM-dd}.md`
**整改版本**：v0.{N+1}
**整改责任人**：{role}
**限期**：{起始日期} ~ {截止日期}

### Major 条目闭环对照

| # | 原 Major 描述 | 修复动作 | 证据 | 状态 |
|---|------|------|------|:--:|
| M1 | ... | ... | commit {hash} / 文件 `path:line` | ✅ 闭合 |
| M2 | ... | ... | ... | ✅ 闭合 |
```

---

## §3 Reject + retry 机制

### 3.1 retry 次数上限

| 阶段 | retry 上限 | 超限处理 |
|------|:----:|------|
| G1 | 3 次 | 需求范围争议，升级 User 仲裁 |
| G2 | 3 次 | 设计分歧，pm 召集跨角色共识会议 |
| G3 | 2 次 | 代码质量门槛低于预期，触发架构 review |
| G4 | 1 次 | 发布门禁失败 2 次即推迟本次发布窗口 |

### 3.2 retry 记录约束（MUST）

- 每次 Reject 产出独立的 `docs/reviews/gate-{Gx}-{yyyy-MM-dd}-retry{N}.md`
- 报告顶部 MUST 标注"**这是第 N 次 retry**"
- MUST 列出"上次 Reject 的 Blocker 项 → 本次是否仍存在"的对照表
- **禁止**覆盖或删除前几次的报告，形成完整 retry 链

### 3.3 retry 超限后的升级路径

| 超限阶段 | 升级方式 |
|------|------|
| G1 | pm 召集 requirement-analyst + User 做需求范围裁定；User 可声明"接受部分范围缩减" |
| G2 | pm 召集 solution-architect + developer 做设计方案评估；可能退回 S1 补需求 |
| G3 | 触发架构 review（code-reviewer + solution-architect 联合），可能重启 S3 |
| G4 | 推迟本发布窗口，改走下一窗口 |

---

## §4 跨阶段回溯

### 4.1 回溯场景清单

gate-reviewer 在评审过程中发现**上游错误**时，MUST 主动回溯：

| 发现时点 | 上游问题类型 | 处理 |
|------|------|------|
| G2 | 设计无法落地，根因是 PRD 需求模糊 | **回退到 S1**（而非在 S2 强行硬凑）|
| G3 | 代码实现无法复用现有模块，根因是 ADR 边界不清 | **回退到 S2**，修订 ADR |
| G3 | Blocker 是架构反模式 | **回退到 S2**，修订 ADR |
| G4 | 生产环境缺少配置项，但 PRD/ADR 都未声明 | **回退到 S1**，补需求 |

### 4.2 回溯操作

```
① gate-reviewer 产出 Reject 报告，明确标注"建议回退到 S{X}"
② pm 决策是否接受回退建议
     ├── 接受 → 当前阶段结论作废（打 Superseded 标），回到 S{X} 重启
     └── 不接受 → pm 书面说明"在本阶段硬凑"的风险承担，继续 retry
③ 回退后的重新准出 MUST 引用原 Reject 报告为证据
```

### 4.3 回溯成本评估

gate-reviewer 在建议回溯时 MUST 附带成本评估：

| 回退跨度 | 预期成本 | 是否值得 |
|------|------|------|
| 回退 1 阶段（G3 → S2）| 追加 2~5 工作日 | 通常值得 |
| 回退 2 阶段（G3 → S1）| 追加 5~10 工作日 | 视范围变更大小 |
| 回退 3+ 阶段 | 追加 10+ 工作日 | 几乎等同于重做，需 User 拍板 |

---

## §5 User 裁决打断的处理

### 5.1 打断场景识别

以下情况视为"User 裁决打断"，触发本节流程：

- User 在某 Gx 评审中明确给出"方案反转"决议（如 R-B3-09 范围反转）
- User 明确指示"前置假设作废，改走方案 X"
- User 明确指示"某条硬约束从 MUST 改为 MAY" 或反之

### 5.2 历史结论复位 SOP

```
User 决议下达
     │
     ▼
① pm 记录决议要点 + 时间戳 + 影响范围到 progress.md
     │
     ▼
② gate-reviewer 扫描所有**受影响**的历史评审结论
     │
     ▼
③ 受影响结论的处理：
     ├── 与新决议一致 → 保留，注明"User 决议 {日期} 确认有效"
     ├── 与新决议冲突 → 打 **Superseded** 标，注明"被 User 决议 {日期} 替代"
     └── 与新决议部分冲突 → 拆分为"保留部分 + 失效部分"，后者打 Superseded
     │
     ▼
④ gate-reviewer 产出 `docs/reviews/gate-supersession-{yyyy-MM-dd}.md`
   列出所有被 Supersede 的结论 + 理由
     │
     ▼
⑤ 受影响阶段重新启动评审（retry 计数归零，因为触发原因是 User 决议，不是团队质量问题）
```

### 5.3 不得滥用 Superseded

**MUST NOT**：
- 用 Superseded 掩盖团队自身的评审错误（只有 User 决议才能触发 Superseded）
- 对非冲突的历史结论打 Superseded（会污染治理轨迹）

**参考案例**：`docs/requirements/risk-register.md` 中 R-B3-09 的 Closed-Superseded 记录是**规范示例**——User 范围反转后，风险登记项按本 §5.2 流程标记，原治理轨迹完整保留。

---

## §6 判定结论的格式约束

所有 Gx 评审结论 MUST 通过 `gate-report-template.md` 输出。本 skill 额外约束：

| 字段 | 约束 |
|------|------|
| `verdict` | 仅允许 `Pass` / `Conditional Pass` / `Reject` / `GateSkipped` |
| `retry-number` | 整数，首次评审填 0 |
| `conditional-pass-expiry` | Conditional Pass 时 MUST 填，ISO 8601 日期 |
| `blockers` | Reject 时 MUST 填，至少 1 条 |
| `rollback-suggestion` | 建议回溯时 MUST 填，目标阶段 + 理由 |
| `supersedes` | User 决议触发时 MUST 填，引用被替代的历史结论 ID |

---

## §7 自检清单（每次评审前跑）

- [ ] 是否已读 `rules/04-gate-policy.md`（档位定义）？
- [ ] 是否已读 `gate-criteria.md`（本阶段过线标准）？
- [ ] 准出材料齐全性检查是否完成？
- [ ] 若判 Conditional Pass，Major 项是否 ≤ 3 且均可描述/可执行/可验收？
- [ ] 若判 Reject，是否写清 Blocker 清单 + 是否建议回溯？
- [ ] 若本次是 retry，是否引用了前几次的报告并做对照？
- [ ] 若近期有 User 决议打断，是否已完成受影响结论的 Superseded 处理？
