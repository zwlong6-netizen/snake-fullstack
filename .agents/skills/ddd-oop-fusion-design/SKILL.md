---
name: ddd-oop-fusion-design
description: "Guide DDD and OOP fusion domain modeling, aggregates, bounded contexts, and architecture design (S2/G2)."
title: DDD+OOP 融合设计 · 架构师 Skill
skill-id: solution-architect.ddd-oop-fusion-design
owner: solution-architect
scope: project-local
status: Baseline
version: v1.0.0
date: 2026-05-11
applies-to: [S2, G2, S3, S5, G3]
depends-on:
  - harness-conf/skills/solution-architect/tech-stack-baseline.md
  - harness-conf/rules/02-deliverables.md
---

# DDD+OOP 融合设计 · 架构师 Skill v1.0.0

> **适用角色**：`solution-architect`（周瑜）
> **前置条件**：G1 已通过，PRD 中包含轻量 DDD 建模结论（限界上下文 / 统一语言 / 聚合识别）
> **产出位置**：架构设计文档中的 DDD+OOP 专门章节，作为 S2 交付物的核心骨架
> **核心原则**：DDD 提供战略和战术的"做什么"，OOP 提供落地的"怎么写"；两者融合，让领域模型既有业务语义又有工程品质
>
> **v1.0.0 修订（单体视角）**：以 Spring Boot 单体工程为背景，保留 DDD 四层架构与战术概念，去掉微服务特定内容（ACL、Saga/TCC、跨服务通信）。包结构采用扁平业务包。

---

## 1. 为什么要做 DDD+OOP 融合？

| 不做融合 | 做了融合 |
|---------|---------|
| DDD 停在概念层，聚合根仍是贫血的数据类 | 聚合根是真正的 OOP 对象——封装状态、暴露行为、不变式自保 |
| Service 层堆积所有逻辑，成了"上帝类" | 应用层只编排用例，业务逻辑内聚在领域对象中 |
| 值对象只是叫法，实际仍是 mutable 的 POJO | 值对象用 Java `record` 实现，编译器级不可变 |
| Repository 接口和实现混在一起，测试要起 DB | Domain 层只依赖 Repository 接口（DIP），Infrastructure 层可替换 |
| 跨聚合逻辑散落在 Service 的 if-else 里 | 领域事件解耦，新增监听方不改发布方（OCP） |
| 状态校验散落在 Controller/Service 各层 | 聚合根内部自校验，非法状态不可构造（Tell, Don't Ask） |

---

## 2. DDD 战术模式 ↔ OOD 原则 映射表

架构师在设计领域模型时，必须为每个 DDD 战术模式明确其对应的 OOD 原则，确保代码落地有据可依。

| DDD 战术模式 | OOD 原则 | 落地要点 | 反模式（禁止） |
|-------------|---------|---------|-------------|
| **聚合根（Aggregate Root）** | SRP + 封装 | 一个聚合根只有一个变更原因；状态变更只能通过行为方法，禁止外部 `setStatus()` | 贫血模型：聚合根只有 getter/setter，逻辑全在 Service |
| **值对象（Value Object）** | 不可变性 + OCP | 用 Java `record` 实现；通过工厂方法扩展（如 `Balance.of("100.00")`），不修改已有代码 | mutable 的 POJO 当值对象 |
| **实体（Entity）** | 标识相等性 | 用 `equals/hashCode` 基于业务标识（非自增 ID）；生命周期依附于聚合根 | 实体脱离聚合根独立存在 |
| **领域服务（Domain Service）** | SRP + 无状态 | 不属于任何实体/值对象的跨聚合业务逻辑；纯函数式，不持有状态 | 领域服务承担本属于聚合根的行为 |
| **仓储接口（Repository Interface）** | DIP | Domain 层定义接口，Infrastructure 层实现；领域层不依赖任何持久化框架 | Domain 层直接 import MyBatis/Hibernate |
| **仓储实现（Repository Impl）** | ISP + 适配器 | Infrastructure 层实现 Domain 层接口；DO ↔ Domain Object 转换在此完成 | Repository 实现泄露到 Domain 层 |
| **领域事件（Domain Event）** | OCP + 观察者模式 | 聚合根发布事件，新增监听方不改发布方；事件是不可变 record | 在 Service 层用 if-else 处理所有副作用 |
| **工厂（Factory）** | SRP + Tell Don't Ask | 复杂对象的创建逻辑封装；保证构造出来的对象始终满足不变式 | 构造函数允许创建非法状态的对象 |

### SOLID 在 DDD 中的具体应用

