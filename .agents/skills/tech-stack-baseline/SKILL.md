---
name: tech-stack-baseline
description: "Project technology stack and layered architecture baseline reference for design and implementation."
title: corebanking 技术栈与分层基线
skill-id: solution-architect.tech-stack-baseline
owner: solution-architect
scope: project-local
status: Baseline
version: v1.0.0
date: 2026-05-11
applies-to: [S2, S3, G2, S5, G3]
---

# corebanking · 技术栈与分层基线 v1.0.0

> 本文档是 **项目级 skill**，不是流程 rule。约束的是"**怎么做**"（本项目的技术选型与分层落地），不约束"**必须做什么流程**"。
>
> 与 `harness-conf/rules/*` 的关系：本 skill 通过 **G2 评审点** 与 rules 衔接（`01-stage-entry-exit.md §S2 准出 · 第 3 条`），rules 负责"是否有选型依据"的元约束，本 skill 负责"本项目选型的具体结果"。
>
> 偏离本基线 **不违反 rules**，但必须在 S2 设计文档中显式声明"基线偏离 + 理由"，由 `gate-reviewer` 在 G2 单独审议。

---

## 1. 技术栈基线（MUST）

| 层面 | 选型 | 版本建议 | 依据 |
|------|------|---------|------|
| 后端语言 | Java | 17 LTS（最低 8） | 生态成熟、银行域首选 |
| 后端框架 | Spring Boot | 3.x | 单体应用首选，自动配置内嵌容器 |
| 在线接口文档 | SpringDoc OpenAPI | 2.8.x+ | 接口设计完成后自动生成在线文档；替代已停更的 Springfox |
| 前端框架 | ReactJS | 18.x | PRD §4.1 明确 |
| 前后端通信 | HTTP + RESTful + JSON | — | 见 §3 接口规范 |
| 持久层 ORM | MyBatis | 3.5.x | 接口 + XML 实现分离 |
| 数据库 | H2（内存库） | 2.x | 最小化版本专用；**生产级需重评**（见 §5 偏离条款） |
| 构建工具 | Maven 或 Gradle | — | 由 S2 设计确定；一经选定不得混用 |

> **禁止项**：在本项目未经 G2 重评通过前，**不得**引入以下组件：
> - 消息队列（Kafka / RabbitMQ / RocketMQ）
> - 分布式缓存（Redis / Memcached）
> - **其他 ORM（Hibernate / JPA / Spring Data JDBC / Spring Data JPA）——DAO/Infrastructure 层必须且只能使用 MyBatis，此为项目级硬约束，不可偏离**
> - 非 H2 的持久化数据库（MySQL / PostgreSQL / Oracle）
>
> **JPA/Hibernate 绝对禁令**：本项目 DAO/Infrastructure 层**严禁**使用任何 JPA 相关注解（`@Entity` / `@Table` / `@Column` / `@Id` / `@GeneratedValue`）和接口（`JpaRepository` / `CrudRepository` / `EntityManager`）。所有数据库访问必须且只能通过 MyBatis Mapper（接口 + XML）实现。违反此禁令的代码提交一律 **Reject**。详见 `harness-conf/skills/developer/dao-mybatis-spec.md`。

---

## 2. 分层架构基线（MUST）

> **v1.0.0 升级说明**：从原来的贫血三层（Controller → Service → Dao）升级为 DDD 四层架构（Interface → Application → Domain → Infrastructure），配合 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §3` 落地。
>
> 核心变化：原 Service 层的业务逻辑**下沉到 Domain 层的聚合根和领域服务**，Application 层只保留用例编排。

### 2.1 DDD 四层结构

> 采用扁平业务包组织，四层的**逻辑职责**不变，包路径简化以适应 Spring Boot 单体工程。

```
┌──────────────────────────────────────────────────────────┐
│ Interface 层（用户接口层）                                 │
│  ├── controller/      ← @RestController，RESTful 路由     │
│  ├── controller/dto/  ← 请求/响应 DTO                    │
│  └── interceptor/     ← MVC 拦截器                       │
│  职责：参数校验、调用 Service、封装响应                     │
└────────────────────────┬─────────────────────────────────┘
                         ▼
