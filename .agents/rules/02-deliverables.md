# 02 · 交付物规范

本规则约束各阶段交付物的**路径、命名、格式与必备段落**。未按本规范存放或命名的文件，在门禁评审中一律视为"不存在"。

---

## 通用约定

- 所有文档使用 **UTF-8 + Markdown**；图表用 Mermaid / PlantUML 源码 + 渲染图并存。
- 文件名使用 `kebab-case`（短横线分隔），禁止空格与中文文件名。
- 版本号使用语义化：`v<major>.<minor>`（例如 `v0.1`、`v1.0`）。
- 所有文档首部必须包含 Front Matter：

```markdown
---
title: <文档标题>
stage: S1 | G1 | S2 | G2 | S3 | S4 | S5 | G3 | S6 | G4
version: v0.1
author: <role-name>
date: YYYY-MM-DD
status: Draft | ReadyForGate | GatePassed | GateSkipped | Done
---
```

> `stage` 枚举与 `00-workflow.md` 的 11 阶段流程严格对应；`GateSkipped` 仅限 G3 低风险档位使用，且必须在 `docs/status/progress.md` 留痕（复核人 + 依据）。

### 跨文档字面量单一真源（MUST）⭐ 本节为"字面量核查"**单一真源**

> 本条款为 **硬约束**，任一文档违反即视为"不一致"，`gate-reviewer` 在对应门禁一律判 Reject。
> **单一真源说明**：本节列出的 5 类字面量（错误码 / 字段长度 / 时间格式 / 枚举取值 / ID 生成规则）+ 其核查职责分工为全工程唯一权威来源；其他规则文件涉及"字面量契约对齐核查"时只做**引用**（如 `01-stage-entry-exit.md §S3 准入`、`03-role-mapping.md §2.7 pm MUST`），不得独立罗列 5 类清单。新增字面量类型（如币种精度）必须先改本节。

以下字面量在整个项目中**必须单一真源**，多文档引用时只能链接回单一真源文件，不得各自独立定义：

| 字面量类型 | 单一真源文件 | 引用方式 |
|-----------|-------------|---------|
| **业务错误码** | `docs/design/registry/error-codes.md`（由 `solution-architect` 维护） | 其他文档通过"参见 error-codes.md#CODE-XXXX"引用，禁止复制错误码描述 |
| **字段长度/类型/格式**（字段级 schema） | `docs/design/<feature>-data-model-v<x.y>.md` 的字段定义章节 | PRD / 接口契约 / 代码注释以此为唯一来源 |
| **时间格式**（yyyyMMdd / ISO8601 / Unix timestamp） | `docs/design/<feature>-architecture-v<x.y>.md` §技术选型 | 全链路统一 |
| **枚举取值集合**（账户类型、状态码、币种等） | `docs/design/<feature>-data-model-v<x.y>.md` §枚举清单 | 代码中的 enum / 常量类必须与此一致 |
| **ID 生成规则**（前缀 / 长度 / 时间段 / 序号位数） | `docs/design/<feature>-architecture-v<x.y>.md` §ID 生成 ADR | DDL 中字段长度必须与此匹配 |

**验证责任**：
- `pm` 在 S3 派发任务书前，必须执行"字面量契约对齐核查"（详见 `01-stage-entry-exit.md §S3 准入`）。
- `gate-reviewer` 在 G2 评审时，必须抽查至少 3 类字面量的单一真源引用链是否闭合。
- 发现多处定义且不一致 → **回退到 S1/S2 修订单一真源**，不得由下游角色"就地对齐"。

---

## 目录总览

