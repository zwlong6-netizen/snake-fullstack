---
name: team-mode-code-review
description: "Parallel/team mode code review workflow and coordination specification for S5."
title: S5 Team 模式代码审查规范
skill-id: code-reviewer.team-mode-code-review
owner: code-reviewer / pm
scope: project-local
status: Baseline
version: v1.0.0
date: 2026-05-11
applies-to: [S5]
source-of-truth:
  - harness-conf/rules/00-workflow.md §2.5
  - docs/status/progress.md
---

# S5 Team 模式代码审查规范 v1.0.0

> **单一真源**：本文件定义 S5 阶段 Team 模式的具体拆分策略、执行 SOP、一致性检查与验收标准。
> **规则引用**：`rules/00-workflow.md §2.5` 声明"S5 MUST Team 模式"，本文件是 §2.5 的落地手册。
> **关键红线**：S5 发现的问题**严禁 PM 主 Agent 直接修改代码**，必须交给 developer 修复。code-reviewer 只读出报告，PM 只做调度，developer 才能动代码。

---

## 1. 为什么 S5 推荐用 Team 模式

| 单 Agent 串行问题 | Team 模式解决方案 |
|-------------------|-------------------|
| 大量代码 + 前端逐一审查 = 4~8 小时 | 2 成员并行 = 2x 加速 |
| 资金路径审查需额外时间，拖慢整体 | 专人深度审查后端资金模块，不受前端干扰 |
| 多维度审查（逻辑/性能/架构/测试）上下文频繁切换 | 每人聚焦一端，上下文稳定 |
| 单人审查容易疲劳遗漏 | 2 人交叉视角，覆盖更全面 |

**但 S5 不强制 Team 模式**——因为审查需要整体一致性视角，单 Agent 也能完成，只是较慢。

---

## 2. Team 拆分模板

### 2.1 标准拆分（2 成员，前端+后端）

```
team_name: s5-review

成员:
┌────────────────────────┬──────────────────────────────────┬──────────────────────────────┬──────────────────────────┐
│ 成员名                  │ 职责                              │ 模块覆盖                      │ 关键关注点               │
├────────────────────────┼──────────────────────────────────┼──────────────────────────────┼──────────────────────────┤
│ review-backend         │ 后端审查（基础设施+业务）          │ 全部后端模块: config + util + │ 配置安全、金额精度、      │
│                        │                                  │ interceptor + auth + customer │ 事务边界、SQL注入、       │
│                        │                                  │ + account + deposit + teller │ 越权读写、逻辑正确性      │
│ review-frontend        │ 前端审查                          │ corebanking-web               │ 契约一致性、状态管理、    │
│                        │                                  │                              │ CORS/Proxy              │
└────────────────────────┴──────────────────────────────────┴──────────────────────────────┴──────────────────────────┘
```

> **拆分原则**：按前端/后端维度拆分，后端不再细分 infra/auth-customer/financial。单一 `review-backend` 统一审查全部后端代码，便于跨层一致性检查（如配置→实体→服务→控制器的调用链）。资金路径模块（account + deposit）自然在同一成员手中，确保事务边界一致性。

---

## 3. 执行 SOP

### Phase 1：创建 Team + PM 分配任务

```
PM 动作：
1. team_create(team_name="s5-review")
2. 为每个成员 spawn task，指定 team_name + 审查范围
3. 广播"S5 Team 启动 · 审查范围已分配"
```

### Phase 2：各成员并行审查（核心阶段）

各成员独立执行审查，产出**各自模块的审查片段**：

**每位成员必须执行的审查维度**（对照 `review-output-guide.md`）：

| 维度 | 检查项 | 对应 skill |
|------|--------|-----------|
| 逻辑正确性 | 业务规则实现、边界条件、异常路径 | `implementation-checklist.md §3` |
| 性能 | N+1 查询、全表扫描、缓存策略 | `tech-stack-baseline.md` |
| 架构一致性 | DDD 四层、依赖方向、API 契约 | `ddd-oop-fusion-design.md §6` |
| 测试充分性 | 覆盖率、边界用例 | `unit-testing-spec.md` |

**`review-backend` 额外强制项**（资金路径）：
- 金额精度（BigDecimal 不可变、无浮点运算）
- 事务边界（`@Transactional` 位置、传播级别）
- 越权读写（客户 ID 校验、账户归属校验）

**每位成员必须输出的字段**：

