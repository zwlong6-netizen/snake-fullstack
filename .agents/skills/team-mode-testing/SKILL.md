---
name: team-mode-testing
description: "Parallel/team mode QA testing workflow and coordination specification for S6."
title: S6 Team 模式测试规范
skill-id: qa-tester.team-mode-testing
owner: qa-tester / pm
scope: project-local
status: Baseline
version: v1.0.0
date: 2026-05-11
applies-to: [S6]
source-of-truth:
  - harness-conf/rules/00-workflow.md §2.7
  - docs/status/progress.md
---

# S6 Team 模式测试规范 v1.0.0

> **单一真源**：本文件定义 S6 阶段 Team 模式的具体拆分策略、执行 SOP、依赖协调机制与验收标准。
> **规则引用**：`rules/00-workflow.md §2.7` 声明"S6 MUST Team 模式"，本文件是 §2.7 的落地手册。
> **强制要求**：S6 必须使用 Team 模式，按业务功能拆分为 2 个并行 E2E 测试组，禁止单 Agent 串行。
> **测试方法**：两组均采用 `end-to-end-uat-testing.md` 定义的 Playwright E2E 测试方法，从浏览器端发起操作，验证完整链路（后端返回 → 前端解析 → 页面渲染），禁止仅做 API 级测试。

---

## 1. 为什么 S6 必须用 Team 模式

| 单 Agent 串行问题 | Team 模式解决方案 |
|-------------------|-------------------|
| 全量 E2E 用例串行执行 | 2 组并行 = 2x 加速 |
| 资金交易与生命周期互不依赖，串行浪费时间 | 按业务功能拆分，2 组独立执行 |
| 缺陷修复期间 QA 空等 | 某组报 Bug 后另一组继续 |
| 7+ 交付物产出串行 | 报告/数据分人并行产出 |

**S6 强制 Team 模式**——按业务功能拆分为 2 个独立 E2E 测试组，各自拥有完整测试数据，互不干扰。两组均从浏览器端发起操作（Playwright），验证前后端完整链路。

---

## 2. Team 拆分模板

### 2.1 按业务功能拆分（2 成员，资金交易组 + 生命周期组）

```
team_name: s6-test

成员:
┌──────────────────┬──────────────────────────────────────┬────────────────────────────────────────┐
│ 成员名            │ 职责                                  │ 用例覆盖                                │
├──────────────────┼──────────────────────────────────────┼────────────────────────────────────────┤
│ qa-txn           │ 资金交易链路 E2E 测试                  │ 登录 → 开户 → 存款 → 取款 → 转账 →     │
│                  │ （Playwright 浏览器端发起）            │ 查询流水（完整资金流转验证）             │
│ qa-lifecycle     │ 账户生命周期链路 E2E 测试              │ 登录 → 开户 → 冻结/解冻 → 销户          │
│                  │ （Playwright 浏览器端发起）            │ （状态流转验证）                         │
└──────────────────┴──────────────────────────────────────┴────────────────────────────────────────┘
```

> **拆分原则**：按业务功能维度拆分，两组都执行完整 E2E 测试（登录 → 业务操作 → 页面断言），测试方法严格遵循 `end-to-end-uat-testing.md`。
>
> **为什么两组都从开户开始？** 开户是所有业务的起点，两组需要各自创建账户以验证完整的业务链路，而不是操作预置的共享账户。
>
> **测试方法**：两组均使用 Playwright 从浏览器端发起操作，验证前端页面渲染 + 后端数据一致性，禁止仅用 curl/API 测试替代。

---

## 3. 执行 SOP

### 3.1 Phase 0：环境部署（developer 串行，Team 外）

```
developer:
  → 启动后端和前端服务
  → 验证服务健康检查通过
  → 重启后端确保 H2 内存库为干净初始状态
  → 通知 PM："环境就绪"
```

**阻塞门**：PM 收到"环境就绪"后才创建 Team 并 spawn 成员。

### 3.2 Phase 1：Team 创建 + 两组并行 E2E 测试

