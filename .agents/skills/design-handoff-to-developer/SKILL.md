---
name: design-handoff-to-developer
description: "Design finalization and architecture-to-developer handoff checklist before implementation starts (S2->S3)."
title: solution-architect · 设计定稿与开发对齐 SOP
skill-id: solution-architect.design-handoff-to-developer
owner: solution-architect
scope: project-local
status: Baseline
version: v1.0.0
date: 2026-05-11
applies-to: [S2, G2, S3-entry]
depends-on:
  - harness-conf/rules/02-deliverables.md
---

# solution-architect · 设计定稿与开发对齐 SOP v1.0.0

> 本 skill 固化"S2 定稿 → 与 developer 对齐 → 放行 S3"的完整流程，避免出现"架构师闭门设计、开发看不懂、S3 一边开发一边改设计"的断裂。

---

## §1 触发时机

本 SOP 在 S2 "架构设计文档 v1.0 已锁定" 之后、G2 评审之前或之后（均可），但**必须在 S3 派发之前**完成。

违反后果：`pm` 拦截 S3 派发；若用户强制启动开发，`pm` 须在 `docs/status/progress.md` 登记"流程越过 · 强制启动 · 风险承担人"。

---

## §2 SOP 流程图

```mermaid
flowchart TD
    A[S2 架构方案定稿] --> B[发起与 developer 的对齐会议]
    B --> C{9 项对齐清单<br/>逐项核对}
    C -->|全部一致| D[产出《设计对齐纪要》]
    C -->|有分歧| E[仲裁: solution-architect 主导<br/>+ pm 协调<br/>+ 必要时 requirement-analyst 澄清]
    E --> F{分歧闭环?}
    F -->|是| D
    F -->|否| G[回退到 S1/S2 修订]
    D --> H[developer 确认签字]
    H --> I[通知 pm: 可派发 S3]
```

---

## §3 对齐清单（9 项 MUST）

对齐会议（文字对齐亦可）**必须逐条过**以下 9 项，并在纪要中逐条记录双方立场：

| # | 对齐项 | 核对内容 | 分歧仲裁者 |
|:-:|-------|---------|----------|
| 1 | **接口契约** | 方法签名、参数顺序、字段名、字段类型、必填/可选、错误码返回约定 | solution-architect |
| 2 | **数据模型** | 表名、字段长度、索引、外键 | solution-architect |
| 3 | **错误码** | 每个业务错误码的编号规则、触发条件、用户可见文案、是否可重试 | solution-architect + requirement-analyst |
| 4 | **事务边界** | `@Transactional` 挂哪一层、传播行为、锁粒度 | solution-architect |
| 5 | **异常处理约定** | 全局异常处理器是否开启、对外响应体字段、`ex.getMessage()` 是否暴露、日志记录规范 | solution-architect |
| 6 | **在线接口文档** | SpringDoc OpenAPI 依赖已引入、Controller 注解规范（`@Tag`/`@Operation`/`@Schema`/`@Parameter`）、生产 Profile 关闭策略、在线文档与设计文档一致性校验方式 | solution-architect |
| 7 | **领域模型落地**（DDD+OOP） | 聚合根行为方法签名 vs 不变式、值对象 record 定义、仓储接口方法、领域服务职责边界、DO ↔ 领域对象转换规则。参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §4 第二步/第四步` | solution-architect |
| 8 | **四层架构包结构**（DDD+OOP） | Interface / Application / Domain / Infrastructure 四层包名、依赖方向、跨层转换规则（DTO / Assembler / Converter）。参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §3.3` 和 `harness-conf/skills/solution-architect/tech-stack-baseline.md §2.3` | solution-architect |
| 9 | **持久层选型**（MyBatis 强制） | DAO/Infrastructure 层**必须且只能**使用 MyBatis（接口 + XML），严禁 JPA / Hibernate / Spring Data JDBC。Mapper 接口 + XML 规范、DO ↔ Domain 转换规则。参见 `harness-conf/skills/developer/dao-mybatis-spec.md` 和 `harness-conf/skills/solution-architect/tech-stack-baseline.md §1 禁止项` | solution-architect |

**任一项出现分歧不能在对齐会议内收敛 → 暂停 S3 派发，回退到 S1/S2 修订。**

---

## §4 对齐纪要模板

纪要落盘为 `docs/design/handoff/<feature>-design-handoff-<YYYY-MM-DD>.md`。

```markdown
# 设计对齐纪要 · <feature> · <YYYY-MM-DD>

**架构版本**：v<x.y>（本地 commit: <hash>）
**源头 Story**：<story_url>
**会议形式**：□ 线下 / □ 线上 / □ 文字异步

## 参会人

- `solution-architect`：<真名>
- `developer`：<真名>
- `pm`（列席）：<真名>

## 对齐清单

| # | 对齐项 | solution-architect 立场 | developer 立场 | 是否一致 | 分歧仲裁结论 |
|:-:|-------|------------------------|---------------|:-------:|------------|
| 1 | 接口契约 | ... | ... | ✅/❌ | ... |
| 2 | 数据模型 | ... | ... | ✅ | — |
| 3 | 错误码 | ... | ... | ✅ | — |
| 4 | 事务边界 | `@Transactional` 挂 Service 层 | 同意 | ✅ | — |
| 5 | 异常处理约定 | 响应体只返 `code/message`，禁回 `ex.getMessage()` | 同意 | ✅ | — |
| 6 | 在线接口文档 | SpringDoc OpenAPI 注解规范、生产 Profile 关闭策略 | 同意 | ✅ | — |
| 7 | 领域模型落地 | Account 聚合根行为方法、Balance record、AccountRepository 接口 | 同意 | ✅ | — |
| 8 | 四层架构包结构 | controller/service/dao/exception/util 四层，依赖方向确认 | 同意 | ✅ | — |

## developer 确认签字

> 我（`<developer>`）已阅读本纪要及关联设计文档，对上述 9 项对齐内容**无异议**，愿意按此执行 S3 编码。
>
> 签字：`<developer>` · <YYYY-MM-DD HH:mm>

## 后续变更约束

- 任何单点修改必须走 ADR 流程并提升设计文档版本号（v0.2 → v0.3）；
- 在 S3 中途出现的设计问题，禁止 developer 自行决策，必须升级到 solution-architect。
```

---

## §5 分歧处理套路

### 5.1 一级分歧（技术实现细节）
- solution-architect 主导仲裁，给出决策依据 + ADR 引用。

### 5.2 二级分歧（涉及工期 / 资源 / 验收）
- 升级到 `pm`，由 pm 协调资源或调整工期。

### 5.3 三级分歧（涉及需求本身）
- 升级到 `requirement-analyst`（诸葛亮）澄清，必要时回退到 S1。

**禁止**：solution-architect 为了"推进度"强行压过 developer 的技术合理异议（如"这个算法在 JVM 上有边界陷阱"）——这类异议必须**白纸黑字**在纪要中记录，不得"口头同意"。

---

## §6 与 rules 的衔接

| 规则 | 条款 | 衔接点 |
|------|------|--------|
| `rules/01-stage-entry-exit.md` | S2 准出 #8、#9 | 本 skill 是这两条的落地 SOP |
| `rules/01-stage-entry-exit.md` | S3 准入 "设计对齐纪要已落盘" | 本 skill §4 模板即为此条的证据形态 |
| `rules/03-role-mapping.md` | §2.2 solution-architect MUST | 本 skill 是三条 MUST 的执行手册 |