```
docs/
├── requirements/          # S1 产出
│   ├── <feature>-prd-v<x.y>.md
│   └── risk-register.md
├── design/                # S2 产出
│   ├── <feature>-architecture-v<x.y>.md
│   ├── <feature>-api-contract-v<x.y>.md
│   ├── <feature>-data-model-v<x.y>.md
│   └── registry/          # S2 建立，跨迭代复用 —— 单一真源文件目录
│       ├── error-codes.md           # 业务错误码单一真源，由 solution-architect 维护
│       ├── literal-contracts.md     # 可选：5 类字面量的统一索引（见 §跨文档字面量单一真源）
│       └── adr/                     # 架构决策记录（Architecture Decision Records）
│           └── ADR-<编号>-<主题>.md
├── reviews/               # 评审类文档（按角色子目录）
│   ├── gate/              # 门禁评审报告
│   │   ├── G1-<阶段简述>-<date>.md
│   │   ├── G2-<阶段简述>-<date>.md
│   │   ├── G3-<阶段简述>-<date>.md
│   │   └── G4-<阶段简述>-<date>.md
│   └── code/              # 代码评审报告
│       └── S5-code-review-<date>.md
├── testing/               # S4/S6 产出
│   ├── <feature>-unit-test-report-<date>.md
│   ├── <feature>-test-summary-<date>.md      # S6 POC 模式唯一必需交付物
│   ├── <feature>-contract-check-<date>.md     # S5 准入 · 前后端契约校验报告（SHOULD · POC 可跳过）
│   ├── <feature>-env-deploy-<date>.md         # S6 准入 · 测试环境部署报告
│   ├── <feature>-deploy-report-<date>.md      # S6 准出 · 本地部署报告
│   │
│   │ # ---- 以下为非 POC 模式交付物，POC 阶段不需要 ----
│   ├── <feature>-test-plan-v<x.y>.md          # 非 POC：测试计划
│   ├── <feature>-test-cases-v<x.y>.md         # 非 POC：测试用例集
│   ├── <feature>-contract-check-runtime-<date>.md  # 非 POC：契约动态校验报告
│   ├── <feature>-e2e-test-report-<date>.md     # 非 POC：E2E 全链路测试报告
│   ├── <feature>-init-test-data-<date>.sql     # 初始化测试数据
│   └── <feature>-init-test-data-readme-<date>.md  # 非 POC：初始化测试数据说明
├── postmortem/            # 事故复盘产出 —— 由 pm 产出
│   └── postmortem-<yyyy-mm-dd>-<short-title>.md
│       # 触发条件：门禁重试 ≥ 2 次 / G4 后回滚 / 迭代内 Blocker ≥ 3 / 4 类硬停闸外的 User 打断
│       # 详见 03-role-mapping.md §2.7 pm MUST · 事故复盘主责 与 skills/pm/postmortem-template.md
└── status/
    └── progress.md        # pm 维护的整体进度（append-only）

harness-conf/
└── conversation-logs/     # 对话重建产出 —— 由 pm 产出
    └── rebuild-<yyyy-mm-dd>.md
        # 触发条件：主 Agent 被 Compact / 新会话接手 / User 请求对齐上下文 / 跨天恢复
        # 详见 03-role-mapping.md §2.7 pm MUST · 对话重建执行 与 skills/pm/conversation-rebuild-when-and-how.md

app/                       # S3 产出
```

> **3 类跨迭代目录说明**：
> - `docs/design/registry/`：由 `solution-architect` 在 S2 首次建立；错误码 / ADR / 字面量索引属**跨迭代长期资产**，不随单 feature 消亡。
> - `docs/postmortem/`：由 `pm` 产出，触发 → 强制归档；单独立目录便于按时间线横向追溯。
> - `harness-conf/conversation-logs/`：由 `pm` 产出；与 `rules/` / `skills/` 同级，不混入 `docs/`（后者是业务交付，前者是主 Agent 自我维护）。

---

## S1 · 需求分析 交付物

### 1.1 PRD