| 原则 | 在 DDD 架构中的体现 | 检查方法 |
|------|-------------------|---------|
| **S** — 单一职责 | 每个聚合根只有一个变更原因；每个 Application Service 方法只编排一个用例 | 聚合根的方法是否都和同一业务概念相关？Application Service 方法是否超过 30 行？ |
| **O** — 开闭原则 | 新增业务规则通过策略模式/领域事件扩展，不修改已有聚合根代码 | 新增一种账户类型时，是否需要修改 Account 类的 `close()` 方法？ |
| **L** — 里氏替换 | Repository 接口的任何实现（MyBatis/JPA/内存）都能正确工作 | 替换 Repository 实现为 InMemory 版本，领域逻辑是否仍正确？ |
| **I** — 接口隔离 | Repository 接口只暴露聚合根需要的持久化方法，不照搬 Mapper 的全部 CRUD | Repository 接口是否有 `findAll()` / `deleteById()` 等聚合根不需要的方法？ |
| **D** — 依赖倒置 | Domain 层只依赖自己定义的接口（Repository / EventPublisher）；Infrastructure 实现这些接口 | Domain 包下是否有 import MyBatis / Hibernate / Spring 的语句？ |

---

## 3. DDD 四层架构（MUST）

### 3.1 分层结构

> 替代原 `tech-stack-baseline.md §2.1` 的三层结构。DDD 四层是本项目 S2 架构设计的**基线**，不得退化为三层贫血模式。
> 采用扁平业务包组织，四层的**逻辑职责**保留，包路径简化。

```
┌──────────────────────────────────────────────────────────────┐
│ Interface 层（用户接口层）                                     │
│  ├── controller/    ← @RestController，RESTful 路由           │
│  ├── controller/dto/ ← 请求/响应 DTO                         │
│  └── assembler/     ← DTO ↔ 领域对象 转换器                   │
│  职责：参数校验、调用 ApplicationService、封装响应              │
│  禁止：包含任何业务逻辑                                        │
└──────────────────────┬───────────────────────────────────────┘
                       ▼
┌──────────────────────────────────────────────────────────────┐
│ Application + Domain 层                                       │
│  ├── service/              ← ApplicationService 接口（I 前缀） │
│  │   ├── account/                                           │
│  │   │   └── IAccountService.java                            │
│  │   ├── customer/                                          │
│  │   │   └── ICustomerService.java                           │
│  │   └── transaction/                                       │
│  │       └── ITransactionService.java                        │
│  └── service/impl/         ← ApplicationService 实现 + Domain │
│      ├── account/           ← service.{业务域名}.impl/        │
│      │   ├── AccountServiceImpl.java                         │
│      │   ├── Account.java         ← 聚合根（充血模型）        │
│      │   ├── Balance.java         ← 值对象（record）          │
│      │   └── AccountDomainService.java  ← 领域服务            │
│      ├── customer/                                           │
│      │   ├── CustomerServiceImpl.java                        │
│      │   ├── Customer.java                                   │
│      │   └── CustomerName.java                               │
│      └── transaction/                                        │
│          ├── TransactionServiceImpl.java                     │
│          ├── Transaction.java                                │
│          └── TxType.java                                     │
│  职责：用例编排 + 业务规则 + 不变式保护 + 状态流转              │
│  禁止：依赖任何框架（Spring/MyBatis/Hibernate）               │
└──────────────────────┬───────────────────────────────────────┘
                       ▼
┌──────────────────────────────────────────────────────────────┐
│ Infrastructure 层（基础设施层）                                │
│  ├── dao/mapper/    ← MyBatis Mapper 接口                     │
│  ├── dao/do/        ← 数据库映射对象（DO）                    │
│  ├── dao/converter/ ← DO ↔ 领域对象 转换器                    │
│  └── dao/config/    ← MyBatis / Spring 配置                  │
│  职责：持久化、技术框架配置                                    │
│  禁止：包含业务逻辑                                           │
└──────────────────────────────────────────────────────────────┘
```

### 3.2 依赖规则（MUST）

```
依赖方向：Interface → Application → Domain ← Infrastructure

规则：
1. Domain 层不依赖任何其他层（纯 POJO，无 Spring/MyBatis 注解）
2. Infrastructure 层依赖 Domain 层（实现 Domain 层的接口）
3. Application 层依赖 Domain 层（调用领域对象和仓储接口）
4. Interface 层依赖 Application 层（调用应用服务）
5. 禁止反向依赖（如 Domain 依赖 Infrastructure）
6. 禁止跨层依赖（如 Interface 直接依赖 Infrastructure）
```

### 3.3 包命名规范

> 采用按业务域组织的扁平包结构，DDD 战术概念保留，包路径按业务域拆分。
> **命名规则**：`service.{业务域名}` 下放 `I` 开头的接口类；`service.{业务域名}.impl` 下放对应的实现类及领域模型。

