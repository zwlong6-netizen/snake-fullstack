---
name: team-mode-unit-testing
description: "Parallel/team mode unit testing coordination specification for S4."
title: S4 Team 模式单元测试规范
skill-id: developer.team-mode-unit-testing
owner: developer / pm
scope: project-local
status: Baseline
version: v1.0
date: 2026-05-06
applies-to: [S4]
source-of-truth:
  - harness-conf/rules/00-workflow.md §2.6
  - docs/status/progress.md
---

# S4 Team 模式单元测试规范

> **单一真源**：本文件定义 S4 阶段 Team 模式的具体拆分策略、执行 SOP、依赖协调机制与验收标准。
> **规则引用**：`rules/00-workflow.md §2.6` 声明"S4 推荐 Team 模式"，本文件是 §2.6 的落地手册。

---

## 1. 为什么 S4 推荐用 Team 模式

| 单 Agent 串行问题 | Team 模式解决方案 |
|-------------------|-------------------|
| 6+ 模块测试串行 = 2~3x 时间膨胀 | 2 成员并行 = 理论 2x 加速 |
| 单 Agent 上下文溢出导致后写模块测试质量下降 | 专人负责一端，专注度更高 |
| 安全测试（`*SecurityTest`）常被遗忘或简化 | 专人负责安全测试，确保 4 类攻击向量全覆盖 |
| 覆盖率不达标后串行补测 = 多轮迭代 | 并行补测，一轮到位 |

**但 S4 不强制 Team 模式**——因为 S4 测试无共享资源冲突（每个模块 `@SpringBootTest` + H2 内存库独立），但模块间无强依赖关系，天然适合并行。

---

## 2. Team 拆分模板

### 2.1 标准拆分（2 成员，前端+后端）

```
team_name: s4-testing

成员:
┌─────────────────────┬──────────────────────────────────────────────────────────────────┬──────────────────────────────────────────────┐
│ 成员名               │ 职责                                                            │ 模块覆盖                                      │
├─────────────────────┼──────────────────────────────────────────────────────────────────┼──────────────────────────────────────────────┤
│ test-backend        │ 后端全量测试（基础设施+业务）                                     │ common + eureka + gateway + auth + customer + │
│                     │                                                                  │ account + deposit + teller（≤30 条单测）        │
│ test-frontend       │ 前端测试                                                         │ corebanking-web（组件渲染、API mock）          │
└─────────────────────┴──────────────────────────────────────────────────────────────────┴──────────────────────────────────────────────┘
```

> **拆分原则**：按前端/后端维度拆分，后端不再细分 infra/biz/auth-customer/account/deposit-teller。单一 `test-backend` 负责全部后端单测，便于跨层一致性验证和依赖管理。

---

## 3. 执行 SOP

### 3.1 Phase 0：Team 创建（PM 执行）

```
1. team_create(team_name="s4-testing")
2. 按 §2 模板 spawn 各成员（task + name + team_name）
3. 在 progress.md 追加事件块登记 Team 创建
```

### 3.2 Phase 1：后端测试先行（test-backend）

```
test-backend:
  → 测试 common 模块工具类（ErrorCode / ApiResponse / IdGenerator / 异常体系）
  → 测试 eureka 启动上下文（@SpringBootTest + 健康检查）
  → 测试 gateway 启动上下文（@SpringBootTest + 路由配置加载验证）
  → 测试 auth + customer + account + deposit + teller 业务逻辑
  → 资金路径安全测试 4 类攻击向量全覆盖
  → send_message(broadcast, "backend-test-done")
```

**非阻塞门**：前端测试可并行启动，无需等后端测试完成。

### 3.3 Phase 2：前端测试并行（test-frontend）

```
test-frontend:
  → 前端组件渲染测试
  → API mock 测试
  → send_message(broadcast, "frontend-test-done")
```

**数据隔离**：每个 `@SpringBootTest` 使用 H2 内存库（`jdbc:h2:mem:testdb`），天然隔离，无冲突风险。

### 3.4 Phase 3：全量编译验证（PM 或任一成员）

```
1. 收到所有成员的 "xxx-test-done" 消息
2. 执行 mvn clean test（全量编译 + 全量测试）
3. 确认 BUILD SUCCESS
4. 确认覆盖率报告已生成（target/site/jacoco/index.html）
5. send_message(broadcast, "full-test-verified")
```

### 3.5 Phase 4：测试报告汇总（PM 执行）

