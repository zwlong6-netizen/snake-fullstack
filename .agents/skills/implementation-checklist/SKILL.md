---
name: implementation-checklist
description: "Developer self-check checklist before completing implementation and submitting for code review."
title: developer · 实现自检清单
skill-id: developer.implementation-checklist
owner: developer
scope: project-local
status: Active
version: v1.0.0
date: 2026-05-11
applies-to: [S3, S4, S5, G3]
depends-on:
  - harness-conf/skills/solution-architect/tech-stack-baseline.md
  - harness-conf/skills/solution-architect/ddd-oop-fusion-design.md
  - harness-conf/skills/developer/upstream-gatekeeping-and-ddd-oop-landing.md
  - harness-conf/skills/developer/java-code-commenting-standard.md
---

# developer · 实现自检清单 v1.0.0

> 本清单固化编码阶段的全部教训。**每一条都来自真实踩坑**，不是理论。
>
> 使用方式：S3 收到任务书后逐条过一遍，提交 PR 前再过一遍。**有任一条回答"否"，禁止提交**。

---

## §1.0 动键盘**之前**的零号关卡 · 上游把关（MUST · Blocker 级）

> 详细规范见 `upstream-gatekeeping-and-ddd-oop-landing.md §3–§5`。

### 1.0.1 PRD DDD 建模复核（6 项，任一不通过 → Reject）

- [ ] 限界上下文清单齐全且命名规范
- [ ] 统一语言表覆盖当前任务涉及的所有术语
- [ ] 聚合识别清单明确（聚合根 / 内部实体 / 值对象）
- [ ] 聚合边界合理（一个事务一个聚合根）
- [ ] 每条业务规则标注了"属于哪个聚合根的行为"
- [ ] 跨上下文一致性需求显式标注（强一致 / 最终一致 / 补偿）

### 1.0.2 架构设计 DDD+OOP 落地复核（22 项，任一不通过 → Reject）

| 段落 | 条款 |
|------|------|
| 限界上下文 & 模块映射 | A2.1–A2.3（上下文 → 模块、通信方式） |
| 领域模型设计 | A2.4–A2.10（类图、行为方法、不变式、值对象、仓储接口、领域服务、领域事件） |
| OOP 原则检查 | A2.11–A2.15（SOLID、无 setter、record、无框架依赖、Tell-Don't-Ask） |
| 四层架构合规 | A2.16–A2.20（四层、包结构、DO 隔离、DTO 隔离、Application 无业务逻辑） |
| 设计对齐纪要落盘 | A2.21–A2.22（9 项对齐完成、developer 签字已贴） |

### 1.0.3 反模式信号扫描（一眼识别 → 直接 Reject）

- [ ] 无"聚合根只有字段没有行为"
- [ ] 无 `updateXxx(XxxDTO)` / `updateXxxStatus(id, status)` 风格接口
- [ ] 无"值对象用 Lombok `@Data` 实现"
- [ ] 无仓储接口返回 `List<XxxDO>`
- [ ] 无 Controller 直接调 Mapper
- [ ] 无 Domain 层出现 `@Component` / `@Service` / `@Mapper` 注解
- [ ] 无"业务规则检查写在 `XxxService.xxx()` 里而非聚合根"
- [ ] 无"跨上下文直接 import 上游领域模型类"

### 1.0.4 把关结论

必须按 `upstream-gatekeeping-and-ddd-oop-landing.md §5.1` 模板输出 `Pass / Reject` 结论。

- **Pass**：可进入 §1 动键盘前准备 → §2 编码
- **Reject**：阻塞 S3 启动，问题清单通过 pm 派回 RA / SA

> **硬约束**：§1.0 未 Pass 即开始编码 → G3 按"架构偏离"档位升级处理。

---

## §1 动键盘前（Pre-coding）

### 1.1 契约对齐（Triple-Check 字面量）

对任务涉及的**每一个字面量**在三处核对：

| 字面量类型 | 核对位置 A | 核对位置 B | 核对位置 C |
|-----------|----------|----------|----------|
| 字段长度（如 `VARCHAR(n)`） | DDL 脚本 | 接口设计文档 | 生成器实现 |
| 错误码 | 接口设计 §错误码表 | `BusinessException` 常量 / 枚举 | 单元测试期望值 |
| 时间格式 | 接口设计 | 实体类 `@DateTimeFormat` | 数据库列类型 |
| 枚举集合（如 accountType） | 需求文档 | Service 入口白名单 | 单元测试参数化用例 |

> **触发器**：任一核对位置缺失或不一致 → **停下**，回给 pm / solution-architect，**不得**自行决定。