```
com.bank.corebanking/
├── controller/                    ← MVC 控制器（@RestController）
│   └── AccountController.java
├── controller/dto/                ← 数据传输对象
│   ├── AccountOpenRequest.java
│   └── AccountResponse.java
├── interceptor/                   ← MVC 拦截器
│   └── AuthInterceptor.java
├── service/                       ← Service 接口层（按业务域分包）
│   ├── account/
│   │   └── IAccountService.java       ← 接口以 I 开头，放在 service.{业务域名}/ 下
│   ├── customer/
│   │   └── ICustomerService.java
│   └── transaction/
│       └── ITransactionService.java
├── service/impl/                  ← Service 实现层（按业务域分包）
│   ├── account/                       ← service.{业务域名}.impl/
│   │   ├── AccountServiceImpl.java    ← 实现以 Impl 结尾
│   │   ├── Account.java               ← 聚合根（充血模型）
│   │   ├── Balance.java               ← 值对象（record）
│   │   ├── AccountDomainService.java  ← 领域服务
│   │   └── AccountFrozenEvent.java    ← 领域事件
│   ├── customer/
│   │   ├── CustomerServiceImpl.java
│   │   ├── Customer.java
│   │   └── CustomerName.java
│   └── transaction/
│       ├── TransactionServiceImpl.java
│       ├── Transaction.java
│       └── TxType.java
├── dao/                           ← 数据访问层
│   ├── config/
│   │   └── AccountMyBatisConfig.java  ← MyBatis 配置
│   ├── mapper/
│   │   └── AccountMapper.java     ← MyBatis Mapper
│   ├── do/
│   │   └── AccountDO.java         ← 数据库映射对象
│   └── converter/
│       └── AccountConverter.java  ← AccountDO ↔ Account
├── exception/                     ← 独有异常
│   └── AccountException.java
└── util/                          ← 独有工具
    └── AccountUtil.java
```

### 3.4 与原三层架构的映射

| 原三层 | DDD 四层 | 变化说明 |
|--------|---------|---------|
| Controller | Interface 层 controller/ | 无本质变化，DTO 改名到 controller/dto/ |
| Service（接口+实现） | **拆分** → Application 层 + Domain 层 | 原来的 `*ServiceImpl` 中的业务逻辑**下沉到 Domain 层的聚合根和领域服务**；Application 层只保留用例编排 |
| Dao（Mapper） | Infrastructure 层 dao/ | Mapper 不变；新增 DO 对象和 Converter |
| Entity | **拆分** → Domain 层（service/impl/ 中）+ Infrastructure 层 dao/do/ | 原 Entity 是贫血数据类 → 改为**充血的领域对象**；DO 是纯粹的数据库映射 |
| DTO | Interface 层 controller/dto/ | 无本质变化 |
| —（新增） | Domain 层 repository/（接口） | 新增：领域层定义仓储接口 |
| —（新增） | Domain 层 event/ | 新增：领域事件 |
| —（新增） | Interface 层 assembler/ | 新增：DTO ↔ 领域对象转换 |

### 3.5 MVC 三层物理包结构与 MyBatis 实现规范（MUST）

> 本项目的 Spring Boot 单体工程必须采用 **MVC 三层物理包结构**作为代码组织的基线。DDD 四层的逻辑职责（Interface / Application / Domain / Infrastructure）在物理包中映射为 `controller / service / dao` 三层目录，严禁退化为其他组织形式。

#### 3.5.1 物理包结构强制规范

> **包命名规则**：`service.{业务域名}` 下放置 `I` 开头的接口类；`service.{业务域名}.impl` 下放置对应的实现类及该业务域的领域模型。

```
com.bank.corebanking/
├── controller/                    ← MVC 的 C 层（Interface 层物理落地）
│   └── AccountController.java
├── controller/dto/                ← 请求/响应 DTO
│   ├── AccountOpenRequest.java
│   └── AccountResponse.java
├── service/                       ← Service 接口层（按业务域分包）
│   ├── account/
│   │   └── IAccountService.java       ← 接口以 I 前缀命名，必须放在 service.{业务域名}/ 下
│   ├── customer/
│   │   └── ICustomerService.java
│   └── transaction/
│       └── ITransactionService.java
├── service/impl/                  ← Service 实现层（按业务域分包）
│   ├── account/                       ← service.{业务域名}.impl/
│   │   ├── AccountServiceImpl.java    ← 实现以 Impl 结尾，必须放在 service.{业务域名}.impl/ 下
│   │   ├── Account.java               ← 聚合根（充血模型，Domain 层）
│   │   ├── Balance.java               ← 值对象（record）
│   │   └── AccountDomainService.java  ← 领域服务
│   ├── customer/
│   │   ├── CustomerServiceImpl.java
│   │   ├── Customer.java
│   │   └── CustomerName.java
│   └── transaction/
│       ├── TransactionServiceImpl.java
│       ├── Transaction.java
│       └── TxType.java
├── dao/                           ← 数据访问层（Infrastructure 层物理落地）
│   ├── AccountMapper.java         ← MyBatis Mapper 接口，必须放在 dao/ 下
│   ├── AccountDO.java             ← 数据库映射对象（DO）
│   └── converter/
│       └── AccountConverter.java  ← DO ↔ 领域对象 转换器
└── resources/
    └── mapper/
        └── AccountMapper.xml      ← MyBatis SQL 映射文件，必须放在 resources/mapper/ 下
```