```
1. 收集各成员测试结果
2. 汇总单元测试报告 docs/testing/<feature>-unit-test-report-<date>.md
3. 确认覆盖率数字
4. 确认 JaCoCo 报告与测试报告一致
5. send_message(broadcast, "report-done")
```

### 3.6 Phase 5：Team 清理 + 立即接棒（MUST · PM 执行）

> **🔴 卡点防线**：PM 收到所有成员完成消息后，**禁止只输出文字而不同时执行工具调用**。必须在同一次回复中完成 `team_delete` + 下一步调度，否则流程会卡住。

```
1. 确认 mvn clean test BUILD SUCCESS
2. 确认覆盖率达标（常规模块 ≥80%，核心账务 ≥90%）
3. 确认测试报告已产出
4. ⚡ 收到所有成员 shutdown_response 后，立即执行（同一次回复）：
   a. team_delete()
   b. 在 progress.md 追加事件块登记 S4 完成
   c. 派发下一阶段 subagent（如 S5 code-reviewer）
5. 上述 a/b/c 必须在同一次 tool_call batch 中发出
```

**严禁**：收到 shutdown_response 后只回复文字而不执行 `team_delete`，这会导致流程卡住。

---

## 4. 消息协议

### 4.1 标准消息格式

```
send_message(
  type="broadcast",
  content="【测试就绪】test-backend: 后端全量测试通过，覆盖率: common 92%, eureka 85%, gateway 81%",
  summary="test-backend 测试完成"
)
```

### 4.2 关键消息清单

| 消息 ID | 发送者 | 类型 | 触发条件 | 接收者 |
|---------|--------|------|---------|--------|
| MSG-01 | test-backend | broadcast | 后端测试通过 | 全员 |
| MSG-02 | test-frontend | broadcast | 前端测试通过 | PM |
| MSG-03 | PM / 指定成员 | broadcast | 全量 mvn clean test BUILD SUCCESS | 全员 |
| MSG-04 | PM | broadcast | 测试报告汇总完成 | 全员 |

---

## 5. 各成员 Task Prompt 模板

### 5.1 test-backend

```markdown
你是 developer（关羽），负责 S4 阶段的后端全量单元测试。

**Team**: s4-testing
**你的成员名**: test-backend
**职责**: 后端全量测试（基础设施 + 业务模块）

**测试范围**:
- common: ErrorCode / ApiResponse / IdGenerator / 异常体系（BusinessException 等）
- eureka: @SpringBootTest 上下文启动 + 健康检查
- gateway: @SpringBootTest 上下文启动 + 路由配置加载验证
- auth: TellerAuthService（登录/验证/密码）+ Controller + *SecurityTest
- customer: CustomerServiceImpl（CRUD/搜索/分页）+ Controller + *SecurityTest
- account: AccountServiceImpl（开户/冻结/解冻/销户/余额查询）+ Controller + *SecurityTest
- deposit: DepositServiceImpl（存款/取款/转账/流水）+ Controller + *SecurityTest
- teller: TellerServiceImpl（代客操作/账户管理）+ Controller + *SecurityTest

**测试规范**:
- 禁止 Mockito / @Mock / when()
- 所有测试使用 @SpringBootTest + H2（业务测试）或纯 JUnit（工具类）
- 测试方法命名: methodName_expectedBehavior_whenCondition
- POC 模式：单测总数 ≤ 30 条，仅覆盖业务主干流程

**覆盖率目标**: 常规模块 ≥80%，核心账务 ≥90%

**完成后必须**: send_message(broadcast, "【测试就绪】test-backend: ...")

请先读取:
- skills/developer/unit-testing-spec.md
- skills/developer/implementation-checklist.md §3/§4
- docs/design/corebanking-architecture-v1.0.md（端口/路由配置）

按 write_to_file 逐文件写入测试代码。
```

### 5.2 test-frontend

```markdown
你是 developer（关羽），负责 S4 阶段的前端测试。

**Team**: s4-testing
**你的成员名**: test-frontend
**职责**: corebanking-web 前端测试

**测试范围**:
- 组件渲染测试
- API mock 测试
- 用户交互流程测试

**完成后必须**: send_message(broadcast, "【测试就绪】test-frontend: ...")

请先读取:
- skills/developer/frontend-dev.md
- docs/design/corebanking-api-contract-v1.0.md

按 write_to_file 逐文件写入测试代码。
```

---

## 6. 测试数据隔离策略

与 S3/S6 不同，S4 **无共享资源冲突**：