### 1.2 算法伪代码三问

| 问题 | 典型坑 |
|------|--------|
| **边界在哪**（空值、null、空字符串、长度 0） | `accountId.length() < 15` 检查缺失 → NPE |
| **负数/溢出如何处理** | `Math.abs(Integer.MIN_VALUE) == Integer.MIN_VALUE`（仍为负）→ 取模为负 |
| **同一输入多次调用是否确定** | `hashCode()` 跨 JVM 不保证稳定 → 必须选确定性算法 |

### 1.3 资金/账户路径前置声明

**任务涉及 account / balance / transaction 任一表或字段时**，动键盘前必须列出：

- [ ] 这个方法接受**谁**的 customerId？接受**几个**？
- [ ] 每一次 `SELECT ... FROM account_*` 是否都有 `AND customer_id=?` 授权条件？
- [ ] 流水写入时 `customer_id` 来自**哪个**来源？是否与账户归属一致？
- [ ] 异常响应是否可能把 `ex.getMessage()` / SQL 片段 / 堆栈泄露到客户端？

### 1.4 前后端协作前置声明（MUST）

> **核心原则**：接口契约冻结后，前后端按契约各自实现，任何一方不得擅自变更。

**若本批次含前端页面开发**：
- [ ] 接口契约表（或 OpenAPI YAML）已落盘且版本锁定
- [ ] 本页面涉及的全部 API Operation（Method + Path）已在契约表中定义
- [ ] 开发前已列出"本页面功能点 → API 调用"映射清单

**若本批次含后端 API 开发**：
- [ ] Controller 路径、请求/响应字段名与契约表 100% 一致
- [ ] 接口变更已同步通知前端开发者，并更新契约表版本
- [ ] 新增路由的优先级已确认（长路径必须在短路径之前）

**ID 来源合规声明**：
- [ ] 本批次代码不自行生成/拼接其他领域的业务 ID
- [ ] 如需跨模块获取 ID，通过归属模块 Service/Repository 查询

### 1.5 双通道功能覆盖自检（MUST）

> **根因**：多次出现"用户端做了但柜员端遗漏"或"柜员端做了但用户端遗漏"。

**第一步：从 PRD §2.12 角色-功能矩阵提取双通道功能点**

```markdown
| 功能点 | USER 接口 | TELLER 接口 | 后端 USER | 后端 TELLER | 前端 USER 页 | 前端 TELLER 页 |
|--------|----------|------------|:---------:|:-----------:|:-----------:|:------------:|
| 存款 | POST /deposits | POST /teller/transactions/deposit | ☐ | ☐ | ☐ | ☐ |
| 取款 | POST /withdrawals | POST /teller/transactions/withdraw | ☐ | ☐ | ☐ | ☐ |
| 转账 | POST /transfers | POST /teller/transactions/transfer | ☐ | ☐ | ☐ | ☐ |
| 流水查询 | GET /accounts/{id}/transactions | GET /teller/transactions | ☐ | ☐ | ☐ | ☐ |
```

**第二步：逐项勾选（全部 ✅ 才能进入编码）**

- [ ] 双通道覆盖追踪表已建立
- [ ] 每个**双通道功能点**的 USER 通道和 TELLER 通道**均已列入实现计划**
- [ ] 前端页面清单已覆盖 USER 端和 TELLER 端各自的功能点
- [ ] **特别关注"TELLER 代客四件套"**（存款/取款/转账/流水查询）

---

## §2 编码中（During coding）

### 2.1 Spring 组件规范（硬约束）

| # | 约束 | 违反后果 |
|:-:|------|---------|
| 2.1.1 | 被构造器注入的类**必须**挂 `@Component` / `@Service` / `@Repository` 之一 | `NoSuchBeanDefinitionException` |
| 2.1.2 | 自定义 DataSource 时，`application.yml` 顶层 `spring.datasource.url/username/password` **必须**清理 | 自动配置与手动 Bean 互相覆盖 |

### 2.2 SQL 与数据访问

| # | 约束 | 依据 |
|:-:|------|------|
| 2.2.1 | **100% 参数化查询**，禁止字符串拼接 SQL | `security_rules` / OWASP |
| 2.2.2 | 资金/账户类查询**必须**走统一 helper | M-02 根源 |
| 2.2.3 | `SELECT ... FOR UPDATE` 在 H2 行为与 MySQL 有差异 | 实测 |
| 2.2.4 | 动态表名**必须**通过白名单校验拼接 | `security_rules` |
| 2.2.5 | `ORDER BY` / `GROUP BY` 字段若需动态，**必须**用白名单 `Set.of(...)` 校验 | `security_rules` |
| **2.2.6** | **分页查询默认 `pageSize = 20`，上限 `pageSize ≤ 100`，`pageNo` 从 1 开始** | 安全规则 |

