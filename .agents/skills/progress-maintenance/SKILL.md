---
name: progress-maintenance
description: "Maintain docs/status/progress.md in append-only YAML format across all project stages (S1-S6, G1-G4)."
title: progress.md 维护规范（append-only YAML）
skill-id: pm.progress-maintenance
owner: pm
scope: project-local
status: Baseline
version: v1.0.0
date: 2026-05-11
applies-to: [S1, G1, S2, G2, S3, G4, S4, S5, G3, S6]
source-of-truth:
  - harness-conf/rules/02-deliverables.md §进度台账
  - harness-conf/rules/03-role-mapping.md §2.7 pm MUST
  - docs/status/retrospective-2026-04-25.md
---

# progress.md 维护规范（append-only YAML） v1.0.0

> 本 skill 固化 **PM（刘备）** 维护 `docs/status/progress.md` 的操作规范。批次 1 多次出现"人工还原历史条目 / 同一阶段被覆盖重写"的问题，本 skill 用 append-only YAML 彻底解决。
>
> 与 rules 的关系：`03-role-mapping.md §2.7` 已将"采用 append-only YAML 结构"列为 PM 的 MUST；本 skill 是该 MUST 的可执行细则。

---

## 1. 为什么必须 append-only

批次 1 踩坑回溯：
- PM 多次"好心重排" progress.md 里的阶段状态表，导致 `developer` / `gate-reviewer` 找不到历史派发记录；
- `gate-reviewer` 出 Conditional Pass 后的整改限期被后续覆盖为"Pass"状态，限期约束实际失效；
- 重大变更/回退的"谁发起、谁审批、影响范围"丢失。

**根因**：把 progress.md 当成"状态看板"（只关心当前状态）而不是"审计流水"（保留所有状态流转）。

**结论**：progress.md 首先是**审计流水**，其次才是状态看板。任何已写入的条目**只追加、不修改、不删除**。

---

## 2. 文件结构（MUST）

```markdown
# <项目名> · Progress Log

> append-only. 禁止覆盖式编辑历史条目；勘误通过追加新条目指向原条目 id 的方式完成。

## Current Snapshot（当前状态视图）

<!-- 本段由 PM 在每次追加 events 后同步刷新；可覆盖 -->

- active-stage: S3
- active-track:
    - batch-1: InProgress
    - batch-2: NotStarted
- blockers: []
- next-action: dispatch S4 to developer for batch-1

## Events（append-only · 历史流水）

<!-- 每一条 event 都是一条完整的 YAML 对象；禁止修改已存在的 event；勘误通过追加 errata 条目 -->

```yaml
- id: evt-20260425-001
  timestamp: 2026-04-25T10:15:00+08:00
  type: stage-transition
  actor: pm
  from-stage: S2
  to-stage: S3
  payload:
    batch: batch-1
    g2-report: docs/reviews/gate/G2-corebanking-2026-04-24.md
    g2-conclusion: Conditional Pass
    remediation-deadline: 2026-04-28
  note: G2 Conditional Pass 整改限期同步到 S3 任务书。

- id: evt-20260425-002
  timestamp: 2026-04-25T10:30:00+08:00
  type: task-dispatch
  actor: pm
  to: developer
  task-doc: docs/tasks/task-S3-batch1-mvn-verify.md
  task-id: "1178170010000012345"
  note: 派发 S3 mvn 验证任务。

- id: evt-20260425-003
  timestamp: 2026-04-25T14:20:00+08:00
  type: gate-result
  actor: gate-reviewer
  gate: G3
  tier: High
  conclusion: Reject
  report: docs/reviews/gate/G3-batch1-2026-04-25.md
  reject-items:
    - "M-02 授权绕过未修复"
    - "字面量对齐核查缺失"
  note: 回退到 S3 重新整改。
```
```

### 2.1 三大段说明

| 段 | 类型 | 是否可覆盖 |
|----|------|:---------:|
| **Current Snapshot** | 状态看板 | ✅ 可覆盖（每次基于 Events 重算） |
| **Events** | append-only 流水 | ❌ 绝对禁止覆盖或删除 |
| **Errata**（可选） | 勘误追加 | ❌ 同样不得删除，只能继续追加勘误 |