- **路径**：`docs/requirements/<feature>-prd-v<x.y>.md`
- **必备段落**（缺一不可）：
  1. 项目概述（背景、目标、用户）
  2. **限界上下文与统一语言**（MUST·轻量 DDD）：包含限界上下文清单（职责 + 边界声明）、上下文映射图（Mermaid，标注 U/D / INT / SW）、统一语言表（按上下文分组，标注跨上下文同名异义术语）。
  3. **聚合识别与状态机**（MUST·轻量 DDD）：包含聚合识别清单（聚合根 / 标识 / 聚合内实体 / 值对象 / 状态机 / 跨聚合引用）、每个有状态机的聚合根的 Mermaid stateDiagram、跨聚合一致性需求表（源聚合 / 目标聚合 / 一致性要求 / 触发场景 / 架构建议）。
  4. 功能需求（核心功能 + 详细描述 + 用户流程；每条功能须标注所属限界上下文）
  5. 非功能需求（性能、安全、可用性，每项须量化或显式标注"不适用"）
  6. 技术规格（技术栈、系统架构轮廓、第三方集成）
  7. 优先级与责任矩阵（P0/P1/P2 + Owner）
  8. 交付与验收（里程碑、时间线、验收标准）
  9. 风险评估
  10. `@open-question` 列表（允许为空）
  11. **字段级 schema 摘要**（MUST）：核心业务实体（账户、交易、客户等）的字段清单，至少包含"字段名 / 类型 / 长度 / 必填 / 约束 / 示例"6 列。此处为 PRD 摘要级，单一真源仍在数据模型文档，但 PRD 必须先对齐一次。
  12. **错误码清单**（MUST）：按业务场景列出错误码（至少覆盖：参数校验、鉴权、业务规则、资源冲突、系统异常 5 类），字段含"错误码 / 触发场景 / 用户可见提示 / 是否可重试"。错误码编号规则在此处定义，单一真源文件 `docs/design/registry/error-codes.md` 由 `solution-architect` 在 S2 建立后，PRD 改为链接引用。
  13. **状态机图**（MUST，若业务对象有状态流转）：使用 Mermaid stateDiagram 绘制核心实体（账户、交易、订单等）的状态转移图，标出非法转移路径。
  14. **角色-功能矩阵**（MUST）：PRD 必须在"功能需求"章节后附带《角色-功能矩阵》（Role-Feature Matrix）。列：系统所有角色（USER, TELLER, ADMIN 等）；行：每个模块的原子功能点。每个单元格标注：`支持` / `不支持` / `后续版本`。不支持必须在备注栏说明原因。**矩阵存在未标注的空白单元格 -> G1 门禁必须 Reject**。

### 1.2 风险登记表

- **路径**：`docs/requirements/risk-register.md`
- **表格字段**：风险项 · 影响级别（高/中/低）· 概率 · 应对策略 · 责任人

---

## S2 · 架构/功能设计 交付物

### 2.1 架构设计文档

- **路径**：`docs/design/<feature>-architecture-v<x.y>.md`
- **必备段落**：
  1. 架构概览（含架构图）
  2. **限界上下文落地**（MUST·DDD+OOP）：包含 PRD 限界上下文 → 包结构映射表、上下文映射落地图（标注通信方式 / 数据格式 / 适配器位置 / 内部接口）。详细规范参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §5.1`。
  3. **领域模型设计**（MUST·DDD+OOP）：包含领域模型类图（Mermaid classDiagram，标注 DDD 类型）、聚合根行为清单（行为方法 / 不变式 / 领域事件 / PRD 功能追溯）、值对象设计清单（record / 不可变 / 内置校验）、仓储接口设计清单、领域服务设计清单。详细规范参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §5.2`。
  4. **OOP 原则检查**（MUST·DDD+OOP）：SOLID 六项逐条检查表 + 封装 / 不可变 / Tell Don't Ask 三项检查。详细规范参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §5.3`。
  5. 模块划分（每个模块的职责、边界、依赖；**必须与限界上下文映射表一致**）
  6. 技术选型与依据
  7. 关键流程时序图
  8. 非功能需求落实方案（性能/安全/可扩展）
  9. 风险与应对
  10. **需求追溯矩阵**（PRD 需求编号 ↔ 设计模块）
  11. **关键算法与边界声明**（MUST，若设计涉及自研算法/哈希/分片/ID 生成等）：每个算法必须显式写明
     - 输入空间（类型 / 范围 / 空值处理）
     - 输出空间（取值域 / 精度）
     - 边界行为（溢出 / 越界 / 异常输入的预期返回）
     - 伪代码示例必须在边界处加注释（例："此处用 `& 0x7FFFFFFF` 避免 `Math.abs(Integer.MIN_VALUE)` 溢出"）
  12. **框架时序陷阱声明**（MUST，若方案涉及 Spring 事务管理器/AOP 链路等复杂组装）：必须声明本项目采用的配置方案，不得只给"大概思路"。

### 2.2 接口契约文档

- **路径**：`docs/design/<feature>-api-contract-v<x.y>.md`
- **必备段落**：接口列表 · 字段定义 · 类型 · 约束 · 错误码 · 示例请求/响应

### 2.3 数据模型文档

- **路径**：`docs/design/<feature>-data-model-v<x.y>.md`
- **必备段落**：实体关系图 · 表/集合定义 · 索引策略 · 一致性级别

---

## G1 / G2 / G3 / G4 · 门禁评审报告

- **路径**：
  - `docs/reviews/gate/G1-<阶段简述>-<date>.md`
  - `docs/reviews/gate/G2-<阶段简述>-<date>.md`
  - `docs/reviews/gate/G3-<阶段简述>-<date>.md`（高/中风险档位必产；低档免审时以 `progress.md` 登记条目替代）
  - `docs/reviews/gate/G4-<阶段简述>-<date>.md`（发布准入，**双签强制**：`gate-reviewer` + `pm`）