### 2.3 输入校验与错误处理

| # | 约束 | 批次 1 反例 |
|:-:|------|------------|
| 2.3.1 | Service 入口对**枚举语义字段**做**白名单**校验，非法抛 `BusinessException` | `accountType="9"` 通过合法性绿灯开户成功 |
| 2.3.2 | 全局异常处理器响应体**永远不得**出现 `ex.getMessage()` / `ex.getClass().getName()` / 堆栈 / SQL 片段 | M-03 |
| 2.3.3 | 服务端必须 `log.error("<business context>", ex)`（SLF4J 第二参数传 ex） | M-03 |
| 2.3.4 | 业务错误码使用**独立错误码字典**，禁止在代码里新造码 | OPT-03 |

### 2.4 SpringDoc OpenAPI 注解（在线接口文档）

| # | 约束 | 依据 |
|:-:|------|------|
| 2.4.1 | 每个 `@RestController` 类**必须**挂 `@Tag` | SpringDoc OpenAPI 规范 |
| 2.4.2 | 每个接口方法**必须**挂 `@Operation` | 同上 |
| 2.4.3 | DTO 字段**必须**挂 `@Schema` | 同上 |
| 2.4.4 | 路径参数 / Query 参数**必须**挂 `@Parameter` | 同上 |
| 2.4.5 | 生产 Profile 下**必须**关闭 Swagger UI | 同上 |
| 2.4.6 | 启动后验证 `/swagger-ui.html` 可访问 | 同上 |

### 2.5 启动与部署（自测必过）

| # | 约束 |
|:-:|------|
| 2.5.1 | 启动前显式 `export JAVA_HOME=...`，对齐父 POM `java.version` |
| 2.5.2 | 启动前 `lsof` 检查端口；占用必先确认归属再 kill |
| 2.5.3 | 启动等待**同时轮询**成功信号和失败信号 |
| 2.5.4 | 启动后**必做"指纹验证"**：用本次新增/修改的具体特性发起一个真实请求确认生效 |
| 2.5.5 | 出现 `NoClassDefFoundError` / `NoSuchMethodError` 时**先怀疑依赖版本不兼容** |
| 2.5.6 | 引入新依赖时 POM 注释中**必须**写明兼容版本范围 + 引入理由 |
| 2.5.7 | **修改 Controller 接口参数后，必须同步修改调用方** |
| 2.5.8 | **可部署模块的 `pom.xml` 必须显式绑定 `spring-boot-maven-plugin` 的 `repackage` goal** |
| 2.5.9 | **启动全部服务前必须先停止所有旧进程**，逐个确认 PID 死亡 |
| 2.5.10 | **新增/修改接口后，必须同步核对前端调用路径** |
| 2.5.11 | **新增前端页面后，必须列出"功能点 → API 调用"映射表** |

### 2.6 DDD+OOP 落地硬约束

> **详细模板 + 反例 + 正解见 `upstream-gatekeeping-and-ddd-oop-landing.md §6`**。本节仅列要点，不重复详细内容。

| # | 约束 | 违反信号 |
|:-:|------|---------|
| 2.6.1 | 四层包结构按 `tech-stack-baseline.md §2.3` 建立 | 包路径缺少 `domain/` 或 `infrastructure/` |
| 2.6.2 | Domain 层**零框架依赖** | `grep` 在 domain 包中有 spring/mybatis import |
| 2.6.3 | 聚合根**禁止** public setter | `grep "public void set"` 在 model 包有输出 |
| 2.6.4 | 聚合根不变式在构造函数/行为方法内检查 | Application Service 里出现 `if (account.getStatus() == ...)` |
| 2.6.5 | 行为方法用业务动词命名（`debit` / `freeze` / `close`） | 行为方法以 `update` 前缀开头 |
| 2.6.6 | 值对象**必须**用 Java `record` 或不可变 `final` 类 | 值对象出现 `@Setter` / `@Data` |
| 2.6.7 | 仓储接口在 `domain/<context>/repository/`，签名面向领域对象 | Domain 层 Repository 接口返回 `XxxDO` |
| 2.6.8 | 仓储实现在 `infrastructure/persistence/repository/`，走 Converter | Application Service 里 `new XxxDO(...)` |
| 2.6.9 | Application Service **只编排用例**：加载 → 授权 → 调聚合根行为 → 持久化 → 发事件 | Application Service 方法超过 50 行 |
| 2.6.10 | `@Transactional` 挂在 Application Service 方法上，**不在** Domain 层 | Domain 层出现 `@Transactional` |
| 2.6.11 | 领域事件在事务提交前发布（持久化之后） | 事务外发事件 |
| 2.6.12 | DTO 仅在 Interface 层；通过 Assembler 与领域对象转换 | Application Service 返回 DTO |