**硬性约束（MUST）**：
1. **`controller/` 目录**：只能放置 `@RestController` 类及其 DTO，禁止包含业务逻辑。
2. **`service/` 目录**：只能放置 Service 接口（`I` 前缀），**必须按业务域拆分为子包**（如 `service/account/`、`service/customer/`），禁止直接放在 `service/` 根目录。
3. **`service/impl/` 目录**：只能放置 Service 实现类（`Impl` 后缀）和领域模型（聚合根、值对象、领域服务、领域事件、仓储接口），**必须按业务域拆分为子包**（如 `service/impl/account/`、`service/impl/customer/`）。
4. **`dao/` 目录**：只能放置 MyBatis Mapper 接口、DO 对象和 Converter，禁止包含业务逻辑。
5. **`resources/mapper/` 目录**：所有 MyBatis SQL 必须写在 XML 映射文件中，放在 `resources/mapper/` 下，禁止在 Mapper 接口中使用注解写 SQL。

#### 3.5.2 Service 层接口与实现分离规范

| 项目 | 规范 | 反例（禁止） |
|------|------|-------------|
| 接口位置 | `service/account/IAccountService.java` | `service/IAccountService.java`（未按业务域分包） |
| 接口命名 | 以 `I` 开头，如 `IAccountService` | `AccountService`（无 I 前缀） |
| 实现位置 | `service/impl/account/AccountServiceImpl.java` | `service/impl/AccountServiceImpl.java`（未按业务域分包） |
| 实现命名 | 以 `Impl` 结尾，如 `AccountServiceImpl` | `AccountService`（Impl 与接口混淆） |
| 注入规则 | 其他层通过接口注入，禁止注入实现类 | `@Autowired AccountServiceImpl` |

#### 3.5.3 MyBatis 实现强制规范

**Mapper 接口规范**：
- Mapper 接口必须放在 `dao/` 目录下，命名规则：`XxxMapper.java`
- Mapper 接口中**禁止使用 `@Select` / `@Insert` / `@Update` / `@Delete` 等注解写 SQL**
- Mapper 接口只定义方法签名，SQL 逻辑全部放到 XML 中

**Mapper XML 规范**：
- XML 文件必须放在 `src/main/resources/mapper/` 目录下
- XML 命名空间必须与 Mapper 接口全限定名一致
- XML 文件名建议与 Mapper 接口同名，如 `AccountMapper.xml`

```java
// dao/AccountMapper.java
public interface AccountMapper {
    AccountDO selectById(String accountId);
    int insert(AccountDO accountDO);
    int update(AccountDO accountDO);
}
```

```xml
<!-- resources/mapper/AccountMapper.xml -->
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE mapper PUBLIC "-//mybatis.org//DTD Mapper 3.0//EN" "http://mybatis.org/dtd/mybatis-3-mapper.dtd">
<mapper namespace="com.bank.corebanking.dao.AccountMapper">
    <select id="selectById" resultType="com.bank.corebanking.dao.AccountDO">
        SELECT * FROM account WHERE account_id = #{accountId}
    </select>
    
    <insert id="insert">
        INSERT INTO account (account_id, customer_id, status, balance)
        VALUES (#{accountId}, #{customerId}, #{status}, #{balance})
    </insert>
</mapper>
```

**MyBatis 配置**：
- 在 `application.yml` 中配置 MyBatis 的 mapper-locations：`classpath:mapper/*.xml`
- Mapper 接口扫描通过 `@MapperScan("com.bank.corebanking.dao")` 完成

```yaml
# application.yml
mybatis:
  mapper-locations: classpath:mapper/*.xml
  type-aliases-package: com.bank.corebanking.dao
```

#### 3.5.4 MVC 三层与 DDD 四层的映射关系

| MVC 物理层 | DDD 逻辑层 | 职责 | 存放内容 |
|-----------|-----------|------|---------|
| `controller/` | Interface 层 | 接收请求、参数校验、封装响应 | `@RestController`, DTO |
| `service/` | Application 层（接口） | 定义用例编排契约 | `IxxxService` 接口 |
| `service/impl/` | Application 层（实现）+ Domain 层 | 用例编排 + 业务规则 | `*ServiceImpl`, 聚合根, 值对象, 领域服务, 仓储接口 |
| `dao/` | Infrastructure 层 | 持久化、框架配置 | Mapper 接口, DO, Converter |
| `resources/mapper/` | Infrastructure 层 | SQL 映射 | MyBatis XML |

---

## 4. DDD+OOP 融合设计五步法

> 在 S2 架构设计阶段，`solution-architect` 必须按以下五步完成领域模型设计。
> 前三步以 PRD 的 DDD 建模结论为输入，后两步是架构师的独有职责。

### 第一步：消化 PRD 的 DDD 建模结论

**输入**：PRD 中的限界上下文清单、统一语言表、聚合识别清单、上下文映射图、跨聚合一致性需求表。

**操作**：

1. 逐条核对 PRD 的限界上下文是否可映射为独立包——如果不能（如两个上下文共享同一张表），需与 `requirement-analyst` 协商是否合并。
2. 逐条核对统一语言表中的术语，确认每个术语的英文命名在代码中唯一（避免 `Account` 既指领域对象又指 DTO 的歧义——通过包路径隔离）。
3. 逐条核对聚合识别清单，确认每个聚合根的标识字段、状态机、跨聚合引用。