- **格式**：必须遵循 `harness-conf/skills/gate-reviewer/gate-report-template.md` 定义的固定模板（front-matter + 逐项检查表 + 综合评分 + 风险评估 + 最终决定 + 同步评论体）。
- **Pass / Conditional Pass / Reject 必须明示**，不接受含糊结论；G3 低风险档位可产出 `GateSkipped`，但必须在 `progress.md` 登记复核人与依据。

---

## S3 · 功能开发 交付物

### 3.1 源代码

- **路径**：由项目结构规定（通常为 `app/` 等）。
- **强约束**：
  - 目录结构须与 §2.1 的模块划分保持一致；
  - Maven 依赖版本通过 `pom.xml` 锁定（parent POM 管理版本号）；
  - 遵循项目 Java 代码规范（DDD 四层 + OOP 原则 + `java-code-commenting-standard.md`）。

### 3.2 开发自测报告

- **路径**：`docs/testing/<feature>-dev-selftest-<date>.md`
- **内容**：覆盖的主要路径、已知未覆盖路径、本地运行的验证步骤。

---

## S4 · 单元测试 交付物

### 4.1 测试代码

- **路径**：`src/test/java/<package>/...`（按模块对应 `src/test/java/.../<Module>Test.java`）。
- **强约束**：
  - 使用 JUnit 5 + `@SpringBootTest`（与项目测试框架一致）；
  - **禁止使用任何 mock 技术**（2026-05-05 新增 · 根因：IdGenerator 被 mock 绕过导致 DDL 长度溢出上线）：所有测试必须调用真实接口，禁止 Mockito `@Mock` / `when()` / `@InjectMocks` / `Mockito.mock()`；外部依赖用嵌入式替代（H2 替代 MySQL）而非 mock；详见 `unit-testing-spec.md §2`；
- 金额/精度敏感方法须有零值、空值、极值、溢出边界专项用例；
- 核心工具类（IdGenerator / 加密等）须有独立测试类，覆盖格式/长度/边界/并发。

### 4.2 单元测试报告

- **路径**：`docs/testing/<feature>-unit-test-report-<date>.md`
- **必备段落**：
  - 用例总数 / 通过 / 失败 / 跳过
  - 覆盖率（按模块 + 总体）
  - 未覆盖代码块清单（文件:行号）
  - 跳过用例说明（若有）

---

## S5 · 代码 Review 交付物

### 5.1 代码评审报告

- **路径**：`docs/reviews/code-review-<feature>-<date>.md`
- **必备段落**：
  1. 评审范围（文件清单 + commit 范围）
  2. 问题清单（按 Blocker / Major / Minor / Suggestion 分级）
  3. 安全问题专项（参照 `security_rules`）
  4. 整改要求与负责人
  5. 评审结论（`Pass` / `需整改` / `打回`）

> `code-reviewer` 和 `pm` 均严格只读，**不得直接修改代码**；所有整改由 `developer` 执行。PM 的职责是建 Bug + 派单给 developer，而非亲自下场改代码。

### 5.2 前后端契约校验报告（MUST · 2026-05-05 新增）

> 根因：前后端契约不一致占部署后缺陷 60%+，但 S5 准入无契约校验产出物要求，问题全部堆积到 S6 E2E 甚至部署后才暴露。本交付物在 S5 准入前强制"代码 vs 文档"静态比对。

- **路径**：`docs/testing/<feature>-contract-check-<date>.md`
- **必备段落**（缺一不可）：
  1. **校验范围**：前端文件清单（`api.js` / `request.js` / 常量文件 / 页面组件）+ 后端文件清单（Controller / DTO / enum / Filter / Interceptor）+ 契约文档版本（`api-contract-v<x.y>.md`）
  2. **6 维度逐项比对结果表**（每项含：前端实际值 / 后端实际值 / 契约定义值 / 是否一致 / 不一致时的回退目标阶段 S2 或 S3）：
     - ① API 路径一致性
     - ② 请求参数一致性（参数名/类型/格式）
     - ③ 响应体结构一致性（含 ApiResponse 包装层级）
     - ④ 枚举取值一致性
     - ⑤ 错误码映射一致性
     - ⑥ Token/Header 透传一致性
  3. **不一致项清单**（含回退阶段标记 + 真源归属判断）
  4. **结论**：Pass / Fail（二选一，含糊结论一律视为 Fail）