### 2.7 命名与编码风格

| # | 约束 |
|:-:|------|
| 2.7.1 | 变量/方法 `camelCase`，常量 `UPPER_SNAKE_CASE`，类名 `PascalCase` |
| 2.7.2 | 资金相关金额字段**统一用 `BigDecimal`**，禁止 `double` / `float` |
| 2.7.3 | `BigDecimal` 比较使用 `compareTo`，不使用 `equals`（精度陷阱） |
| 2.7.4 | 时间类型统一使用 `LocalDateTime` / `Instant`，禁止 `java.util.Date` 新增使用 |
| **2.7.5** | **角色相关常量/字符串必须按集中定义（如 `RoleEnum`），禁止魔法字符串散落** |

### 2.8 Java 代码注释规范

> **详细规范见 `java-code-commenting-standard.md` v1.0.0。不写注释 = 拒绝合入。**

| # | 约束 | 违反后果 |
|:-:|------|---------|
| 2.8.1 | 公共接口/类/枚举/主类/Controller/Service **必须**写类级 Javadoc | S5 Blocker |
| 2.8.2 | 所有 public/protected 方法 **必须**写方法级 Javadoc | S5 Blocker |
| 2.8.3 | 资金动账等关键流程 **必须**用行内四步注释 | S5 Major |
| 2.8.4 | 状态机流转/复杂条件分支/金额计算 **必须**写行内注释 | S5 Major |
| 2.8.5 | TODO/FIXME **必须**含归属人、日期、详细描述 | S5 Major |
| 2.8.6 | 禁止写无意义注释、禁止注释与代码逻辑不一致、禁止用注释删除代码 | S5 Major |
| 2.8.7 | 提交前执行 `java-code-commenting-standard.md §8` 自检清单 | S5 Blocker |

---

## §3 测试（Testing，S3 同步 + S4 准出）

### 3.1 测试用例必要条件

| # | 约束 | 批次 1 反例 |
|:-:|------|------------|
| 3.1.1 | 测试数据**必须实测命中目标分支**，禁止"假设分布" | 用 `C%010d` 范围 0~9999 测负 hashCode，实际该区间全为非负 → 测试假绿 |
| 3.1.2 | `@SpringBootTest` 类必须做**数据隔离**（`@Transactional` 回滚 或 `AtomicInteger` 生成独立 id） | 多测试共用 customerId → 唯一约束炸 |
| 3.1.3 | 关键算法的**负数/空值/极值/非法输入**有专项用例 | S4 准出 MUST |
| 3.1.4 | 禁止 `-DskipTests`，禁止 `@Disabled` 无说明提交 | S3 准出 MUST |

### 3.2 资金路径强制测试

> 涉及 account / balance / transaction 的方法，**除正常路径外**必须编写 4 类 `*SecurityTest`。
> **详细模板见 `unit-testing-spec.md §4`**。

| # | 用例类型 | 验收点 |
|:-:|---------|--------|
| 3.2.1 | 越权读 | 查询他人账户返回"客户与账户不匹配"错误码 |
| 3.2.2 | 越权写（转账/存取款打到他人账户） | 拒绝并返回对应错误码，**不得**产生流水 |
| 3.2.3 | 越权查流水 | 查询他人流水返回授权错误 |
| 3.2.4 | 异常信息泄露 | 构造 500 异常，断言响应体 message = 固定文案，不含 SQL / 类名 / 堆栈 |

### 3.3 覆盖率与数量

- 单元测试覆盖率 **≥ 80%**，核心账务模块 **≥ 90%**
- `mvn clean test` BUILD SUCCESS 是**最低门槛**

---

## §4 提交前自检表（必须逐条勾选）