**产出**：`PRD DDD 建模结论确认表`（纳入架构设计文档附录）。

### 第二步：设计充血领域模型（DDD 战术 + OOD 原则）

**目标**：将 PRD 中的聚合识别清单落地为可编码的领域模型。

**操作**：

1. **为每个聚合根设计类**：
   - 属性：标识字段 + 值对象 + 实体列表
   - 行为方法：从状态机和业务规则推导，每个方法必须保护不变式
   - 禁止：public setter、暴露内部集合的可变引用

2. **为每个值对象设计 record**：
   - 用 Java `record` 实现（不可变、编译器生成 equals/hashCode/toString）
   - 内置校验逻辑（如 `Balance` 不允许负数）
   - 如需扩展行为，用静态工厂方法

3. **为每个领域事件设计 record**：
   - 不可变，携带发生时间 + 聚合根 ID + 业务数据
   - 命名规则：`<聚合根><过去分词>Event`（如 `AccountFrozenEvent`）

4. **为每个跨聚合逻辑识别领域服务**：
   - 只放"不属于任何实体/值对象"的逻辑
   - 无状态，纯函数式
   - 命名规则：`<业务概念>DomainService`

5. **为每个聚合根定义仓储接口**：
   - 只暴露聚合根需要的操作（通常：findById / save / nextId）
   - 禁止暴露 `findAll()` / `deleteById()` 等聚合根不需要的方法（ISP）

**产出**：`领域模型类图`（Mermaid classDiagram）+ `聚合根行为清单表`。

#### 聚合根设计模板

```java
/**
 * 聚合根：Account
 * 不变式：
 *   1. NORMAL 状态可冻结、可销户（余额为零时）
 *   2. FROZEN 状态可解冻，不可直接销户
 *   3. CLOSED 状态不可变更
 *   4. 余额变动只通过 debit/credit，不可直接 set
 */
public class Account {

    // ===== 标识 + 值对象（私有，外部不可直接改） =====
    private final String accountId;        // 全局唯一标识
    private String customerId;             // 跨聚合引用（只存 ID）
    private AccountStatus status;          // 值对象
    private Balance balance;               // 值对象（不可变）
    private List<DomainEvent> events;      // 领域事件

    // ===== 构造函数（保证初始状态合法） =====
    private Account(String accountId, String customerId) {
        this.accountId = Objects.requireNonNull(accountId);
        this.customerId = Objects.requireNonNull(customerId);
        this.status = AccountStatus.NORMAL;
        this.balance = Balance.ZERO;
        this.events = new ArrayList<>();
    }

    public static Account create(String accountId, String customerId) {
        Account account = new Account(accountId, customerId);
        account.events.add(new AccountOpenedEvent(accountId, customerId));
        return account;
    }

    // ===== 行为方法（不是 setter！每条都保护不变式） =====

    public void freeze() {
        if (status == AccountStatus.CLOSED) {
            throw new BusinessException(ACCOUNT_ALREADY_CLOSED);
        }
        if (status == AccountStatus.FROZEN) {
            return; // 幂等
        }
        this.status = AccountStatus.FROZEN;
        this.events.add(new AccountFrozenEvent(this.accountId));
    }

    public void unfreeze() {
        if (status != AccountStatus.FROZEN) {
            throw new BusinessException(ACCOUNT_NOT_FROZEN);
        }
        this.status = AccountStatus.NORMAL;
        this.events.add(new AccountUnfrozenEvent(this.accountId));
    }

    public void close() {
        if (status == AccountStatus.CLOSED) {
            throw new BusinessException(ACCOUNT_ALREADY_CLOSED);
        }
        if (status == AccountStatus.FROZEN) {
            throw new BusinessException(ACCOUNT_FROZEN_CANNOT_CLOSE);
        }
        if (!balance.isZero()) {
            throw new BusinessException(ACCOUNT_BALANCE_NOT_ZERO);
        }
        this.status = AccountStatus.CLOSED;
        this.events.add(new AccountClosedEvent(this.accountId));
    }

    public void debit(Money amount) {
        if (status != AccountStatus.NORMAL) {
            throw new BusinessException(ACCOUNT_STATUS_ABNORMAL);
        }
        this.balance = this.balance.subtract(amount);
        this.events.add(new BalanceChangedEvent(accountId, amount, "DEBIT"));
    }

    // ===== 只读访问（不暴露可变引用） =====

    public String getAccountId() { return accountId; }
    public String getCustomerId() { return customerId; }
    public AccountStatus getStatus() { return status; }
    public Balance getBalance() { return balance; }
    public List<DomainEvent> getEvents() { return Collections.unmodifiableList(events); }
    public void clearEvents() { events.clear(); }
}
```

#### 值对象设计模板