```
PM:
  → team_create(team_name="s6-test")
  → spawn qa-txn + qa-lifecycle（并行）

qa-txn（资金交易组 · E2E）:
  → 按 end-to-end-uat-testing.md §4 方法编写 Playwright 测试
  → 浏览器端：登录 → 为张三开户 → 存款 → 取款 → 转账 → 查询流水
  → 页面断言：余额变化、交易记录、成功提示
  → 全部通过 → send_message(broadcast, "txn-test-pass")
  → 失败 → send_message(main, "txn-test-fail")

qa-lifecycle（生命周期组 · E2E）:
  → 按 end-to-end-uat-testing.md §4 方法编写 Playwright 测试
  → 浏览器端：登录 → 为李四开户 → 冻结 → 解冻 → 销户
  → 页面断言：状态变更、操作提示、账户消失
  → 全部通过 → send_message(broadcast, "lifecycle-test-pass")
  → 失败 → send_message(main, "lifecycle-test-fail")
```

**无阻塞门**：两组完全独立，不互等。

### 3.3 Phase 2：报告汇总（qa-txn 汇总）

```
qa-txn:
  → 等待两组都完成（收到 lifecycle-test-pass 或由 PM 通知）
  → 汇总两组测试结果
  → 产出测试总结报告 docs/testing/test-summary-report-v1.0.md
  → send_message(broadcast, "report-done")
```

### 3.3A 🔴 服务保留规则（MUST · 2026-05-13 新增）

> **根因**：QA 多个 Team 并行测试，任何一个 Team 测完后不得关闭前后端服务和 H2 数据库服务，测试环境必须保留给用户验收。

**核心规则**：

1. **任何 Team 成员测试完成后，严禁停止任何服务进程**——包括但不限于：
   - 前端 dev server（如 `npm run dev`）
   - 后端 Spring Boot 服务
   - H2 内存数据库
   - Eureka 注册中心
2. **只报告测试结果，不碰运行环境**：测试脚本的 teardown/cleanup 步骤中若有停服务操作，**必须跳过**。
3. **服务保留直到用户明确要求关停**：PM 不得在 S6 Team 清理阶段执行停服务操作，`team_delete` 仅清理 Team 资源，不影响运行中的服务进程。
4. **验收交接**：PM 在 S6 完成后须告知用户"测试环境已保留，所有服务正在运行中，可随时验收"。

**违规判定**：任何 QA 成员在测试完成后执行了停服务操作（kill 进程、Ctrl+C 停止 dev server、停止 Spring Boot 等）→ **流程违规**。

### 3.4 Phase 3：Bug 修复 + 复测（developer + 各 qa 成员）

```
developer:
  → 收到 Bug 通知 → 串行修复 → fix commit
  → send_message(对应 qa 成员, "bug-<id>-fixed")

各 qa 成员:
  → 收到 bug-fixed 消息 → 复测 → bugs_update 流转 closed/reopened
  → send_message(qa-txn, "bug-<id>-verified-<result>")
```

### 3.5 Phase 4：Team 清理 + 立即接棒（MUST · PM 执行）

> **🔴 卡点防线**：PM 收到所有成员完成消息后，**禁止只输出文字而不同时执行工具调用**。必须在同一次回复中完成 `team_delete` + 下一步调度，否则流程会卡住。

```
1. 确认所有测试报告已产出
2. 确认所有 Bug 已闭环（P0/P1 = 0 遗留）
3. 确认所有服务进程保持运行（S6 准出第 17 项）——🔴 严禁停服务，环境保留给用户验收
4. ⚡ 收到所有成员 shutdown_response 后，立即执行（同一次回复）：
   a. team_delete()
   b. 在 progress.md 追加事件块登记 S6 完成
   c. 派发下一阶段 subagent（如 G4 gate-reviewer）
5. 上述 a/b/c 必须在同一次 tool_call batch 中发出
```

**严禁**：收到 shutdown_response 后只回复文字而不执行 `team_delete`，这会导致流程卡住。

---

## 4. 消息协议

### 4.1 关键消息清单