```yaml
member: review-backend
modules: [all-backend]
risk_rating: high  # high / medium / low
blocker_count: 0
major_count: 2
minor_count: 5
sensitive_paths: [资金/账务/鉴权]
findings:
  - id: FIN-001
    severity: Major
    module: account
    file: src/main/java/.../AccountService.java
    line: 142
    description: ...
```

### Phase 3：跨模块一致性检查（Consolidation）

所有成员完成后，PM 或指定成员执行 **15 分钟跨模块检查**：

| 检查项 | 验证方法 | 不通过等级 |
|--------|---------|-----------|
| 公共类唯一 | 同名契约类全工程唯一 | Major |
| 端口一致性 | 所有 `server.port` 与架构文档一致 | Blocker |
| API 路径一致 | 前端调用路径 = 后端 Controller 路径 | Blocker |
| 错误码全局唯一 | 同一 code 值不在多个包重复定义 | Major |

### Phase 4：报告合并 + 档位评定

1. PM 汇总各成员审查片段，合并为一份完整 S5 报告
2. **风险档位取最高**：若任一成员评定 high → 整体 high；否则取次高
3. 报告路径：`docs/reviews/code-review-<feature>-<date>.md`
4. 报告必须包含合并后的统一"风险档位建议"段落

### Phase 4.5：缺陷修复（developer 执行，PM 调度）

> **🔴 红线：PM 主 Agent 严禁直接修改任何代码文件。**
>
> S5 审查发现的问题，修复流程如下：
> 1. PM 将审查报告中的 Blocker/Major 问题逐条建 Bug
> 2. PM spawn developer，将 Bug 清单和审查报告作为 task prompt 传入
> 3. **developer** 按 `bug-fix-workflow.md` 逐条修复 → push → CI 通过
> 4. PM 通知对应 review 成员复测 → 流转 Bug 状态
> 5. 所有 Blocker/Major 闭环后，S5 方可结项
>
> **越位修复 = 违规**：PM 主 Agent 直接 `replace_in_file` / `write_to_file` 修改业务代码，等同于裁判下场踢球，破坏角色隔离。

### Phase 5：Team 清理 + 立即接棒（MUST）

> **🔴 卡点防线**：PM 收到所有成员完成消息后，**禁止只输出文字而不同时执行工具调用**。必须在同一次回复中完成 `team_delete` + 下一步调度（派发 subagent / 更新 progress.md），否则流程会卡住。

```
Team 清理 + 接棒流程（原子操作，一次回复内完成）：

1. PM 收到所有成员的完成消息（send_message → main）
2. PM 向所有成员发送 shutdown_request
3. PM 收到所有成员的 shutdown_response
4. ⚡ 立即执行以下操作（同一次回复，不可拆分）：
   a. team_delete()
   b. 更新 progress.md（登记阶段完成事件块）
   c. 派发下一阶段 subagent（如 G3 gate-reviewer）
5. 上述 a/b/c 必须在同一次 tool_call batch 中发出
```

**严禁**：收到 shutdown_response 后只回复"收到"或"等待下一步"等文字，而不执行 `team_delete`。这会导致流程卡住，需要用户手动干预。

---

## 4. 消息协议

| 时机 | 发送者 | 消息类型 | 内容 |
|------|--------|---------|------|
| Team 启动 | PM | broadcast | "S5 Team 启动 · 审查范围已分配" |
| 模块审查完成 | 各成员 | message → PM | "模块 X 审查完成 · Blocker=N Major=N · risk_rating=X" |
| 所有成员完成 | PM | broadcast | "S5 并行审查完成 · 开始 consolidation" |
| Consolidation 完成 | PM/指定成员 | broadcast | "一致性检查完成 · 发现 N 个问题" |
| 报告合并完成 | PM | broadcast | "S5 报告已合并 · 风险档位=X · 准备提交" |

---

## 5. 与 S5↔S6 文档并行的协调

> 参见 `rules/00-workflow.md §2.3.1`

S5 Team 审查期间，qa-tester 可能正在并行编写 S6 文档（测试计划/用例/数据设计）。协调规则：

1. **S5 发现接口/数据变更 → PM 通知 qa-tester**：若 S5 审查发现 Blocker 级问题（如接口契约变更、数据模型修改），PM 必须立即 `send_message` 通知正在编写 S6 文档的 qa-tester 同步更新。
2. **S5 结论为 Reject → S6 文档标记"待修订"**：若 S5 最终结论为 Reject（需回退 S3 修改），S6 文档成果全部标记为"待修订"，不得用于 S6 正式执行。
3. **S5 结论为 Pass → S6 文档直接可用**：无需重新编写，S6 直接进入环境部署 + 用例执行阶段。