┌──────────────────────────────────────────────────────────┐
│ Application + Domain 层                                   │
│  ├── service/         ← Service 接口（I 前缀）             │
│  └── service/impl/    ← Service 实现（Impl 后缀）          │
│       ├── 用例编排（Application 职责）                     │
│       ├── 聚合根（充血模型，Domain 职责）                  │
│       ├── 值对象（record，Domain 职责）                    │
│       ├── 领域服务（Domain 职责）                          │
│       └── 领域事件（Domain 职责）                          │
│  职责：用例编排 + 业务规则 + 不变式保护 + 状态流转           │
│  禁止：依赖任何框架（Spring/MyBatis/Hibernate）            │
└────────────────────────┬─────────────────────────────────┘
                         ▼
┌──────────────────────────────────────────────────────────┐
│ Infrastructure 层（基础设施层）                            │
│  ├── dao/mapper/      ← MyBatis Mapper 接口               │
│  ├── dao/do/          ← 数据库映射对象（DO）               │
│  ├── dao/converter/   ← DO ↔ 领域对象 转换器              │
│  ├── dao/config/      ← MyBatis 配置                      │
│  └── exception/       ← 独有异常                          │
│  职责：持久化、技术框架配置                                │
└──────────────────────────────────────────────────────────┘

依赖方向：controller → service → dao
（service 层不依赖任何框架；dao 层实现 service 层的接口）
```

### 2.2 强约束

| # | 约束 | 级别 |
|---|------|:----:|
| L1 | Interface 层**不得**直接调用 Infrastructure 层，必须经 Application 层 | MUST |
| L2 | Application Service **不得**包含业务逻辑（领域规则应委托给聚合根行为方法） | MUST |
| L3 | Domain 层**不得**依赖任何框架（Spring/MyBatis/Hibernate）；Domain 包下禁止出现框架 import | MUST |
| L4 | 仓储接口定义在 Domain 层，实现在 Infrastructure 层；**禁止在 Domain 层直接使用 Mapper** | MUST |
| L5 | 聚合根**禁止**暴露 public setter；状态变更只能通过行为方法 | MUST |
| L6 | 值对象**必须**用 Java `record` 或不可变类实现 | MUST |
| L7 | 跨层传递对象使用 DTO/Assembler；**禁止**将领域对象直接透传到 Interface 层响应 | MUST |
| L8 | DO（数据库映射对象）**禁止**泄露到 Domain 层或 Application 层 | MUST |
| L9 | Mapper 接口方法与 `*Mapper.xml` 中的 `<select>/<insert>/<update>/<delete>` 的 `id` 必须一一对应 | MUST |
| L10 | Controller 层**不得**直接处理数据库异常；由 Application 层转换为业务异常再上抛 | MUST |

### 2.3 包命名规范

> 采用扁平业务包，所有代码位于单一 Spring Boot 工程的 `src/main/java/com/bank/corebanking/` 下。

```
com.bank.corebanking/
├── controller/                    ← MVC 控制器
│   └── AccountController.java
├── controller/dto/                ← 数据传输对象
│   ├── AccountOpenRequest.java
│   └── AccountResponse.java
├── interceptor/                   ← MVC 拦截器
│   └── AuthInterceptor.java
├── service/                       ← Service 接口层
│   └── IAccountService.java       ← 接口以 I 开头
├── service/impl/                  ← Service 实现层
│   └── AccountServiceImpl.java    ← 实现以 Impl 结尾
├── dao/                           ← 数据访问层
│   ├── config/
│   │   └── AccountMyBatisConfig.java
│   ├── mapper/
│   │   └── AccountMapper.java
│   ├── do/
│   │   └── AccountDO.java
│   └── converter/
│       └── AccountConverter.java
├── exception/                     ← 独有异常
│   └── AccountException.java
└── util/                          ← 独有工具
    └── AccountUtil.java