```java
/**
 * 值对象：Balance
 * 不变式：金额不可为负
 */
public record Balance(BigDecimal amount) {

    public static final Balance ZERO = new Balance(BigDecimal.ZERO);

    public Balance {
        Objects.requireNonNull(amount, "金额不可为 null");
        if (amount.compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessException(BALANCE_CANNOT_BE_NEGATIVE);
        }
    }

    public Balance subtract(Money money) {
        BigDecimal newAmount = this.amount.subtract(money.amount());
        return new Balance(newAmount);  // 返回新实例，不修改自身（不可变）
    }

    public Balance add(Money money) {
        return new Balance(this.amount.add(money.amount()));
    }

    public boolean isZero() {
        return this.amount.compareTo(BigDecimal.ZERO) == 0;
    }
}
```

### 第三步：设计 Application 层用例编排

**目标**：为每个用户流程设计应用服务方法，明确事务边界和权限检查。

**操作**：

1. 从 PRD 的功能需求列表 + 用户流程，识别用例（Use Case）。
2. 每个用例对应一个 Application Service 方法。
3. 方法体结构固定为**四步**：

```
1. 加载聚合根（通过 Repository）
2. 调用聚合根的行为方法（业务逻辑在 Domain 层，不在此）
3. 持久化聚合根（通过 Repository）
4. 发布领域事件（如有）
```

4. 标注事务边界（`@Transactional` 挂在 Application Service 方法上）。

**产出**：`用例清单表` + `Application Service 方法签名表`。

#### Application Service 模板

```java
@Service
public class AccountApplicationService {

    private final AccountRepository accountRepository;
    private final DomainEventPublisher eventPublisher;

    // ===== 用例：冻结账户 =====
    @Transactional
    public void freezeAccount(String accountId) {
        // 1. 加载聚合根
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new BusinessException(ACCOUNT_NOT_FOUND));

        // 2. 调用聚合根行为（业务逻辑在 Account.freeze() 中）
        account.freeze();

        // 3. 持久化
        accountRepository.save(account);

        // 4. 发布领域事件
        account.getEvents().forEach(eventPublisher::publish);
        account.clearEvents();
    }
}
```

### 第四步：设计 Infrastructure 层实现

**目标**：为 Domain 层的仓储接口设计具体的持久化实现，确保 Domain 层不依赖任何框架。

> **🔴 持久层硬约束（MUST）**：DAO/Infrastructure 层**必须且只能**使用 MyBatis（接口 + XML）实现持久化，**严禁**使用 JPA / Hibernate / Spring Data JDBC / Spring Data JPA。禁止使用 `@Entity` / `@Table` / `@Column` / `JpaRepository` / `CrudRepository` 等 JPA 相关注解和接口。违反此约束的设计文档一律打回。详见 `harness-conf/skills/developer/dao-mybatis-spec.md` 和 `harness-conf/skills/solution-architect/tech-stack-baseline.md §1 禁止项`。

**操作**：

1. 为每个 Repository 接口创建 MyBatis 实现类。
2. 设计 DO（Data Object）——纯数据库映射对象，与领域对象隔离。
3. 设计 Converter——DO ↔ Domain Object 的双向转换，**只允许在 Infrastructure 层做**。
4. 确保领域对象不暴露数据库字段（如 `created_at` / `updated_at` / `is_deleted`）。

**产出**：`仓储实现清单表`（接口 → 实现类 → Mapper → DO → 转换器）。

#### Repository 实现模板

```java
// ===== Domain 层：仓储接口（无任何框架注解） =====
public interface AccountRepository {
    Optional<Account> findById(String accountId);
    void save(Account account);
    String nextId();
}

// ===== Infrastructure 层：MyBatis 实现 =====
@Repository
public class MyBatisAccountRepository implements AccountRepository {

    private final AccountMapper accountMapper;

    @Override
    public Optional<Account> findById(String accountId) {
        AccountDO accountDO = accountMapper.selectById(accountId);
        return Optional.ofNullable(accountDO)
                .map(AccountConverter::toDomain);
    }

    @Override
    public void save(Account account) {
        AccountDO accountDO = AccountConverter.toDO(account);
        accountMapper.insertOrUpdate(accountDO);
    }

    @Override
    public String nextId() {
        // ID 生成逻辑
    }
}
```

### 第五步：设计跨聚合协作方案

**目标**：基于 PRD 的跨聚合一致性需求表，为每个跨聚合依赖选择合适的协作模式。

**操作**：

1. 逐条审查 PRD 的跨聚合一致性需求表。
2. 根据一致性级别选择方案：

| 一致性级别 | 方案 | 适用场景 | 代码模式 |
|-----------|------|---------|---------|
| **强一致** | 同事务 | 同一个聚合根下的实体 | `@Transactional` + 同一 Repository |
| **强一致** | 本地事务（同库） | 同一限界上下文内的不同聚合根 | `@Transactional` + 多个 Repository |
| **最终一致** | 领域事件 + 异步 | 同一应用内跨限界上下文 | Application Service 发布事件 → `@EventListener` 处理 |

3. 跨限界上下文的模型隔离通过**内部包边界**实现：下游包不直接 import 上游的 `model/` 类，而是通过 Application Service 接口或 DTO 交互。

**产出**：`跨聚合协作方案表`。

---

## 5. DDD+OOP 章节嵌入架构设计文档的规范

