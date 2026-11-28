---
name: bug-fix-workflow
description: "End-to-end bug fix and rework loop SOP for defects from code review or QA testing."
title: developer · 缺陷修复闭环 SOP
skill-id: developer.bug-fix-workflow
owner: developer
scope: project-local
status: Baseline
version: v1.0.0
date: 2026-05-11
applies-to: [S3, S4, S5-rework, S6-rework]
depends-on:
  - harness-conf/skills/developer/implementation-checklist.md
---

# developer · 缺陷修复闭环 SOP v1.0.0

> 本 skill 固化"收到 Bug 通知 → 接单 → 本地修复 → push → 更新 Bug 状态 → 等待复核"的完整闭环。**关键原则：Bug 状态必须与代码状态强对齐，任何状态滞后都视为修复未闭环。**

---

## §1 触发时机

收到以下任一信号即触发本 SOP：
- 被指派了一个 Bug
- MR 评论 @我 并附 Bug 链接
- code-reviewer / qa-tester 口头通知（必须要求对方先建 Bug）

> **禁止**：没有 Bug 单就开始修复。若 CR/QA 未建 Bug，先要求对方建，别先干活。

---

## §2 闭环流程图

```mermaid
flowchart TD
    A[收到 Bug 通知] --> B{Bug 信息完整?}
    B -->|否| C[在 Bug 评论要求补全<br/>暂不接单]
    B -->|是| D[接单: new → in_progress]
    D --> E[本地分析根因<br/>遵循问题诊断规范]
    E --> F{根因是否在本 Bug 范围内?}
    F -->|否| G[升级到 pm / solution-architect]
    F -->|是| H[本地修复<br/>只改根因]
    H --> I[新增/调整 UT<br/>覆盖根因]
    I --> J[mvn clean test<br/>BUILD SUCCESS?]
    J -->|否| H
    J -->|是| K[git commit<br/>fix(scope): subject --bug=BUG_ID]
    K --> L[git push]
    L --> M[CI 通过?]
    M -->|否| H
    M -->|是| N[bugs_update: in_progress → resolved<br/>附 commit hash + 自测结果]
    N --> O[在 Bug 评论通知 CR/QA 复核]
    O --> P{复核结果}
    P -->|Pass| Q[CR/QA 执行 resolved → closed<br/>闭环完成]
    P -->|Reopen| R[bugs 自动流转 reopened<br/>回到 E]
```

---

## §3 关键动作详解

### 3.1 接单前的 Bug 信息检查

收到 Bug 通知后，先花 5 分钟核对，信息不全**不得接单**：

- [ ] 现象描述清晰（不是"有点问题"）
- [ ] 有明确的**文件:行号**定位
- [ ] 有**复现步骤**或失败 UT 命令
- [ ] 有**预期 vs 实际**对比
- [ ] severity / priority 合理

信息不全时在 Bug 下评论要求补充，状态暂保持 new。

### 3.2 接单（`new → in_progress`）

将 Bug 状态流转为 in_progress，并评论"【接单】预计 <日期/时间> 内提交修复。"

### 3.3 本地修复（遵循问题诊断规范）

**严格遵守问题诊断规范**：

1. **精确识别错误**：区分 ERROR / WARNING；锁定唯一根因
2. **完整收集上下文**：不跳读相关文件；对比正常用例
3. **形成假设并验证**：工具验证，不是"试试看"
4. **最小化修复**：只改根因，不做额外改动

**禁止**：
- "顺手"修改不相关代码（制造新 Bug）
- "为了工期先 hack 一下"（技术债永远还不上）
- 把多个不相关 Bug 合并成一次修复（责任链混乱）

### 3.4 UT 覆盖根因（MUST）

- **每个 Bug 修复必须有对应新增 UT**
- UT 命名规范：`test<OriginalMethod>_<Scenario>_<ExpectedBehavior>`
  - 示例：`testSameUnitTransfer_CrossCustomer_ShouldReject`
- UT 必须**首先在无修复代码状态下跑失败**（证明能复现），再在修复后跑通过

### 3.5 commit message（MUST）