```

---

## 3. 接口规范基线（MUST）

### 3.1 RESTful 风格

| 操作 | HTTP 方法 | URL 示例 |
|------|:--------:|---------|
| 查询列表 | `GET` | `/api/v1/accounts` |
| 查询单条 | `GET` | `/api/v1/accounts/{accountNo}` |
| 创建 | `POST` | `/api/v1/accounts` |
| 更新 | `PUT` / `PATCH` | `/api/v1/accounts/{accountNo}` |
| 删除 | `DELETE` | `/api/v1/accounts/{accountNo}` |

- URL 统一前缀 `/api/v1/`，资源名使用**复数名词**；
- **禁止**在 URL 中使用动词（如 `/getAccount`、`/doTransfer`）；
- 版本号在 URL 中显式体现（`v1`/`v2`）。

### 3.2 统一响应报文

所有接口（含异常）响应必须是 JSON，且遵循以下结构：

```json
{
  "code": "0",
  "message": "success",
  "data": { /* 业务数据 */ },
  "traceId": "<请求链路 ID>"
}
```

| 字段 | 类型 | 约束 |
|------|-----|------|
| `code` | string | `"0"` = 成功；其他 = 业务错误码，**禁止**使用 HTTP 状态码做业务错误码 |
| `message` | string | 错误提示，对用户友好；不泄露堆栈/SQL |
| `data` | object / array / null | 成功时载荷；失败时为 `null` |
| `traceId` | string | 全链路追踪 ID，便于排障 |

### 3.3 HTTP 状态码约定

- `200`：业务成功（`code="0"`）或可预期的业务失败（`code!="0"`）；
- `400`：请求参数格式错误（非业务语义错误）；
- `401` / `403`：鉴权失败；
- `500`：服务器未捕获异常（应极力避免）。

---

## 4. 目录结构基线（SHOULD）

建议后端工程根结构（Spring Boot 单体）：

```
corebanking/
├── src/main/java/com/bank/corebanking/
│   ├── controller/
│   │   └── dto/
│   ├── interceptor/
│   ├── service/
│   │   └── impl/
│   ├── dao/
│   │   ├── config/
│   │   ├── converter/
│   │   ├── do/
│   │   └── mapper/
│   ├── exception/
│   └── util/
├── src/main/resources/
│   ├── mapper/              ← MyBatis XML
│   ├── db/                  ← 建表语句（DDL）
│   ├── application.yml
│   └── logback-spring.xml
└── pom.xml
```

前端工程结构不在本 skill 约束范围内，由 S2 设计文档单独定义。

---

## 5. 偏离条款（Deviation Policy）

### 5.1 允许偏离的场景

- PRD 迭代到正式版，最小化版本的"内存数据库 H2"**必须**升级为持久化数据库（MySQL / PostgreSQL）；
- 性能压测出现瓶颈，需引入缓存或异步处理；
- 安全合规审计要求更换组件版本。

### 5.2 偏离流程（强制）

1. `solution-architect` 在 **S2 设计文档**中新增"**§X 基线偏离声明**"段落，逐条列出：
   - 偏离项（对应本 skill 的第几节第几条）
   - 偏离后的选型
   - 偏离理由（性能/安全/合规/业务）
   - 影响范围评估
2. `gate-reviewer` 在 **G2 评审**时将"基线偏离"作为**独立检查项**审议；
3. 经 G2 `Pass` 或 `Conditional Pass` 后，偏离生效；
4. 偏离内容在 `docs/status/progress.md §5 变更与回退记录` 留痕。

### 5.3 禁止偏离的场景

以下情况任何阶段都**不得偏离**，必须维持基线：

- Interface → Application → Domain → Infrastructure 四层分离（§2.1）
- Domain 层不依赖任何框架（§2.2 L3）
- 聚合根禁止 public setter（§2.2 L5）
- 统一响应报文结构（§3.2）
- RESTful 风格 URL（§3.1）
- **DAO/Infrastructure 层必须且只能使用 MyBatis（§1 持久层 ORM 选型），严禁引入 JPA / Hibernate / Spring Data JDBC / Spring Data JPA**

---

## 6. 生效时点与验证点

| 阶段 | 生效内容 | 验证角色 |
|------|---------|---------|
| S2 | `solution-architect` 在设计文档中声明"遵循基线 v1.0.0"或"基线偏离 + 理由" | `gate-reviewer`（G2） |
| S3 | `developer` 的代码结构、包命名、接口响应格式须与本基线一致 | `code-reviewer`（S5） |
| G3 | "架构一致性"检查项以本基线作为比对依据 | `gate-reviewer`（G3） |
