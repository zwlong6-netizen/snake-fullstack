---
name: team-mode-development
description: "Parallel/team mode development coordination specification for S3 implementation."
title: S3 Team 模式开发规范
skill-id: developer.team-mode-development
owner: developer / pm
scope: project-local
status: Baseline
version: v1.1
date: 2026-05-06
applies-to: [S3]
source-of-truth:
  - harness-conf/rules/00-workflow.md §2.4
  - docs/status/progress.md
---

# S3 Team 模式开发规范

> **单一真源**：本文件定义 S3 阶段 Team 模式的具体拆分策略、执行 SOP、依赖协调机制与验收标准。
> **规则引用**：`rules/00-workflow.md §2.4` 声明"S3 强制 Team 模式"，本文件是 §2.4 的落地手册。
> **v1.1 关键更新**：补充异步执行模型（§3），明确 Team 成员 spawn 后立即后台运行，PM 通过 `send_message` 做依赖门控，而非同步阻塞等待。
> **v1.2 关键更新**：Team 拆分从 3 成员（infra/biz/frontend）简化为 2 成员（backend/frontend），后端不再拆分 infra/biz，由单一 `dev-backend` 统一处理。

---

## 1. 为什么 S3 必须用 Team 模式

| 单 Agent 串行问题 | Team 模式解决方案 |
|-------------------|-------------------|
| 8 模块 + 前端串行 = 3~5x 时间膨胀 | 2 成员并行 = 理论 2x 加速 |
| 上下文溢出导致后端/前端互漏 | 专人负责前端，独立上下文 |
| 模块间隐式依赖无法并行暴露 | 显式消息协调，依赖前置 |
| 单 Agent 写完前 N 个模块已疲劳 | 每人专注一端，专注度更高 |

---

## 2. Team 拆分模板

### 2.1 标准拆分（2 成员，前端+后端）

```
team_name: s3-dev

成员:
┌───────────────┬──────────────────────────────────────────────────────────┬────────────────────────────────┐
│ 成员名         │ 职责                                                    │ 模块覆盖                        │
├───────────────┼──────────────────────────────────────────────────────────┼────────────────────────────────┤
│ dev-backend   │ 后端全栈（基础设施+业务）                                 │ 父pom + common + eureka +       │
│               │                                                          │ gateway + auth + customer +     │
│               │                                                          │ account + deposit + teller      │
│ dev-frontend  │ 前端应用                                                 │ corebanking-web                 │
└───────────────┴──────────────────────────────────────────────────────────┴────────────────────────────────┘
```

> **拆分原则**：按前端/后端维度拆分，后端不再细分 infra/biz。单一 `dev-backend` 负责全部后端模块，避免 3 成员模式下 infra→biz 串行等待。前端和后端可完全并行开发（前端基于 API 契约 + mock，不等后端实际完成）。

---

## 3. 异步执行模型（MUST · v1.1 新增）

> **核心问题**：Codebuddy Team 模式中，`task` 调用 spawn 成员后**立即返回**，成员在后台异步运行。PM 不能"等 A 完成再 spawn B"——因为 PM 在 spawn 后无法阻塞等待成员完成。
>
> **错误模式**：`spawn dev-infra → 等待完成 → spawn dev-auth` ← **不可能**，`task` 调用是非阻塞的。
>
> **正确模式**：**一次性 spawn 所有成员** → 各成员在 prompt 中声明依赖门控 → 成员自行检查依赖就绪消息后开始工作。

### 3.1 异步执行三原则

| 原则 | 说明 | 违规后果 |
|------|------|---------|
| **全部 spawn** | PM 在 `team_create` 后一次性 spawn 所有成员，不按 Phase 逐步 spawn | 部分成员永远不被 spawn |
| **依赖门控** | 成员 prompt 中必须包含"等待 XXX 消息后再开始编码"的指令，成员自行轮询消息 | 成员在依赖未就绪时开始编码，导致编译失败 |
| **消息驱动** | 依赖方通过 `send_message(broadcast, "xxx-ready")` 通知下游，下游收到后才动手 | 依赖缺失，代码不一致 |

### 3.2 PM 执行流程（异步版）