---

## 3. Event 类型字典（MUST）

> 所有 `type` 字段只能取以下枚举值，禁止自造。

| type | 触发场景 | 必填字段 |
|------|---------|---------|
| `stage-transition` | 阶段流转（NotStarted/InProgress/ReadyForGate/Done/GateReject/GateSkipped） | `from-stage`, `to-stage`, `payload` |
| `task-dispatch` | PM 向 subagent 派发任务 | `to`, `task-doc`, `task-id` |
| `task-handback` | subagent 交回产出 | `from`, `artifact`, `task-id` |
| `gate-result` | 门禁出结论（Pass / Conditional Pass / Reject / GateSkipped） | `gate`, `conclusion`, `report` |
| `remediation-track` | 整改项登记/闭合 | `target-event-id`, `items`, `status` |
| `change-request` | 变更申请（需求 / 设计 / 范围） | `scope`, `reason`, `impact`, `approver` |
| `rollback` | 回退（S3→S2 / S6→S3 等） | `from-stage`, `to-stage`, `root-cause` |
| `exemption` | 豁免申请（04-gate-policy.md §5） | `exempt-item`, `reason`, `risk`, `compensation`, `approver` |
| `errata` | 勘误（修正之前的 event） | `target-event-id`, `correction` |
| `sync` | 回写结果 | `entry-id`, `comment-id`, `status` |

---

## 4. 操作规范（MUST）

### 4.1 写入顺序

每次更新 progress.md 必须按以下顺序：

1. **先追加 Event**（在 `## Events` 段末尾追加新的 YAML 对象，`id` 用 `evt-YYYYMMDD-NNN` 格式，当日递增）；
2. **再刷新 Current Snapshot**（基于全部 Events 重新计算 `active-stage` / `blockers` / `next-action`）；
3. **最后 commit**（commit message 必须引用新增的 event id，如 `chore(progress): append evt-20260425-003 G3 reject`）。

### 4.2 禁止行为

| 禁止项 | 正确做法 |
|-------|---------|
| 直接修改已存在的 event 字段 | 追加一条 `type: errata` 指向原 event id |
| 删除 event（哪怕写错了） | 追加 errata；原 event 保留 |
| 批量重排 event（按时间 / 按类型） | event 必须按追加顺序保留，`id` 单调递增 |
| 在 Current Snapshot 写未对应 Event 的状态 | Snapshot 必须可由 Events 推导；"无 event 的状态"视为虚构 |
| 覆盖式重写 progress.md | 只允许追加；`git diff` 应只看到新增行（Snapshot 段除外） |

### 4.3 勘误样例

```yaml
# 原 event（错误的 task-id）
- id: evt-20260425-002
  type: task-dispatch
  task-id: "1178170010000012345"  # 错

# 勘误条目
- id: evt-20260425-999
  type: errata
  target-event-id: evt-20260425-002
  correction:
    task-id: "1178170010000067890"
  reason: 复制错任务 ID，已核对无误。
  actor: pm
  timestamp: 2026-04-25T18:00:00+08:00
```

工具 / 脚本读取时应用"最新 errata 覆盖原值"的规则（类似 event sourcing），但文件本身永不删改历史。

---

## 5. Current Snapshot 刷新规则

### 5.1 必含字段

```yaml
current-snapshot:
  as-of: 2026-04-25T14:30:00+08:00
  active-stage: S3
  active-tracks:
    - id: batch-1
      state: InProgress
      last-event: evt-20260425-003
    - id: batch-2
      state: NotStarted
  blockers:
    - event-id: evt-20260425-003
      summary: G3 Reject，等待 developer 整改
      owner: developer
  pending-remediations:
    - from-event: evt-20260424-008
      items: [Minor-3, Minor-5]
      deadline: 2026-04-28
  next-action:
    owner: developer
    action: 整改 M-02 授权绕过 + 补字面量对齐核查
    target-deadline: 2026-04-27
```

### 5.2 计算逻辑（供脚本化）