| 消息 ID | 发送者 | 类型 | 触发条件 | 接收者 |
|---------|--------|------|---------|--------|
| MSG-01 | developer | message | 环境部署+服务启动完成 | PM |
| MSG-02 | qa-txn | broadcast | 资金交易链路测试通过 | 全员 |
| MSG-03 | qa-txn | message | 资金交易链路测试失败 | PM |
| MSG-04 | qa-lifecycle | broadcast | 生命周期链路测试通过 | 全员 |
| MSG-05 | qa-lifecycle | message | 生命周期链路测试失败 | PM |
| MSG-06 | qa-txn | broadcast | 测试总结报告完成 | PM |
| MSG-07 | developer | message | Bug 修复完成 | 对应 qa 成员 |
| MSG-08 | 各 qa 成员 | message | Bug 复测完成 | qa-txn |

---

## 5. 测试数据隔离

### 5.1 隔离原则

两组使用**不同的客户和账户**进行测试，从开户开始就各自创建独立数据，杜绝交叉污染。

| 原则 | 说明 |
|------|------|
| 客户隔离 | 两组使用不同客户，各自的开户操作创建不同账户 |
| 账户隔离 | 资金交易组和生命周期组的账户完全不重叠 |
| 余额独立 | 资金交易组的余额变动不影响生命周期组 |
| 状态独立 | 生命周期组的冻结/销户不影响资金交易组 |

### 5.2 测试数据分配矩阵

| 成员 | 使用客户 | 测试账户来源 | 操作范围 |
|------|---------|-------------|---------|
| qa-txn | 张三 (CUST000000000001) | 为张三新开账户 → 存/取/转/查流水 | 资金流转全链路 |
| qa-lifecycle | 李四 (CUST000000000002) + 王五 (CUST000000000003) | 为李四新开账户 → 冻/解/销 | 状态流转全链路 |

### 5.3 数据库冲突规则

| 操作 | 允许并行 | 说明 |
|------|:-------:|------|
| SELECT | ✅ | 只读无冲突 |
| INSERT（不同客户的账户） | ✅ | 两组各自开户，客户不同无冲突 |
| INSERT（交易流水） | ✅ | 不同 account_id 的交易记录无冲突 |
| DELETE / TRUNCATE | ❌ | 禁止在测试中清表 |
| UPDATE（不同账户） | ✅ | 各组只操作自己的账户 |
| UPDATE（同一账户） | ❌ | 禁止操作对方的账户 |

### 5.4 E2E 测试数据初始化规范

两组各自在 Playwright 测试中通过浏览器操作创建所需数据，不依赖预置账户：

```
qa-txn E2E 初始化流程:
  1. Playwright 打开登录页 → 输入柜员工号密码 → 点击登录
  2. 进入客户列表 → 找到张三 → 点击"办理业务"
  3. 账户管理 Tab → 点击"开户" → 选择储蓄账户 → 确认 → 获得新账户 ID_A
  4. 基于 ID_A 执行：存款 → 取款 → 转账（转入王五预置账户）→ 查询 ID_A 流水
  5. 每步断言页面余额/状态/记录变化

qa-lifecycle E2E 初始化流程:
  1. Playwright 打开登录页 → 输入柜员工号密码 → 点击登录
  2. 进入客户列表 → 找到李四 → 点击"办理业务"
  3. 账户管理 Tab → 点击"开户" → 选择储蓄账户 → 确认 → 获得新账户 ID_B
  4. 基于 ID_B 执行：冻结 → 解冻 → 销户
  5. 每步断言页面状态/提示变化
```

---

## 6. 各成员 Task Prompt 模板

### 6.1 qa-txn（资金交易组）

```markdown
你是 qa-tester（赵云），负责 S6 阶段的资金交易链路 E2E 测试。

**Team**: s6-test
**你的成员名**: qa-txn
**职责**: 登录 → 开户 → 存款 → 取款 → 转账 → 查询流水（完整资金流转 E2E 验证）

**测试方法**:
- 严格遵循 end-to-end-uat-testing.md §4 的 Playwright E2E 测试方法
- 从浏览器端发起所有操作，验证前端页面渲染 + 后端数据一致性
- 禁止仅用 curl/API 测试替代，必须走浏览器端完整链路

**测试数据**:
- 使用客户：张三 (CUST000000000001)
- 第一步在浏览器端为张三新开储蓄账户，后续操作全部基于该新账户
- 转账转入方：王五预置账户

**关键约束**:
1. 禁止操作李四/王五的预置账户（qa-lifecycle 使用）
2. 余额链路必须连贯验证：初始 → +存款 → -取款 → -转账，每步断言页面余额
3. 全部通过 → send_message(broadcast, "txn-test-pass")
4. 失败 → send_message(main, "txn-test-fail")，不继续
5. 负责汇总两组结果，产出测试总结报告

请先读取:
- skills/qa-tester/end-to-end-uat-testing.md（测试方法 MUST）
- docs/design/corebanking-api-contract-v1.0.md

产出:
- 资金交易链路 E2E 测试结果（通过消息广播）
- docs/testing/test-summary-report-v1.0.md（汇总两组结果）
```