---

## 6. 各成员 Task Prompt 模板

### review-infra → 已合并到 review-backend

> 以下模板已废弃，基础设施审查现由 `review-backend` 统一负责。

### review-financial → 已合并到 review-backend

> 以下模板已废弃，资金路径审查现由 `review-backend` 统一负责。

### review-auth-customer → 已合并到 review-backend

> 以下模板已废弃，认证+客户审查现由 `review-backend` 统一负责。

### review-backend（新模板）

```
你是 S5 代码审查团队的后端审查员（review-backend）。这是审查优先级最高的角色。

审查范围：全部后端模块（config + util + interceptor + auth + customer + account + deposit + teller）

审查维度（4 个 MUST + 资金专项）：
1. 逻辑正确性：业务规则实现、边界条件、异常路径、余额计算、利息计算、账户状态机、事务一致性
2. 安全性（**最高优先级**）：
   - SQL 注入：所有 DAO/Mapper 使用参数化查询
   - 越权读：查询接口校验客户 ID 归属
   - 越权写：动账接口校验账户归属 + 状态
   - 越权查流水：流水查询校验账户归属
   - 异常信息泄露：错误响应不暴露内部堆栈
3. 性能：BigDecimal 不可变（无 setScale 覆盖）、无浮点运算、事务范围最小化
4. 架构一致性：DDD 四层合规、Domain 层零框架依赖、聚合根无 public setter

重点检查：
- 配置安全：无硬编码凭据、端口与架构文档一致
- 金额字段类型 = BigDecimal（不是 double/float）
- 余额计算 = 不可变模式（new BigDecimal，不修改原值）
- @Transactional 在 Application 层而非 Domain 层
- 每个动账接口有客户 ID / 账户归属校验
- 密码存储 = BCrypt hash（不是明文/MD5/SHA）

输出格式：审查片段 YAML + 资金路径核查结果
```

### review-frontend（新模板）

```
你是 S5 代码审查团队的前端审查员（review-frontend）。

审查范围：corebanking-web 全部前端代码

审查维度（4 个 MUST）：
1. 逻辑正确性：页面交互流程、状态管理、表单校验
2. 安全性：Token 存储安全、XSS 防护、敏感信息脱敏
3. 性能：组件懒加载、API 请求优化、缓存策略
4. 架构一致性：契约一致性、路由守卫、CORS/Proxy 配置

重点检查：
- API 调用路径 = 后端 Controller 路径
- Auth token 存储安全（不是 localStorage）
- 敏感字段（身份证/手机号）脱敏展示
- CORS 配置不允许 `*` 源

输出格式：审查片段 YAML
```

---

## 7. 验收标准

S5 Team 模式交付物必须满足以下标准：

| # | 检查项 | 级别 |
|---|--------|------|
| 1 | 所有成员审查片段已提交 | MUST |
| 2 | 跨模块一致性检查已完成，无 Blocker 级跨模块问题 | MUST |
| 3 | 合并后 S5 报告格式符合 `review-output-guide.md` | MUST |
| 4 | 合并后报告包含统一"风险档位建议"（取各成员最高档） | MUST |
| 5 | 资金路径审查覆盖核心校验（review-backend 专项） | MUST |
| 6 | 端口一致性校验完成（对照架构文档 §5.3） | MUST |
| 7 | Blocker 数 = 0 | MUST |
| 8 | Major 数 = 0（或已整改确认） | MUST |
| 9 | Blocker/Major 已逐条建 Bug | MUST |
| 10 | **所有代码修复由 developer 执行，PM 未越位改代码** | MUST |
| 11 | S5 报告已回写任务评论 | MUST |
| 12 | 若 S5↔S6 文档并行，S5 变更已通知 qa-tester | SHOULD |
| 13 | Team 已清理（`team_delete`） | MUST |

---

## 8. 故障处理

| 故障场景 | 处理方式 |
|---------|----------|
| 某成员发现 Blocker 级跨模块问题 | 立即 `send_message` 通知 PM + 相关成员，暂停受影响模块审查 |
| 成员间对同一问题判定不一致 | PM 裁决，存疑时取更高严重度 |
| S5↔S6 文档并行时 S5 发现接口变更 | PM 立即通知 qa-tester 更新已写文档 |
| 合并后发现遗漏 | 追加审查，遗漏项默认计为 Major |
| Team 成员超时未完成 | PM 评估剩余工作量，决定是否追加成员或切换单 Agent |
