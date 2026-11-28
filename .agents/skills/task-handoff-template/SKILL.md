---
name: task-handoff-template
description: "Standard task handoff brief template for PM dispatching tasks to specialized bots or workers."
title: PM 任务派发 · 标准任务书模板
skill-id: pm.task-handoff-template
owner: pm
scope: project-local
status: Active
version: v1.0.0
date: 2026-05-11
applies-to: [全阶段]
related:
  - skills/solution-architect/design-handoff-to-developer.md（S2→S3 设计对齐）
trigger: 派发任务 / 任务书 / handoff / 启动 subagent / S3 任务派发 / 接力棒 / PM 分派
---

# PM 任务派发 · 标准任务书模板 v1.0.0

> PM 派发任务给任一 subagent（requirement-analyst / solution-architect / developer / code-reviewer / qa-tester / gate-reviewer）时的**标准任务书模板**。
> 目标：让接单方拿到任务书就能开工，**零回问**。

---

## §1 任务书的 5 要素

每个任务书 MUST 包含以下 5 项，缺一不可：

| # | 要素 | 说明 |
|---|------|------|
| E1 | **输入契约** | 接单方拿到的上游产出（文档/代码/需求）+ 其路径/版本 |
| E2 | **预期产出** | 接单方需要交付什么（文件/commit/报告），路径与命名 |
| E3 | **验收标准** | 怎样算完成（可验证的判定项，非主观描述）|
| E4 | **截止时点** | 日期 + 时区；如有阶段性里程碑分别列出 |
| E5 | **升级路径** | 卡住时找谁 / 什么条件触发升级 |

---

## §2 标准模板（直接复制）