```
1. team_create(team_name="s3-dev")

2. 一次性 spawn 所有成员（每个 task 带 name + team_name）:
   - dev-backend    (prompt: "你无前置依赖，立即开始编码")
   - dev-frontend   (prompt: "等待 backend-api-ready 消息后再开始编码")

3. PM 自己也作为 main 成员留在 Team 中，负责:
   - 监听各成员 broadcast 消息
   - 在 progress.md 追加事件块
   - 检测成员完成情况
   - 最终执行 team_delete
```

### 3.3 成员依赖门控声明（Prompt 中的 MUST 段落）

每个成员的 Task Prompt **必须**包含以下段落：

```markdown
## 依赖门控（MUST）

你的前置依赖: [列出依赖的消息 ID 或 "无"]
- 若前置依赖非"无": 在开始编码前，你必须先通过消息轮询确认收到前置依赖的就绪消息。
- 收到就绪消息后: send_message(main, "【开始工作】<你的成员名>: 前置依赖已就绪，开始编码")
- 完成所有工作后: send_message(broadcast, "【模块就绪】<你的成员名>: <完成摘要>")
```

### 3.4 异步 vs 同步 SOP 对比

| 步骤 | 同步（旧模型，已废弃） | 异步（新模型，MUST） |
|------|----------------------|---------------------|
| Phase 1 | PM spawn dev-infra → 等待完成 → 再 spawn 其他 | **一次性 spawn 全部成员**，dev-backend 立即开始，dev-frontend 在 prompt 中等消息 |
| Phase 2 | PM spawn dev-auth 等 → 等待 → spawn dev-teller | dev-backend 收到 infra-ready 后**自行继续**业务开发，无需 PM 介入 |
| Phase 3 | PM spawn dev-frontend | dev-frontend 收到 backend-api-ready 后**自行开始** |
| 完成 | PM 逐 Phase 检查 | PM 监听 broadcast 消息，收到全部模块就绪后执行全量验证 |

---

## 4. 执行 SOP（异步版）

### 3.1 Phase 0：Team 创建（PM 执行）

```
1. team_create(team_name="s3-dev")
2. 按 §2 模板 spawn 各成员（task + name + team_name）
3. 在 progress.md 追加事件块登记 Team 创建
```

### 3.2 Phase 1：后端先行（dev-backend）

```
dev-backend:
  → 写父 pom.xml (dependencyManagement)
  → 写 corebanking-common (ErrorCode, ApiResponse, DTO, 异常体系)
  → 写 corebanking-eureka
  → 写 corebanking-gateway (路由 + AuthGlobalFilter)
  → 写各业务微服务 (auth + customer + account + deposit + teller)
  → send_message(broadcast, "backend-api-ready")
```

**阻塞门**：`dev-frontend` 必须等 `backend-api-ready` 消息后才能开始前端编码（但可提前基于 API 契约文档 + mock 开发）。

### 3.3 Phase 2：前端开发（dev-frontend）

```
dev-frontend:
  → 基于 api 契约文档开发前端页面
  → 登录页 → 账户查询 → 存款/取款/转账 → 柜员操作页面
  → axios 拦截器 + AuthContext + 路由守卫
  → send_message(broadcast, "frontend-ready")
```

> **前端可提前启动**：`dev-frontend` 不需要等后端服务实际运行，基于 S2 产出的 API 契约文档即可开始开发，通过 mock 数据驱动页面。

### 3.4 Phase 3：集成验证（PM 指定 dev-backend）

```
dev-backend:
  → 等 broadcast "frontend-ready"
  → mvn clean package（全量编译验证）
  → 端口一致性检查（与架构文档 §5.3 逐项比对）
  → 启动全部服务做冒烟测试
  → send_message(broadcast, "integration-verified")
```

### 3.5 Phase 4：Team 清理 + 立即接棒（MUST · PM 执行）

> **🔴 卡点防线**：PM 收到所有成员完成消息后，**禁止只输出文字而不同时执行工具调用**。必须在同一次回复中完成 `team_delete` + 下一步调度，否则流程会卡住。

```
1. 确认所有模块代码已写入
2. 确认 mvn clean package BUILD SUCCESS
3. ⚡ 收到所有成员 shutdown_response 后，立即执行（同一次回复）：
   a. team_delete()
   b. 在 progress.md 追加事件块登记 S3 完成
   c. 派发下一阶段 subagent（如 S4 developer）
4. 上述 a/b/c 必须在同一次 tool_call batch 中发出
```