- **Front Matter `stage`**：`S5`

---

## S6 · 功能测试 交付物

### 6.1 测试总结报告

- **路径**：`docs/testing/<feature>-test-summary-<date>.md`
- **必备段落**：
  - 执行情况（执行率/通过率）
  - 缺陷统计（按 P0/P1/P2）
  - 遗留问题与风险
  - 是否建议发布的结论

> **POC 精简**（2026-05-07 更新 · 根因：POC 演示效率优先，测试计划/用例集/安全用例设计/E2E 报告/初始化测试数据在 POC 阶段非必要）：
> - 以下交付物在 POC 模式下**不需要产出**：测试计划、测试用例集、安全用例设计、E2E 测试报告、契约动态校验报告、初始化测试数据、初始化测试数据说明文档。
> - POC 模式下 S6 仅需产出：测试总结报告 + 测试环境部署报告（若 H2 为常驻则可复用已有报告）。
> - 完整交付物列表保留在下方作为非 POC 模式参考。
>
> **POC 精简下的门禁 MUST 降级清单（2026-05-12 新增）**：
> 以下检查项在 POC 模式下从 MUST 降级为 SHOULD 或记录即可，不满足时不触发 Reject：
> - 并发控制实现（乐观锁 / 悲观锁 / 分布式锁）
> - JaCoCo 覆盖率报告物理存在
> - Domain 层充血模型（允许贫血模型）
> - DTO Bean Validation 注解完整
> - 前端表单校验完备性
> - 代码 push 到仓库（本地代码即可）
> - commit ↔ 需求关联
> - DDD+OOP 落地合规（允许架构偏差）
> - 回归影响分析
> - 不可回滚操作方案
> - 性能基线比对
> - CI 最新运行为绿（本地构建通过即可）
> - 缺陷闭环完整（记录即可）
> - G4 发布相关全部项（发布计划 / 回滚 / 数据迁移 / 监控 / 值守等）
>
> 详见 `04-gate-policy.md §1 POC 精简下的 MUST 降级` 和 `01-stage-entry-exit.md` 各阶段 POC 精简调整列。

<details>
<summary>📦 非 POC 模式完整交付物（点击展开）</summary>

### 6.2 测试计划（非 POC）

- **路径**：`docs/testing/<feature>-test-plan-v<x.y>.md`
- **必备段落**：测试范围 · 测试策略 · 环境 · 进度安排 · 风险

### 6.3 测试用例集（非 POC）

- **路径**：`docs/testing/<feature>-test-cases-v<x.y>.md`
- **字段**：用例 ID · 前置条件 · 输入 · 步骤 · 预期结果 · 优先级 · 追溯的需求编号

### 6.4 端到端（E2E）全链路测试报告（非 POC · 2026-05-05 新增）

- **路径**：`docs/testing/<feature>-e2e-test-report-<date>.md`
- **必备段落**：测试环境拓扑 / E2E 链路执行结果 / 前后端集成专项验证 / 缺陷清单 / 结论

### 6.5 前后端契约动态校验报告（非 POC · 2026-05-05 新增）

- **路径**：`docs/testing/<feature>-contract-check-runtime-<date>.md`
- **必备段落**：测试环境拓扑 / 4 项动态校验结果表 / 不一致项清单 / 结论

### 6.6 初始化测试数据（非 POC · 2026-05-05 新增）

- **路径**：`docs/testing/<feature>-init-test-data-<date>.sql`（或 `.json` 格式）
- **数据覆盖要求**：测试账户 / 测试客户 / 账户数据 / 交易流水 / 依赖关系正确

### 6.7 初始化测试数据说明文档（非 POC · 2026-05-05 新增）

- **路径**：`docs/testing/<feature>-init-test-data-readme-<date>.md`
- **必备段落**：数据概述 / 数据结构说明 / 导入顺序 / 导入命令 / 已知限制 / 数据清理命令

</details>

---

## 进度台账（pm 维护）

- **路径**：`docs/status/progress.md`
- **内容**：每个阶段的状态（`NotStarted` / `InProgress` / `ReadyForGate` / `GatePassed` / `GateSkipped` / `GateReject` / `Done`）及时间戳；门禁结论记录（含 G3 档位判定与复核人、G4 双签人）；变更/回退记录。