### 6.2 qa-lifecycle（生命周期组）

```markdown
你是 qa-tester（赵云），负责 S6 阶段的账户生命周期链路 E2E 测试。

**Team**: s6-test
**你的成员名**: qa-lifecycle
**职责**: 登录 → 开户 → 冻结 → 解冻 → 销户（状态流转 E2E 验证）

**测试方法**:
- 严格遵循 end-to-end-uat-testing.md §4 的 Playwright E2E 测试方法
- 从浏览器端发起所有操作，验证前端页面渲染 + 后端数据一致性
- 禁止仅用 curl/API 测试替代，必须走浏览器端完整链路

**测试数据**:
- 使用客户：李四 (CUST000000000002)
- 第一步在浏览器端为李四新开储蓄账户，后续操作全部基于该新账户

**关键约束**:
1. 禁止操作张三/王五的账户（qa-txn 使用）
2. 状态链路必须连贯验证：开户后 NORMAL → 冻结后 FROZEN → 解冻后 NORMAL → 销户后 CLOSED
3. 全部通过 → send_message(broadcast, "lifecycle-test-pass")
4. 失败 → send_message(main, "lifecycle-test-fail")，不继续

请先读取:
- skills/qa-tester/end-to-end-uat-testing.md（测试方法 MUST）
- docs/design/corebanking-api-contract-v1.0.md

产出:
- 生命周期链路 E2E 测试结果（通过消息广播）
```

---

## 7. 验收标准

S6 Team 模式执行完毕需满足：

| # | 检查项 | 级别 |
|---|--------|------|
| 1 | Team 已创建且两个成员已 spawn | MUST |
| 2 | 两组均使用 Playwright E2E 测试方法（end-to-end-uat-testing.md），非仅 API 测试 | MUST |
| 3 | 资金交易链路 E2E 全部通过（txn-test-pass 消息已广播） | MUST |
| 4 | 生命周期链路 E2E 全部通过（lifecycle-test-pass 消息已广播） | MUST |
| 5 | 两组测试数据完全隔离，无交叉操作 | MUST |
| 6 | 余额链路页面验证完整（txn 组） | MUST |
| 7 | 状态链路页面验证完整（lifecycle 组） | MUST |
| 8 | 测试总结报告已汇总产出 | MUST |
| 9 | Bug 闭环完整（P0/P1 = 0 遗留） | MUST |
| 10 | 所有服务进程保持运行（任何成员完成后严禁停服务，环境保留给用户验收） | MUST |
| 11 | Team 已清理（team_delete） | SHOULD |

---

## 8. 与 S2/S3/S4/S5 Team 模式的关键差异

| 维度 | S2 Team | S3 Team | S4 Team | S5 Team | S6 Team |
|------|---------|---------|---------|---------|---------|
| 强制性 | **SHOULD** | **MUST** | **MUST** | **MUST** | **MUST** |
| 拆分维度 | 按文档模块 | 按前端/后端 | 按前端/后端 | 按前端/后端 | **按业务功能** |
| 共享资源冲突 | **高**（术语/枚举跨文档） | 低（不同文件） | **无**（H2 内存库隔离） | **无**（只读审查） | 中（共享数据库，靠数据隔离解决） |
| 串行前置占比 | 约 1/4 | 约 1/6 | **无** | **无** | 约 1/6（环境部署） |
| 并行收益 | ~1.5x | 3~4x | 2~3x | 2~3x | 2x |
| 数据隔离 | 不需要 | 不需要 | 不需要 | 不需要 | **必须**（不同客户+各自开户） |
| 报告合并 | **中高** | 不需要 | 测试报告汇总 | **必须** | **必须**（两组结果汇总） |