**严禁**：收到 shutdown_response 后只回复文字而不执行 `team_delete`，这会导致流程卡住。

---

## 4. 消息协议

### 4.1 标准消息格式

```
send_message(
  type="broadcast",  # 或 "message" 指定接收人
  content="【模块就绪】dev-infra: 父pom + common + eureka + gateway 已完成，文件路径: src/corebanking-system/...",
  summary="dev-infra 模块就绪"
)
```

### 4.2 关键消息清单

| 消息 ID | 发送者 | 类型 | 触发条件 | 接收者 |
|---------|--------|------|---------|--------|
| MSG-01 | dev-backend | broadcast | 后端 API 契约就绪 | dev-frontend |
| MSG-02 | dev-backend | broadcast | 后端全部模块写入 | PM |
| MSG-03 | dev-frontend | broadcast | 前端写入 | PM |
| MSG-04 | dev-backend | broadcast | 集成验证通过 | PM |

---

## 5. 各成员 Task Prompt 模板

### 5.1 dev-backend

```markdown
你是 developer（关羽），负责 S3 阶段的后端全栈开发。

**Team**: s3-dev
**你的成员名**: dev-backend
**职责**: 父 pom + common + eureka + gateway + auth + customer + account + deposit + teller

**技术栈**: Java 17 + Spring Boot 3.2.x + Spring Cloud 2023.0.x + Eureka + Gateway
**端口**: Eureka=9001, Gateway=9002, Auth=9101, Customer=9102, Account=9103, Deposit=9104, Teller=9105

**完成后必须**: 
1. API 契约子模块先完成 → send_message(broadcast, "【API就绪】dev-backend: ...")
2. 全部完成 → send_message(broadcast, "【模块就绪】dev-backend: ...")

请先读取以下设计文档后再编码:
- 架构设计: docs/design/corebanking-architecture-v1.0.md
- 接口契约: docs/design/corebanking-api-contract-v1.0.md
- 数据模型: docs/design/corebanking-data-model-v1.0.md
- 错误码: docs/design/registry/error-codes.md

按 write_to_file 逐文件写入，禁止脚本批量生成。
```

### 5.2 dev-frontend

```markdown
你是 developer（关羽），负责 S3 阶段的前端应用开发。

**Team**: s3-dev
**你的成员名**: dev-frontend
**职责**: corebanking-web 全栈前端

**技术栈**: React + Vite + React Router + Axios
**依赖**: 等待 dev-backend 的 "backend-api-ready" 消息后开始编码（但可提前基于 API 契约文档 + mock 开发）

**完成后必须**: send_message(broadcast, "【模块就绪】dev-frontend: ...")

请先读取以下设计文档后再编码:
- 架构设计: docs/design/corebanking-architecture-v1.0.md
- 接口契约: docs/design/corebanking-api-contract-v1.0.md

按 write_to_file 逐文件写入，禁止脚本批量生成。
```

---

## 6. 验收标准

S3 Team 模式执行完毕需满足：

| # | 检查项 | 级别 |
|---|--------|------|
| 1 | Team 已创建且所有成员已 spawn | MUST |
| 2 | 各成员按 Phase 顺序执行，依赖消息已协调 | MUST |
| 3 | 所有模块代码已写入（后端 + 前端） | MUST |
| 4 | `mvn clean package` BUILD SUCCESS | MUST |
| 5 | 端口与架构文档 §5.3 一致 | MUST |
| 6 | Team 已清理（team_delete） | MUST |
| 7 | progress.md 已登记 S3 完成事件块 | MUST |

---

## 7. 故障处理

| 故障场景 | 处理方式 |
|---------|---------|
| 某成员 token 溢出截断 | PM 通过 send_message 通知该成员从断点继续，或 spawn 新成员接手 |
| 编译失败 | PM 通知对应成员修复 |
| 前后端契约不一致 | dev-frontend 与对应后端成员通过 send_message 协调 |
| 端口冲突 | PM 通知对应成员修正 |

---

## 8. 维护

| 版本 | 日期 | 变更 | 作者 |
|------|------|------|------|
| v1.0 | 2026-05-06 | 初始建立，固化 S3 Team 模式拆分策略 | pm（刘备） |