- `active-stage` = 最近一条 `stage-transition` 的 `to-stage`；
- `blockers` = 所有 `gate-result` 为 Reject 且尚无后续 `remediation-track.status=closed` 的条目；
- `pending-remediations` = 所有 Conditional Pass 产生的整改项，减去已闭合的；
- `next-action` = 由 PM 基于最新 event 手动填写（不可自动推导，需 PM 判断）。

---

## 6. 双写一致性

- 每次追加 `task-dispatch` / `gate-result` event 后，PM 必须回写评论；
- 回写成功后追加一条 `type: sync` event，关联原 event id；
- 回写失败追加 `type: sync` event 但 `status: failed`，并在 Current Snapshot 的 blockers 中登记"同步失败 · 待补录"；
- 下一次 PM session 启动的**第一件事**是扫描 `sync: failed` 的 event 并补录。

---

## 7. 模板

新建 progress.md 时使用以下最小模板：

```markdown
# <project-name> · Progress Log

> append-only. 详见 `harness-conf/skills/pm/progress-maintenance.md`。

## Current Snapshot

- as-of: <ISO8601>
- active-stage: <S1|G1|S2|...>
- active-tracks: []
- blockers: []
- pending-remediations: []
- next-action:
    owner: <role>
    action: <text>
    target-deadline: <date>

## Events

```yaml
- id: evt-<YYYYMMDD>-001
  timestamp: <ISO8601>
  type: stage-transition
  actor: pm
  from-stage: null
  to-stage: S1
  payload: {}
  note: 项目启动。
```
```

---

## 8. 与 rules 的衔接

| 规则 | 条款 | 衔接点 |
|------|------|--------|
| `rules/01-stage-entry-exit.md` | S3 准入 "任务建单就绪" | 本 skill §9 是此条的落地 SOP |
| `rules/03-role-mapping.md` | §2.7 pm MUST（Task 建单 + 任务书回链 + progress.md append-only） | 本 skill 是三条 MUST 的可执行手册 |

---

## 9. S3 Task 拆解与建单 SOP

> 本章节对齐 `rules/03-role-mapping.md §2.7 pm MUST`、`rules/01-stage-entry-exit.md §S3 准入`。

### 9.1 触发时机

- G2 结论为 `Pass` / `Conditional Pass` 且架构版本已锁定；
- `solution-architect` 已完成与 `developer` 的设计对齐并落"设计对齐纪要"评论到源头 Story。

缺一则**不得**开始拆 Task。

### 9.2 拆解粒度

| 粒度 | 标准 | 举例 |
|------|------|------|
| **一个批次 = 一个 Task** | 每个 S3 批次建**独立** Task | `[S3-batch1] mvn 验证 + 持久层修复` |
| 批次大小 | 单批次变更行数建议 ≤ 1500 行，最大不超过 2500 行 | 超出则拆分为 batch-N-a / batch-N-b |
| 责任边界 | 一个 Task 只能指派给**一个** developer | 不得"发 Task 给团队" |
| 批次间依赖 | Task description 显式声明"依赖批次" | `依赖：[S3-batch1] 完成后方可启动` |

### 9.3 任务字段规范（MUST）

通过 `tasks_create` 建 Task 时，以下字段**全部**必填：

```
1. 创建任务
2. 填写任务字段：
   - name: "[S3-batch<N>] <批次主题>"
   - story_id: "<源头需求 ID>"
   - owner: "<developer 账号，非空>"
   - creator: "<pm 账号>"
   - begin: "<YYYY-MM-DD>"
   - due: "<YYYY-MM-DD>"
   - priority: "urgent" / "high" / "middle" / "low"
   - description: "<按 §9.4 模板填写>"
3. 记录返回的 task_id / task_url
4. 将 task_url 写入本地任务书 Front Matter 的 task-url: 字段
5. 追加 progress.md event（type: task-dispatch，含 task-id）
```

### 9.4 Task description 模板（MUST）