> 以下为架构设计文档中**必须**包含的 DDD+OOP 章节，位于"架构概览"之后、"数据模型"之前。
> 该章节是架构设计文档的**核心骨架**，后续的模块划分、接口设计、数据模型都以此为锚点。

### 5.1 架构设计文档章节：限界上下文落地

```markdown
## N. 限界上下文落地（DDD+OOP）

### N.1 PRD 限界上下文 → 包映射表

| PRD 限界上下文 | 包路径 | 领域模型核心类 | 持久化策略 | 与 PRD 差异说明 |
|--------------|-----------|-------------|-----------|--------------|
| AccountContext | com.bank.corebanking.account/ | Account（聚合根） | 同库单表 | — |
| ... | ... | ... | ... | ... |

### N.2 上下文映射落地

（Mermaid graph，在 PRD 映射图基础上标注：调用方式 / 数据格式 / 包边界）
```

### 5.2 架构设计文档章节：领域模型设计

```markdown
## M. 领域模型设计（DDD+OOP）

### M.1 领域模型类图

（Mermaid classDiagram，标注每个类的 DDD 类型：<<AggregateRoot>> / <<Entity>> / <<ValueObject>> / <<DomainService>> / <<Repository>>）

### M.2 聚合根行为清单

| 聚合根 | 行为方法 | 保护的不变式 | 触发的领域事件 | 对应的 PRD 功能 |
|--------|---------|-------------|-------------|---------------|
| Account | freeze() | CLOSED 不可冻结 | AccountFrozenEvent | 冻结账户 |
| Account | close() | FROZEN 不可销户 / 余额非零不可销户 | AccountClosedEvent | 销户 |
| ... | ... | ... | ... | ... |

### M.3 值对象设计清单

| 值对象 | 类型 | 不可变实现 | 内置校验 | 静态工厂方法 |
|--------|------|-----------|---------|-------------|
| Balance | record | ✅ BigDecimal 不可变 | 金额不可为负 | Balance.of("100.00") |
| AccountStatus | enum | ✅ enum 天然不可变 | — | — |
| ... | ... | ... | ... | ... |

### M.4 仓储接口设计清单

| 聚合根 | 仓储接口 | 方法签名 | 实现层 | 备注 |
|--------|---------|---------|--------|------|
| Account | AccountRepository | findById / save / nextId | MyBatisAccountRepository | 不暴露 findAll / deleteById |
| ... | ... | ... | ... | ... |

### M.5 领域服务设计清单

| 领域服务 | 职责 | 所属上下文 | 跨聚合引用 | 无状态保证 |
|---------|------|-----------|-----------|-----------|
| ... | ... | ... | ... | ✅ |
```

### 5.3 架构设计文档章节：OOP 原则检查

```markdown
## P. OOP 原则检查

| 原则 | 检查项 | 通过 | 证据 |
|------|--------|:----:|------|
| SRP | 每个聚合根只有一个变更原因 | ✅ | Account 的所有方法都与账户生命周期相关 |
| OCP | 新增业务规则不需要修改已有聚合根 | ✅ | 新增账户类型通过策略模式扩展 |
| LSP | Repository 实现可替换（MyBatis → InMemory） | ✅ | Domain 层不依赖任何持久化框架 |
| ISP | Repository 接口只暴露聚合根需要的操作 | ✅ | AccountRepository 无 findAll / deleteById |
| DIP | Domain 层不依赖 Infrastructure 层 | ✅ | domain/ 包下无 Spring/MyBatis import |
| 封装 | 聚合根无 public setter，状态变更只通过行为方法 | ✅ | Account 无 setStatus / setBalance |
| 不可变 | 值对象用 record 实现 | ✅ | Balance / AccountStatus 均为 record |
| Tell Don't Ask | 外部不查询状态再决策，由聚合根内部决策 | ✅ | freeze() 内部判断状态，外部不写 if (status == NORMAL) |
```

---

## 6. 建模检查清单（S2 准出前自检 + G2 评审时使用）

> 以下清单供 `solution-architect` 在 S2 准出前自查，也供 `gate-reviewer` 在 G2 评审时参考。

### 6.1 DDD 战术完整性

- [ ] **限界上下文映射**：每个 PRD 限界上下文是否都有对应的包路径？
- [ ] **聚合根完整性**：每个 PRD 聚合识别清单中的聚合根是否都有领域模型类设计？
- [ ] **聚合根行为**：每个聚合根的行为方法是否覆盖了 PRD 中的全部业务规则（而非暴露 setter）？
- [ ] **不变式保护**：每个聚合根是否在行为方法中显式保护了不变式（而非靠外部 Service 判断）？
- [ ] **值对象不可变**：所有值对象是否都用 `record` 或不可变类实现？
- [ ] **仓储接口纯净**：仓储接口是否只暴露聚合根需要的操作（无多余 CRUD）？
- [ ] **领域服务归属**：领域服务是否只包含"不属于任何实体/值对象"的逻辑？
- [ ] **领域事件覆盖**：PRD 中标注的跨聚合一致性需求是否都有对应的领域事件？

### 6.2 OOP 原则合规