格式：
```
fix(<scope>): <subject> --bug=<BUG_ID>
```

示例：
```
fix(account): 修复 Math.abs(hashCode) 负数边界取模为负 --bug=1070209711900000099
```

**约束**：
- `<scope>` 必须是模块名
- `<subject>` 必须能一眼看出改了什么
- `--bug=<ID>` 必须是 Bug ID
- 一次 commit 只修一个 Bug

### 3.6 push + CI 通过

push 后**必须**观察 CI：
- CI 通过：进入 3.7
- CI 失败：**立即**回退（不要 push 后跑路）

### 3.7 状态流转 `in_progress → resolved`（MUST）

push + CI 通过后**30 分钟内**必须执行状态流转到 resolved。

同时在 Bug 下补评论：
```
【修复提交 · 请复核】

- 修复 commit：<commit_hash>
- commit message：fix(<scope>): <subject> --bug=<BUG_ID>
- 分支：<branch-name>
- CI 状态：Pass
- 新增 UT：<testClass#testMethod>
- 修复前 UT 验证：能复现根因（未修复时 fails）
- 修复后 UT 验证：Pass
- 副作用检查：未引入新问题

请 @code-reviewer / @qa-tester 复核。Bug 状态已流转到 resolved。
```

### 3.8 不得自行关闭

**`resolved → closed` 的权限属于 Bug 的发现方**（code-reviewer / qa-tester）。developer **禁止**自行关闭。

---

## §4 特殊场景 SOP

### 4.1 无法复现

经过认真尝试（至少 2 种复现路径）仍无法复现：

1. **不要**直接 rejected
2. 在 Bug 评论中详细说明已尝试的复现路径和本地环境信息
3. **由 code-reviewer / qa-tester 确认**后，**由对方**执行 rejected

### 4.2 设计问题不修（wontfix）

若修复需要改架构（超出当前批次范围）：

1. **不要**在本 Bug 下硬改
2. 升级到 `solution-architect` 和 `pm`
3. 双方同意后执行 `wontfix` 并附 ADR 引用
4. 同步新建一个技术改进 Task（挂到下一迭代）

### 4.3 同一 Bug `reopened` ≥ 3 次

- 说明问题根因诊断有误或能力不匹配
- **必须**升级到 `pm`，由 pm 协调排查设计根因或调整任务分配

---

## §5 批量修复场景

一次发现 N 个 Blocker/Major：

1. **按优先级排序**：先修 fatal，再修 serious，最后修 normal
2. **一个 Bug 一次 commit**：禁止"一次 commit 修 3 个 Bug"
3. **状态流转分别执行**：不得"一次性全部 resolved"

---

## §6 自检清单（每次 push 前必过）

- [ ] commit message 格式正确
- [ ] 一次 commit 只修一个 Bug
- [ ] 新增了对应 UT，覆盖根因
- [ ] 修复前 UT 能复现（真击中根因）
- [ ] `mvn clean test` BUILD SUCCESS
- [ ] 未引入新问题
- [ ] 未"顺手"改不相关代码
- [ ] push 后计划**30 分钟内**执行状态流转

---

## §7 违规后果

| 违规行为 | 后果 |
|---------|------|
| push 但 Bug 状态滞留 `new` / `in_progress` 超 30 分钟 | `gate-reviewer` 判 Reject；`pm` 记录"修复未闭环" |
| 自行 `resolved → closed` | 立即由 CR/QA 回退为 `resolved` 并 @ pm 登记违规 |
| commit 无 `--bug=<ID>` 但声称修了某 Bug | 补打一条"关联" commit 或评论 |
| 多 Bug 合并一次 commit | CR 有权要求拆分 commit 后再复核 |

---

## §8 与 rules / 其他 skill 的衔接

| 文件 | 衔接点 |
|------|--------|
| `rules/03-role-mapping.md §2.3` | 本 skill 是 developer 修复闭环 MUST 的落地 SOP |
| `skills/developer/implementation-checklist.md §4` | 提交前自检表 + 本 skill §6 自检，两套合并执行 |