```markdown
## 任务背景

- 源头需求：<story_url>
- 源头 ADR / 架构方案：<adr 本地路径> · Wiki：<wiki_url>
- 设计对齐纪要：<story_url>#comment-<id> · 本地：<handoff 纪要文件>
- 前置门禁结论：G2 <Pass|Conditional Pass> · 报告：<G2 报告路径>

## 输入交付物清单

- [ ] 接口契约：`docs/design/<feature>-interface-v<x.y>.md`
- [ ] 数据模型：`docs/design/<feature>-data-model-v<x.y>.md`
- [ ] 错误码清单：<单一真源 URL / 路径>
- [ ] 字面量契约对齐核查表（见下方附录）

## 输出交付物清单

- [ ] 代码：`src/main/java/...`
- [ ] 单元测试：`src/test/java/...`
- [ ] 测试执行：`mvn clean test` BUILD SUCCESS
- [ ] 覆盖率：单元测试 ≥ 80%（核心账务 ≥ 90%）
- [ ] 本地任务书：`docs/tasks/task-S3-batch<N>-<subject>.md`

## 字面量契约对齐核查表（附录）

| # | 字面量 | PRD 处 | 架构设计处 | 接口契约处 | 数据模型处 | 一致? |
|:-:|-------|-------|----------|----------|----------|:----:|
| 1 | account_id 长度 | VARCHAR(16) | VARCHAR(16) | VARCHAR(16) | VARCHAR(16) | ✅ |
| 2 | transaction_id 长度 | VARCHAR(21) | VARCHAR(21) | VARCHAR(21) | VARCHAR(21) | ✅ |
| 3 | 错误码 TXN-AUTH-001 | ✅ | ✅ | ✅ | N/A | ✅ |
| 4 | accountType 枚举 | [1,2,3] | [1,2,3] | [1,2,3] | [1,2,3] | ✅ |
| 5 | 时间格式 | yyyyMMdd | yyyyMMdd | yyyyMMdd | yyyyMMdd | ✅ |

（表格以实际字面量为准；任一行 ❌ 禁止派发，回退 S1/S2 修订）

## 依赖批次

- 依赖：<batch-id>（若无则 N/A）
- 被依赖：<batch-id>（若无则 N/A）

## 完成标准

- [ ] rules/01-stage-entry-exit.md §S3 所有准出 MUST 项满足
- [ ] 任务状态流转到 `done`（由 pm 在 S3 准出时执行）
- [ ] commit 均含 `--story=<ID>` / `--task=<TASK_ID>`
```

### 9.5 本地任务书 Front Matter 回链

本地任务书 `docs/tasks/task-S3-batch<N>-*.md` 的 Front Matter **必须**含：

```yaml
---
title: <任务标题>
stage: S3
batch: batch-<N>
owner: developer
story-id: "<需求 ID>"
task-id: "<任务 ID>"
task-url: "<任务 URL>"
created: <YYYY-MM-DD>
status: Draft | Dispatched | InProgress | ReadyForReview | Done
---
```

缺失任一 `task-*` 字段视为任务书不完整。

### 9.6 Task 状态实时维护

| 节点 | 任务状态 | 操作方 |
|------|--------------|--------|
| PM 建单完成 | `open` | pm |
| developer 接单 | `in_progress` | pm（收到 developer 接单通知后更新，或让 developer 自行更新） |
| developer push + CI 通过 + 本批次准出自查完成 | `pending_review` | developer / pm |
| S5 评审 Pass | `done` | pm |
| S5 评审 Reject → 整改 | `in_progress`（回退） | pm |

**SLA**：状态与实际进度偏离超过 24 小时视为"维护滞后"；pm 补登 `errata` 条目。

### 9.7 与 progress.md 的联动

每次建任务都必须在 progress.md 追加一条 event：

```yaml
- id: evt-<YYYYMMDD>-NNN
  timestamp: <ISO8601>
  type: task-dispatch
  actor: pm
  to: developer
  task-doc: docs/tasks/task-S3-batch<N>-<subject>.md
  task-id: "<任务ID>"
  task-url: "<URL>"
  batch: batch-<N>
  note: 派发 S3 batch-<N>，预计 <due> 完成。
```