```markdown
# 任务书 · {任务短标题}

**Task ID**：`TASK-{yyyyMMdd}-{序号}`（对应任务号：{...}）
**派发时间**：{yyyy-MM-dd HH:mm}
**派发人**：pm
**接单人（subagent）**：{requirement-analyst / solution-architect / developer / code-reviewer / qa-tester / gate-reviewer}
**任务阶段**：{S1 / S2 / S3 / ... / G4}
**关联需求/Story**：{PRD 章节 / Story ID / ADR ID}

---

## 1. 输入契约（E1）

接单方开工所需的上游产出清单：

| 类型 | 路径 / ID | 版本 | 说明 |
|------|----------|------|------|
| PRD | `docs/requirements/corebanking-prd-v1.0.md` | v1.0 | §{章节号} |
| ADR | `docs/design/adr/ADR-XX-xxx.md` | v0.N | §{章节号} |
| 代码基线 | `src/main/java/...` | commit {hash} | — |
| 关联 skill | `harness-conf/skills/...` | v0.N | MUST 先读 |

**前置条件（阻塞开工）**：
- [ ] {前置条件 1：如某文档已 Accepted}
- [ ] {前置条件 2：如某 commit 已合入 develop}

---

## 2. 预期产出（E2）

接单方需要交付的内容：

### 2.1 文件产出

| 路径 | 性质 | 必需字段 |
|------|:----:|------|
| `{具体路径}` | 新建 / 修改 | {关键章节 / 核心字段} |
| `{具体路径}` | ... | ... |

### 2.2 代码产出（如适用）

- 分支：`feature/{slug}` 或 `bugfix/{slug}`
- Commit 信息格式：`{type}({scope}): {subject} [TASK#{id}]`
- PR 目标：develop 或 {其他}

### 2.3 报告产出（如适用）

- 报告路径：`docs/reviews/{报告名}.md`
- 模板：参照 `harness-conf/skills/{对应 skill}`

---

## 3. 验收标准（E3）

**MUST 满足**（全部打钩才算完成）：

- [ ] 产出文件按 §2 路径存在且可读
- [ ] {可验证的具体判定 1，如"单测覆盖率 ≥ 80%"}
- [ ] {可验证的具体判定 2，如"grep 自检 0 告警"}
- [ ] {可验证的具体判定 3，如"对照 skill §X 的 checklist 全过"}

**MUST NOT**（违反即判不通过）：

- [ ] 不得引入 {禁止行为 1，如"跨业务域 server 互引"}
- [ ] 不得 {禁止行为 2}

**自检命令**（接单方 MUST 自己先跑）：

```bash
# 接单方开工前跑
{可执行的自检脚本}
```

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|------|------|------|
| 开工确认（收到任务书回执）| {yyyy-MM-dd HH:mm} | 回执消息 + 问题清单（如有）|
| 中间检查点（可选） | {yyyy-MM-dd HH:mm} | 阶段性产出 |
| 最终交付 | {yyyy-MM-dd HH:mm} | 全量产出 |

**时区**：Asia/Shanghai。

---

## 5. 升级路径（E5）

### 5.1 遇到下列情况**立即**通知 pm：

- 输入契约中的上游产出存在矛盾或缺失（E1 不完整）
- 验收标准无法达成，且原因**不在接单方控制范围内**
- 预估超期 ≥ 1 工作日

### 5.2 升级方式

- 在任务评论区 `@pm`
- 重大阻塞：直接消息 pm + 更新 `progress.md`

### 5.3 pm 的升级路径（接单方知晓即可）

- 技术方案争议 → solution-architect
- 需求范围争议 → requirement-analyst + User
- 时点冲突 → User 裁定

---

## 6. 上下文提示（Context，可选）

{仅写影响任务判断的关键上下文，不复述已在 PRD/ADR 中的信息}

- 本任务与 `{其他 TASK-xxx}` 有数据依赖：必须先等其完成
- 本任务的 Pass 是 G{X} 评审的前置条件

---

## 7. 签收回执（接单方填写）

接单方收到任务书后 MUST 在 {收到后 2h 内} 回执：

- [ ] 输入契约完整（如不完整，已在下面列出缺失项）
- [ ] 验收标准理解一致（如有歧义，已在下面列出）
- [ ] 截止时点可达成（如无法达成，已提出新时点）
- [ ] 所需 skill 已读

**问题清单**（如有）：
1. ...
2. ...

**签收人**：{role}
**签收时间**：{yyyy-MM-dd HH:mm}
```

---

## §3 派发前 pm 的自检

派发任务书前，pm MUST 逐条自检：

- [ ] E1 输入契约的每个路径实际存在且版本准确
- [ ] E2 预期产出的路径与 `rules/02-deliverables.md` 命名规范一致
- [ ] E3 验收标准是**可验证**的，无"合理"、"清晰"、"适当"等模糊词
- [ ] E4 截止时点与 progress.md 里程碑一致
- [ ] E5 升级路径明确到具体角色（不是"找领导"）
- [ ] **若任务含前后端协作：接口契约表已冻结并落盘，前后端开发者已签字确认**
- [ ] **若任务含前端页面开发：已要求前端开发者输出"功能点 → API 调用"映射清单作为验收项**
- [ ] **⛔ 若任务为 Team 阶段（S3/S4/S5/S6）：已读取对应 skill 文件确认 Team 拆分策略，禁止凭惯性套用上一阶段的拆分方式（尤其 S6 不得套用 S3-S5 的"前后端拆分"，S6 必须按 `team-mode-testing.md` 定义按业务功能拆分）**
- [ ] **⛔ 若任务涉及 Service 层编码（S3 / 重构任务）：必须在验收标准（E3）中附上「Service 接口清单表」，逐项列出架构文档定义的 `IXxxService` → `XxxServiceImpl` 映射，要求 developer 逐项勾选落地。禁止仅写"遵循接口分离规范"等模糊表述——必须列出具体的接口名与实现名。参照 `service-interface-separation.md §1` 命名规则。**

---

## §4 反模式（禁止派发）

| # | 反模式 | 典型话术 |
|---|------|------|
| A1 | 只有目标没有输入契约 | "去实现 XX 功能" |
| A2 | 验收标准主观 | "做得足够好" / "符合业务要求" |
| A3 | 无截止时点 | "尽快完成" |
| A4 | 无升级路径 | "自己看着办" |
| A5 | 输入契约指向未存在的文档 | "参考还在画的 ADR" |
| A6 | 跨角色派发（越 RACI 矩阵）| pm 直接指定 developer 做架构设计 |
| A7 | 一次派发多个互不相关的任务 | 一个任务书塞进 5 个 TODO |

---

## §5 与任务系统的映射

任务书的 5 要素与任务字段映射：

| 任务书要素 | 任务字段 |
|------|------|
| E1 输入契约 | 描述（Markdown 块 1）|
| E2 预期产出 | 描述（Markdown 块 2）+ 期望产出（自定义字段）|
| E3 验收标准 | 描述（Markdown 块 3）+ 验收条件（自定义字段）|
| E4 截止时点 | 截止时间 + 里程碑 |
| E5 升级路径 | 描述（Markdown 块 4）|

---

## §6 示例（S3 代码实现任务）

```markdown
# 任务书 · REFACTOR-01 H2 · 账户模块扁平包骨架落盘

**Task ID**：TASK-20260502-001
**接单人**：developer
**任务阶段**：S3

## 1. 输入契约
| 类型 | 路径 | 版本 |
| PRD | `docs/requirements/corebanking-prd-v1.0.md §3.2 账户` | v1.0 |
| ADR | `docs/design/adr/ADR-REFACTOR-01-module-topology-and-layering.md` | v0.3 |
| skill | `harness-conf/skills/solution-architect/tech-stack-baseline.md §2.3 包结构` | v1.0.0 |

前置条件：
- [x] ADR-REFACTOR-01 状态 = Accepted
- [x] `pom.xml` 已注册 Spring Boot 依赖（见 commit abc1234）

## 2. 预期产出
| 路径 | 性质 |
| `src/main/java/com/bank/corebanking/account/**` | 新建骨架（按 §2.3 包结构）|
| `src/main/resources/mapper/account/` | 新建空目录 |

## 3. 验收标准
- [ ] 扁平包结构与 `tech-stack-baseline.md §2.3` 100% 对齐
- [ ] 接口类 I 前缀、实现类 Impl 后缀
- [ ] `mvn clean compile` 通过
- [ ] 依赖检查：domain 包下无 Spring/MyBatis import

## 4. 截止时点
| 里程碑 | 时间 |
| 开工回执 | 2026-05-02 14:00 |
| 最终交付 | 2026-05-03 18:00 |

## 5. 升级路径
- 如包结构与 PRD 业务模型冲突 → 通知 pm，可能触发 ADR 修订
- 如 mvn 编译失败且非代码问题 → 通知 pm + ops
```