```markdown
## developer 自检表 · <YYYY-MM-DD>

任务：<task-name>
分支：<branch-name>
Commit 预览：<type>(<scope>): <subject> --story=<id>

### 上游把关（§1.0，Blocker 级）
- [ ] 上游把关结论链接已贴到任务书 / PR 描述
- [ ] 结论判定：Pass
- [ ] PRD DDD 建模复核 6 项全过
- [ ] 架构设计 DDD+OOP 落地复核 22 项全过
- [ ] 反模式 8 项扫描全过

### 契约对齐（§1.1）
- [ ] 字段长度三处一致（DDL / 接口设计 / 生成器）
- [ ] 错误码三处一致（接口设计 / 异常常量 / 测试期望）
- [ ] 枚举集合三处一致（需求 / 白名单 / 测试）

### 算法边界（§1.2）
- [ ] 空值 / null / 边界长度已覆盖
- [ ] 负数 / 溢出已处理（禁止直接 `Math.abs`）
- [ ] 确定性已验证

### 代码完工度
- [ ] 所有 Controller 接口均为真实实现，无占位代码
- [ ] 所有 Service 层校验逻辑均有真实业务规则
- [ ] 所有异常处理路径均有 `log.error(msg, ex)`
- [ ] `grep -rn 'TODO\|FIXME\|XXX' src/main/java/` 有命中时 PR 描述列清
- [ ] **常量/配置禁止硬编码**：环境相关值走 `application.yml`；业务常量走枚举

### Java 代码注释规范（§2.8）
- [ ] 所有公共接口/类/Controller/Service/枚举有类级 Javadoc
- [ ] 所有 public/protected 方法有方法级 Javadoc
- [ ] 资金动账等关键流程有行内四步注释
- [ ] TODO/FIXME 含归属人、日期、详细描述
- [ ] 运行注释自检命令并附结果到 PR 描述

### 前后端契约对齐（§1.4）
- [ ] 前端 `api.js` 调用路径与后端 Controller 路径逐字一致
- [ ] 新增前端页面已对照接口契约表确认功能点全覆盖
- [ ] 本批次代码无自行拼接/截取派生业务 ID 的逻辑

### SQL 与安全（§2.2 / §2.3）
- [ ] 所有 SQL 参数化，无字符串拼接
- [ ] 资金/账户查询均走授权 helper
- [ ] 动态表名 / ORDER BY / GROUP BY 走白名单
- [ ] Service 入口枚举字段做白名单校验
- [ ] 全局异常处理器响应体无 `ex.getMessage()` / SQL / 堆栈
- [ ] 服务端 `log.error(msg, ex)` 记录完整上下文

### 在线接口文档（§2.4）
- [ ] 每个 `@RestController` 挂了 `@Tag`
- [ ] 每个接口方法挂了 `@Operation`
- [ ] DTO 字段挂了 `@Schema`
- [ ] 路径/Query 参数挂了 `@Parameter`
- [ ] 生产 Profile 已配置关闭 Swagger UI
- [ ] `/swagger-ui.html` 可访问且内容与设计文档一致

### DDD+OOP 落地（§2.6）
- [ ] 四层包结构已建立
- [ ] Domain 层 grep 无框架 import
- [ ] 聚合根无 public setter
- [ ] 行为方法命名为业务动词
- [ ] 值对象用 record 实现
- [ ] 仓储接口在 Domain 层，签名面向领域对象
- [ ] 仓储实现在 Infrastructure 层，走 Converter
- [ ] Application Service 无业务规则 if-else
- [ ] `@Transactional` 挂在 Application Service 方法上
- [ ] DTO 在 Interface 层

### 启动与部署（§2.5）
- [ ] 启动前已显式 `export JAVA_HOME`
- [ ] 启动前已检查端口占用
- [ ] 已用本次改动的具体特性做"指纹验证"
- [ ] 新增/升级依赖在 POM 注释中写明兼容版本与引入理由
- [ ] 自测结束已优雅停服
- [ ] H2 锁文件已清理

### 测试（§3）
- [ ] 测试数据实测命中目标分支
- [ ] `@SpringBootTest` 有数据隔离
- [ ] 资金路径有 4 类 SecurityTest（若适用）
- [ ] `mvn clean test` BUILD SUCCESS
- [ ] 覆盖率 ≥ 80%（核心模块 ≥ 90%）
- [ ] 无 `-DskipTests`，无未说明的 `@Disabled`

### Git
- [ ] commit message 含 `--story=<ID>` 或 `--bug=<ID>`
- [ ] 分支命名符合 `feature/<story_id>-<slug>` / `bugfix/<bug_id>-<slug>`

### 流程边界
- [ ] 未擅自修改架构/接口设计文档
- [ ] 未顺手修复 Minor 问题（违反最小化修复原则）
- [ ] 未绕开现有授权/安全 helper

结论：□ 申请进入 S4/S5  □ 尚需整改
```