| 维度 | S4（Team） | S3（Team） | S6（Team） |
|------|-----------|-----------|-----------|
| 数据库 | **H2 内存库**，每个 @SpringBootTest 独立 | 无（写代码阶段） | 共享 H2 TCP 服务 |
| 冲突风险 | **无**（内存库自动隔离） | 低（不同文件） | **中**（共享数据库） |
| 隔离方式 | `@Transactional` 默认回滚 | 文件级天然隔离 | 账户隔离矩阵 |

**S4 数据隔离 3 原则**：

1. **`@Transactional` 默认回滚**：每个测试方法执行后自动回滚，不残留数据。
2. **AtomicInteger 生成隔离 ID**：禁止多测试共用固定 `customerId` / `accountId`，用 `AtomicInteger` / `UUID` 避免唯一约束冲突。
3. **`@SpringBootTest(classes = XxxApp.class)` 显式指定**：避免多模块工程自动扫描到错误 `App.class`。

---

## 7. 验收标准

S4 Team 模式执行完毕需满足：

| # | 检查项 | 级别 |
|---|--------|------|
| 1 | Team 已创建且所有成员已 spawn | SHOULD |
| 2 | 各成员按 Phase 顺序执行 | SHOULD |
| 3 | `mvn clean test` BUILD SUCCESS | MUST |
| 4 | 常规模块覆盖率 ≥80%，核心账务 ≥90% | MUST |
| 5 | 每个业务模块至少有 1 个 `@SpringBootTest` 上下文启动测试 | MUST |
| 6 | 核心工具类（IdGenerator 等）有独立测试类 | MUST |
| 7 | 资金路径安全测试 4 类攻击向量全覆盖 | MUST |
| 8 | JaCoCo 覆盖率报告已生成 | MUST |
| 9 | 单元测试报告已产出 | MUST |
| 10 | 无 `@Disabled` / `skip` 用例（或有说明） | MUST |
| 11 | Team 已清理（team_delete） | SHOULD |
| 12 | progress.md 已登记 S4 完成事件块 | MUST |

---

## 8. 与 S2/S3/S5/S6 Team 模式的关键差异

| 维度 | S2 Team | S3 Team | S4 Team | S5 Team | S6 Team |
|------|---------|---------|---------|---------|---------|
| 强制性 | **SHOULD** | **MUST** | **MUST** | **MUST** | **MUST** |
| 共享资源冲突 | **高**（术语/枚举/错误码跨文档） | 低（不同文件） | **无**（H2 内存库隔离） | **无**（只读审查） | 中（共享数据库） |
| 串行前置占比 | 约 1/4（模块映射表先行） | 约 1/6（基础设施） | **无**（可全并行） | **无**（可全并行） | 约 1/4（环境部署+冒烟） |
| 并行收益 | ~1.5x | 3~4x | 2~3x | 2~3x | 2~3x |
| 数据隔离 | N/A | 不需要 | `@Transactional` 自动回滚 | 不需要（只读） | 账户隔离矩阵 |
| 覆盖率门槛 | N/A | N/A | ≥80% / ≥90% | N/A | N/A |
| 安全测试 | N/A | N/A | `*SecurityTest` 4类攻击向量 | 资金路径安全向量清单 | S6 安全测试 |
| 报告合并 | **中高**（交叉引用对齐） | 不需要 | 测试报告汇总 | **跨模块一致性检查 + 档位合并** | 测试报告汇总 |
| 阶段内并行 | **有**（A/B + C/D 双 Phase） | 无 | 无 | 无 | 无 |
| 跨阶段并行 | 无 | 无 | 无 | **有**（S5↔S6 文档并行） | 无 |

---

## 9. 故障处理

| 故障场景 | 处理方式 |
|---------|---------|
| 某成员 token 溢出截断 | PM 通过 send_message 通知该成员从断点继续，或 spawn 新成员接手 |
| 全量 mvn test 失败 | 执行者通过 send_message 通知对应模块成员修复 |
| 覆盖率不达标 | 对应成员补测，PM 在 progress.md 登记补测轮次 |
| @SpringBootTest 启动失败 | 检查 `classes = XxxApp.class` 是否正确指定；检查 `application.yml` 中 H2 URL |
| IdGenerator 测试 ID 长度溢出 | 确认使用真实 IdGenerator（禁止 mock），检查 DDL 约束 |

---

## 10. 维护

| 版本 | 日期 | 变更 | 作者 |
|------|------|------|------|
| v1.0 | 2026-05-06 | 初始建立，固化 S4 Team 模式拆分策略 | pm（刘备） |