- [ ] **SRP**：是否有"上帝 Service"（方法数 > 10 或行数 > 300）？如有，应拆分。
- [ ] **OCP**：新增一种业务规则时，是否需要修改已有聚合根代码？如果是，应引入策略模式。
- [ ] **DIP**：Domain 包下是否有 `import org.springframework.*` / `import org.apache.ibatis.*` 等框架依赖？如有，应改为 Domain 层定义接口。
- [ ] **封装**：聚合根是否有 `public` 的 setter 方法？如有，应改为行为方法。
- [ ] **不可变**：值对象是否有可变字段？如有，应改为 `record`。
- [ ] **Tell Don't Ask**：Application Service 中是否有 `if (account.getStatus() == NORMAL)` 之类的判断？如有，应下沉到聚合根行为方法中。

### 6.3 四层架构合规

- [ ] **依赖方向**：Domain → Infrastructure 的依赖是否存在？如有，应改为 DIP。
- [ ] **跨层调用**：Interface 层是否直接调用了 Infrastructure 层？如有，应经 Application 层。
- [ ] **职责边界**：Application Service 中是否包含业务逻辑？如有，应下沉到 Domain 层。
- [ ] **DO 隔离**：DO（Data Object）是否泄露到 Domain 层或 Application 层？如有，应在 Infrastructure 层完成转换。
- [ ] **DTO 隔离**：领域对象是否直接暴露到 Interface 层响应？如有，应通过 Assembler 转为 DTO。

---

## 7. 常见陷阱

| 陷阱 | 表现 | 正确做法 |
|------|------|---------|
| **伪充血模型** | 聚合根有 `freeze()` 方法，但内部只是 `this.status = status`，不变式检查仍在 Service | 不变式检查必须在聚合根内部，Service 只做编排 |
| **值对象当 Entity** | 给值对象加了业务标识字段 | 值对象无标识，由属性定义相等性；有标识的是实体 |
| **领域服务万能** | 所有跨聚合逻辑都放在领域服务，聚合根仍是贫血的 | 先看逻辑是否属于某个聚合根；只有"不属于任何一个"的才放领域服务 |
| **Repository 暴露 DO** | `AccountRepository.findById()` 返回 `AccountDO` | Repository 接口在 Domain 层，返回领域对象；DO 转换在 Infrastructure 层 |
| **过度设计领域事件** | 每个行为都发事件，包括不需要跨聚合监听的 | 只为"有跨聚合订阅者"的场景设计事件 |
| **DDD 退化为三层** | 四层架构的 Application 层变成原 Service 层，Domain 层只剩数据类 | Application 层只编排用例，业务逻辑在 Domain 层的聚合根行为方法中 |

---

## 8. 与上游（PRD）和下游（开发/测试）的契约

| DDD+OOP 产出 | requirement-analyst 如何使用 | developer 如何使用 | code-reviewer / qa-tester 如何使用 |
|-------------|---------------------------|-------------------|-----------------------------------|
| 限界上下文 → 包映射表 | 确认 PRD 上下文与技术包的对应关系 | S3 按包组织代码结构 | G3 评审"架构一致性"的依据 |
| 聚合根行为清单 | 确认 PRD 业务规则是否全部覆盖 | S3 实现聚合根的行为方法 | S5 评审聚合根是否保护不变式 |
| 值对象设计清单 | 确认 PRD 术语的代码落地 | S3 用 record 实现值对象 | S5 评审值对象是否不可变 |
| 仓储接口设计清单 | — | S3 Infrastructure 层实现仓储接口 | S5 评审 DIP 是否合规 |
| 领域事件清单 | 确认跨聚合一致性需求的技术落地 | S3 实现事件发布/订阅 | S6 一致性测试用例的依据 |
| OOP 原则检查表 | — | S3 编码时的设计约束 | S5 评审的检查清单 |
| 四层架构包结构 | — | S3 创建包结构的脚手架 | G3 评审"代码结构与架构设计一致"的依据 |

---

## 9. 与其他 Skill 的衔接

| Skill | 衔接点 |
|-------|--------|
| PRD 轻量 DDD 建模产出 | 本 skill 的 §4 第一步直接消费其产出；如有分歧需回 PRD 修订 |
| `solution-architect/tech-stack-baseline.md` | 本 skill 的 §3（四层架构）**替代**其 §2.1（三层结构）；其余条款不变 |
| `solution-architect/design-handoff-to-developer.md` | 对齐清单须包含仓储接口签名；事务边界须标注 `@Transactional` 挂在 Application 层哪条方法 |
| `developer/implementation-checklist.md` | 新增：聚合根行为方法 vs setter 自检、值对象 record 自检、DIP 自检（domain 包下无框架 import） |

---

*本 Skill 由 `solution-architect`（周瑜）于 2026-05-11 落盘。核心思想：DDD 提供战略和战术的"做什么"，OOP 提供落地的"怎么写"。五步法——消化 PRD 建模结论 → 充血领域模型 → 用例编排 → 仓储实现 → 跨聚合协作——是架构师将业务语义转化为工程品质的必经之路。*
