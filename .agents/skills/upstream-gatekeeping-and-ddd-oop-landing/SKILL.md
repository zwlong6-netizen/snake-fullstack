---
name: upstream-gatekeeping-and-ddd-oop-landing
description: "Upstream design feasibility gatekeeping and DDD/OOP implementation landing checklist."
title: 开发 · 上游把关 + DDD+OOP 落地 Skill
skill-id: developer.upstream-gatekeeping-and-ddd-oop-landing
owner: developer
scope: project-local
status: Active
version: v1.0.0
date: 2026-05-11
applies-to: [S3, S5, G3]
depends-on:
  - harness-conf/skills/solution-architect/ddd-oop-fusion-design.md
  - harness-conf/skills/solution-architect/tech-stack-baseline.md
  - harness-conf/skills/solution-architect/design-handoff-to-developer.md
  - harness-conf/skills/developer/implementation-checklist.md
  - harness-conf/rules/01-stage-entry-exit.md
  - harness-conf/rules/02-deliverables.md
  - harness-conf/rules/03-role-mapping.md
---

# 开发 · 上游把关 + DDD+OOP 落地 · v1.0.0

> **适用角色**：`developer`
> **前置条件**：已收到 S3 任务书 + S2 架构设计文档 + S2 设计对齐纪要；PRD 已通过 G1；架构设计已通过 G2
> **产出**：把关结论（Pass / Reject+问题清单）→ 上游消化完才进 S3 动键盘
> **核心原则**：**开发不是下游的顺从执行者，而是"可落地性"的最后一道把关者**

---

## §1 为什么开发必须做上游把关？

| 不把关的后果 | 把关之后的收益 |
|-------------|---------------|
| PRD 统一语言/聚合划分不清晰 → S3 编码时每个字段都要猜含义 | 上游消化完再动手，字段语义有据可查 |
| 架构设计是贫血三层套 DDD 壳 → 编码照抄就是反模式落地 | S2 未通过 DDD+OOP 合规检查时提前打回 |
| 聚合根行为清单/不变式缺失 → developer 自己在 Service 层"补"业务逻辑 | 不变式和行为方法清单齐全后再编码 |
| 仓储接口不在 Domain 层 / DO 泄露到 Domain → Domain 层被 MyBatis 污染 | Domain 层纯净，测试成本降低 |
| S5 评审才发现"业务逻辑全在 Service 里" → 大面积返工 | S3 启动前就止血 |

---

## §2 两阶段工作法（总览）

```
阶段 A：S3 动键盘前 · 上游把关（MUST，Blocker 级）
  A1. 复核 PRD 的 DDD 建模结论（§3）
  A2. 复核 S2 架构设计的 DDD+OOP 落地（§4）
  A3. 输出把关结论（§5）
  └── 有问题 → 打回 pm/RA/SA → 修订 → 重做 A
  └── 无问题 → 进入阶段 B

阶段 B：S3 编码 · DDD+OOP 落地执行（MUST）
  B1. 四层包结构脚手架先行（§6.1）
  B2. 聚合根充血实现（§6.2）
  B3. 值对象 record 实现（§6.3）
  B4. 仓储接口/实现分离 + DO↔Domain 转换（§6.4）
  B5. Application Service 只做用例编排（§6.5）
  B6. 领域事件发布/订阅（§6.6，若适用）
  B7. 提交前自检（§7）
```

**硬性约束**：阶段 A 未通过、或把关结论是"Reject"但上游未修订完毕时，**禁止进入阶段 B**。

---

## §3 阶段 A1：复核 PRD 的 DDD 建模结论

### 3.1 检查依据

- PRD 中"轻量 DDD 建模"章节
- 当前 S3 任务书列出的业务规则清单

### 3.2 PRD DDD 建模把关清单（MUST）

| # | 检查项 | 触发打回的信号 |
|:-:|-------|---------------|
| A1.1 | **限界上下文清单齐全** | PRD 未列出当前任务涉及的所有上下文；或上下文命名不规范 |
| A1.2 | **统一语言表完整** | 当前任务涉及的每个核心业务术语在 PRD 中找不到定义；或同一术语在不同章节含义不一致 |
| A1.3 | **聚合识别清单明确** | 当前任务涉及的聚合根、聚合内实体、聚合内值对象未列全 |
| A1.4 | **聚合边界合理** | 一个事务要跨多个聚合根写入；或一个聚合根下挂了无业务关联的子实体 |
| A1.5 | **业务规则归属清晰** | 当前任务的业务规则在 PRD 中未标注"属于哪个聚合根的行为" |
| A1.6 | **跨上下文一致性需求显式** | 涉及跨上下文的动作，PRD 未说明一致性级别（强一致 / 最终一致 / 补偿） |

### 3.3 操作方法

1. 打开任务书列出的 PRD 章节和"轻量 DDD 建模"章节
2. 对当前任务要实现的每个功能点，反查"它属于哪个上下文？哪个聚合根？哪条业务规则？对应的行为方法是什么？"
3. 任一问题答不上来 → 计入把关问题清单，**不得**按自己的理解补齐

### 3.4 反例（真实踩坑）

> **批次 1 PRD 反例**：PRD 写"转账时更新两个账户的余额"，但未说明 `Account` 是聚合根、`Balance` 是值对象、余额变更是 `Account.debit(Money)` / `Account.credit(Money)` 行为方法。developer 照字面理解直接在 `TransferService` 里写 `account1.setBalance(newBal1)` → S5 评审定为"贫血模型 Major"。

---

## §4 阶段 A2：复核 S2 架构设计的 DDD+OOP 落地

### 4.1 检查依据

- S2 架构设计文档中的"限界上下文落地 / 领域模型设计 / OOP 原则检查"章节
- `tech-stack-baseline.md §2`（DDD 四层架构基线）
- S2 设计对齐纪要（9 项对齐清单）

### 4.2 架构设计 DDD+OOP 落地把关清单（MUST）

#### 4.2.1 限界上下文 & 模块映射

- [ ] **A2.1** PRD 的每个限界上下文是否都有对应的 Maven 模块 / 包路径？
- [ ] **A2.2** 当前任务涉及的上下文间通信方式是否明确？
- [ ] **A2.3** 跨上下文调用是否标注了适配器位置（在哪里做 DTO 翻译）？

#### 4.2.2 领域模型设计 —— **最重灾区**

- [ ] **A2.4** 每个聚合根是否有 **Mermaid classDiagram** 标注 `<<AggregateRoot>>`？有无行为方法列表？
- [ ] **A2.5** 每个聚合根的行为方法是否可追溯到 PRD 业务规则？
- [ ] **A2.6** 每个聚合根的**不变式**是否显式写出？
- [ ] **A2.7** 值对象是否明确标注"使用 Java `record` 实现"？是否列出字段级校验规则？
- [ ] **A2.8** 仓储接口是否定义在 **Domain 层**？方法签名是否只面向聚合根（而非 DO）？
- [ ] **A2.9** 领域服务是否只承担"不属于任何聚合根"的跨聚合逻辑？
- [ ] **A2.10** 领域事件是否列出事件名 / 发布方 / 订阅方 / 一致性级别？

#### 4.2.3 OOP 原则检查

- [ ] **A2.11** SOLID 六项逐条是否都有"检查结果 + 证据"？
- [ ] **A2.12** 是否显式声明"聚合根无 public setter"？
- [ ] **A2.13** 是否显式声明"值对象用 record 实现、不可变"？
- [ ] **A2.14** 是否显式声明"Domain 层无框架依赖"？
- [ ] **A2.15** 是否通过 "Tell Don't Ask" 检查？

#### 4.2.4 四层架构合规

- [ ] **A2.16** 是否采用 Interface → Application → Domain ← Infrastructure 四层？
- [ ] **A2.17** 包结构是否明确列出？
- [ ] **A2.18** DO（数据库映射对象）是否只存在于 Infrastructure 层？是否有 Converter？
- [ ] **A2.19** DTO 是否只存在于 Interface 层？是否有 Assembler？
- [ ] **A2.20** Application Service 方法是否**只编排用例**，不包含 `if-else` 业务规则判断？

#### 4.2.5 设计对齐纪要落盘

- [ ] **A2.21** 9 项对齐清单是否全部 ✅？
- [ ] **A2.22** `developer` 的确认签字是否已贴到纪要？

### 4.3 反模式识别（一眼看出架构有问题的信号）

| 反模式信号 | 问题描述 | 对应正解 |
|-----------|---------|---------|
| 聚合根设计只有字段列表，没有"行为方法"章节 | 贫血模型的典型特征 | 要求 SA 补充聚合根行为方法清单 + 不变式 |
| 接口设计里全是 `updateXxx(XxxDTO)` / `updateXxxStatus(id, status)` | Tell Don't Ask 违反 | 要求改为业务语义明确的行为方法 |
| 值对象章节说"使用 Lombok `@Data` 实现" | `@Data` 生成 setter，破坏不可变性 | 要求改为 `record` 或 `@Value` |
| 仓储接口签名出现 `List<AccountDO> findAll()` | DO 泄露、不符合 DIP | 要求改为面向领域对象的签名 |
| Controller 接收 DTO 后直接调用 Mapper | 跨层调用、无 Application/Domain 层 | 打回，要求重做四层架构 |
| Domain 层包下出现 `@Component` / `@Service` / `@Mapper` | Domain 层被框架污染 | 要求移到 Infrastructure 层 |
| 业务规则检查写在 `TransferService.transfer()` 里 | 业务逻辑未下沉到聚合根 | 要求改为 `account.debit(money)` 内部抛异常 |
| 跨上下文调用直接 import 上游的领域模型类 | 无适配器隔离 | 要求引入 Adapter + DTO 翻译 |

---

## §5 阶段 A3：输出把关结论

### 5.1 把关结论模板

```markdown
## developer · 上游把关结论 · <YYYY-MM-DD>

任务：<task-name>
涉及 Story：<story_id>
涉及 PRD：<prd 路径 + 版本>
涉及架构设计：<architecture doc 路径 + 版本>
设计对齐纪要：<story comment 链接>

### A1. PRD DDD 建模复核（§3.2）
- [x] A1.1 限界上下文清单齐全
- [x] A1.2 统一语言表完整
- [x] A1.3 聚合识别清单明确
- [x] A1.4 聚合边界合理
- [x] A1.5 业务规则归属清晰
- [x] A1.6 跨上下文一致性需求显式

### A2. 架构设计 DDD+OOP 落地复核（§4.2）
- [x] A2.1–A2.3 限界上下文 & 模块映射
- [x] A2.4–A2.10 领域模型设计
- [x] A2.11–A2.15 OOP 原则检查
- [x] A2.16–A2.20 四层架构合规
- [x] A2.21–A2.22 设计对齐纪要落盘

### 反模式扫描（§4.3，八项全过才算通过）
- [x] 无贫血聚合根、无 setXxx 风格接口、无 Lombok @Data 值对象
- [x] 仓储接口无 DO 泄露、Controller 未跨层调 Mapper
- [x] Domain 层无框架注解、业务规则已下沉聚合根、跨上下文有 Adapter

### 把关结论
□ **Pass**：可进入 S3 阶段 B（编码）
□ **Reject**：存在以下问题，须 pm/RA/SA 消化后重做把关
  - [问题 1]（归属：RA / SA）

签署：<developer>  <YYYY-MM-DD HH:mm>
```

### 5.2 Pass 的判定标准（MUST 全部满足）

- §3.2 全部 6 项 ✅
- §4.2 全部 22 项 ✅
- §4.3 反模式扫描全过

**任何一项未通过都必须判 Reject，禁止"先动手再说"**。

### 5.3 Reject 流程

1. 将问题清单以 MR 评论 / Story 评论 两种方式同时落盘
2. 在评论中 @ 对应归属角色
3. `developer` 进入"等待上游消化"状态，不得启动编码
4. 上游修订完成后，**重做阶段 A**（全量再跑一遍清单）

### 5.4 特殊情况：局部小问题不打回

如果仅是命名笔误 / 明显的小疏漏，可以在纪要中登记 + 开发自行按上游语义落地 + push 后 `@solution-architect` 复核修订上游文档，**不必走 Reject 流程**。**但前提是：问题不涉及聚合边界 / 行为方法 / 不变式 / 依赖方向——凡是触及这些核心点，一律 Reject**。

---

## §6 阶段 B：DDD+OOP 落地执行（编码硬规则）

### 6.1 四层包结构脚手架先行

**动手第一件事：按 `tech-stack-baseline.md §2.3` 建包结构**。

```
com.bank.corebanking.<module>
├── interfaces/
│   ├── controller/
│   ├── dto/
│   └── assembler/
├── application/
│   └── service/
├── domain/
│   └── <context>/
│       ├── model/        ← 聚合根 / 实体 / 值对象
│       ├── repository/   ← 仓储接口（interface）
│       ├── service/      ← 领域服务
│       └── event/        ← 领域事件
└── infrastructure/
    ├── persistence/
    │   ├── mapper/        ← MyBatis Mapper 接口
    │   ├── dataobject/    ← DO
    │   ├── converter/     ← DO ↔ Domain 转换
    │   └── repository/    ← Repository 实现类
    ├── config/
    └── adapter/           ← 适配器（跨上下文调用时）
```

> **硬约束**：`domain/` 目录下**禁止**出现 `import org.springframework.*` / `import org.apache.ibatis.*` / `import org.mybatis.*` / `import javax.persistence.*`。提交前用 `grep` 自查，有输出 = 违规。

### 6.2 聚合根充血实现（MUST）

#### 6.2.1 模板

```java
package com.bank.corebanking.account.domain.account.model;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import com.bank.corebanking.shared.BusinessException;
import com.bank.corebanking.shared.Money;
import com.bank.corebanking.account.domain.account.event.BalanceChangedEvent;

/**
 * 账户聚合根（充血模型）
 *
 * 不变式：
 *   INV-1: balance >= 0
 *   INV-2: status != CLOSED 时才能做资金变更
 *   INV-3: status == FROZEN 时不可 debit，但可 credit
 */
public class Account {

    private final AccountId id;
    private final CustomerId customerId;
    private AccountStatus status;
    private Balance balance;
    private final List<Object> domainEvents = new ArrayList<>();

    // 私有构造 + 工厂方法：保证出生即合法
    private Account(AccountId id, CustomerId customerId, AccountStatus status, Balance balance) {
        if (id == null || customerId == null || status == null || balance == null) {
            throw new IllegalArgumentException("account fields must not be null");
        }
        this.id = id;
        this.customerId = customerId;
        this.status = status;
        this.balance = balance;
    }

    public static Account open(AccountId id, CustomerId customerId) {
        return new Account(id, customerId, AccountStatus.NORMAL, Balance.ZERO);
    }

    /** 从持久层重建（供 Repository 实现使用） */
    public static Account restore(AccountId id, CustomerId customerId,
                                   AccountStatus status, Balance balance) {
        return new Account(id, customerId, status, balance);
    }

    public void debit(Money amount) {
        requireActive();
        if (this.status == AccountStatus.FROZEN) {
            throw new BusinessException("ACC_E_FROZEN_CANNOT_DEBIT", "冻结账户不可扣款");
        }
        Balance after = this.balance.subtract(amount);
        if (after.isNegative()) {
            throw new BusinessException("ACC_E_INSUFFICIENT", "余额不足");
        }
        Balance before = this.balance;
        this.balance = after;
        this.domainEvents.add(new BalanceChangedEvent(this.id, before, after));
    }

    public void credit(Money amount) {
        requireActive();
        Balance before = this.balance;
        this.balance = this.balance.add(amount);
        this.domainEvents.add(new BalanceChangedEvent(this.id, before, this.balance));
    }

    public void freeze() {
        if (this.status == AccountStatus.CLOSED) {
            throw new BusinessException("ACC_E_CLOSED_CANNOT_FREEZE", "已销户账户不可冻结");
        }
        this.status = AccountStatus.FROZEN;
    }

    private void requireActive() {
        if (this.status == AccountStatus.CLOSED) {
            throw new BusinessException("ACC_E_CLOSED", "账户已销户");
        }
    }

    // 只读访问器（可有，但禁止 setter）
    public AccountId getId() { return id; }
    public CustomerId getCustomerId() { return customerId; }
    public AccountStatus getStatus() { return status; }
    public Balance getBalance() { return balance; }

    public List<Object> pullDomainEvents() {
        List<Object> events = Collections.unmodifiableList(new ArrayList<>(domainEvents));
        domainEvents.clear();
        return events;
    }
}
```

#### 6.2.2 硬约束

| # | 约束 | 违反信号 |
|:-:|------|---------|
| 6.2.1 | 聚合根**禁止** `public setXxx()` 方法 | `grep "public void set"` 在 model 包有输出 |
| 6.2.2 | 字段要么是 `final`（标识类），要么通过行为方法变更（状态类） | — |
| 6.2.3 | 构造函数**必须**保证"出生即合法" | — |
| 6.2.4 | 不变式检查**必须**在聚合根内部，**禁止**在 Application Service 做 | Service 里出现 `if (account.getStatus() == ...)` |
| 6.2.5 | 行为方法的命名**必须**用业务动词（`debit` / `freeze` / `close`） | 行为方法以 `update` 前缀开头 |
| 6.2.6 | 领域事件通过 `domainEvents` 列表收集，由 Application Service 在事务提交前 `pullDomainEvents()` 后发布 | — |

### 6.3 值对象 record 实现（MUST）

```java
package com.bank.corebanking.shared;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * 金额值对象（不可变）
 * 内置校验：非负、精度固定 2 位小数
 */
public record Money(BigDecimal amount, String currency) {

    public Money {
        if (amount == null) throw new IllegalArgumentException("amount must not be null");
        if (currency == null || currency.isBlank()) {
            throw new IllegalArgumentException("currency must not be blank");
        }
        if (amount.scale() > 2) {
            amount = amount.setScale(2, RoundingMode.HALF_EVEN);
        }
        if (amount.signum() < 0) {
            throw new IllegalArgumentException("money must be non-negative");
        }
    }

    public static Money of(String amount, String currency) {
        return new Money(new BigDecimal(amount), currency);
    }

    public Money add(Money other) {
        requireSameCurrency(other);
        return new Money(this.amount.add(other.amount), this.currency);
    }

    public Money subtract(Money other) {
        requireSameCurrency(other);
        return new Money(this.amount.subtract(other.amount), this.currency);
    }

    private void requireSameCurrency(Money other) {
        if (!this.currency.equals(other.currency)) {
            throw new IllegalArgumentException("currency mismatch");
        }
    }
}
```

#### 6.3.2 硬约束

| # | 约束 | 违反信号 |
|:-:|------|---------|
| 6.3.1 | 值对象**必须**用 `record` 或不可变 `final` 类 | 用 `@Data` / `@Setter` |
| 6.3.2 | `record` 的紧凑构造器做字段校验和归一化 | 校验分散到外部工厂 |
| 6.3.3 | **禁止**暴露 mutable 集合 | 直接返回内部 `List` 引用 |
| 6.3.4 | 任何"修改"操作**必须**返回新实例 | 内部字段可变 |
| 6.3.5 | `equals/hashCode` 由 `record` 自动生成 | 自己写 equals 但漏字段 |
| 6.3.6 | `BigDecimal` 比较用 `compareTo` 不用 `equals` | 值对象 equals 里用 `a.equals(b)` |

### 6.4 仓储接口/实现分离 + DO↔Domain 转换（MUST）

#### 6.4.1 Domain 层定义接口

```java
// domain/account/repository/AccountRepository.java
package com.bank.corebanking.account.domain.account.repository;

import java.util.Optional;
import com.bank.corebanking.account.domain.account.model.Account;
import com.bank.corebanking.account.domain.account.model.AccountId;

public interface AccountRepository {
    Optional<Account> findById(AccountId id);
    void save(Account account);
}
```

> **禁止**：`findAll()` / `deleteAll()` / `countByXxx()` 等聚合根不需要的方法（ISP）。

#### 6.4.2 Infrastructure 层实现

```java
// infrastructure/persistence/repository/AccountRepositoryImpl.java
@Repository
public class AccountRepositoryImpl implements AccountRepository {

    private final AccountMapper mapper;
    private final AccountConverter converter;

    public AccountRepositoryImpl(AccountMapper mapper, AccountConverter converter) {
        this.mapper = mapper;
        this.converter = converter;
    }

    @Override
    public Optional<Account> findById(AccountId id) {
        AccountDO row = mapper.selectById(id.value());
        return Optional.ofNullable(row).map(converter::toDomain);
    }

    @Override
    public void save(Account account) {
        AccountDO row = converter.toDataObject(account);
        if (mapper.selectById(row.getId()) == null) {
            mapper.insert(row);
        } else {
            mapper.updateById(row);
        }
    }
}
```

#### 6.4.3 Converter

```java
@Component
public class AccountConverter {
    public Account toDomain(AccountDO row) {
        return Account.restore(
            new AccountId(row.getId()),
            new CustomerId(row.getCustomerId()),
            AccountStatus.valueOf(row.getStatus()),
            Balance.of(row.getBalance())
        );
    }
    public AccountDO toDataObject(Account acc) {
        AccountDO row = new AccountDO();
        row.setId(acc.getId().value());
        row.setCustomerId(acc.getCustomerId().value());
        row.setStatus(acc.getStatus().name());
        row.setBalance(acc.getBalance().amount());
        return row;
    }
}
```

#### 6.4.4 硬约束

| # | 约束 | 违反信号 |
|:-:|------|---------|
| 6.4.1 | 仓储接口**必须**在 `domain/<context>/repository/` 包下 | 接口写到 Infrastructure 层 |
| 6.4.2 | 仓储接口签名**必须**面向领域对象，**禁止**返回 DO | `findById` 返回 `AccountDO` |
| 6.4.3 | 仓储实现**必须**在 `infrastructure/persistence/repository/` 包下 | 与 Mapper 混放 |
| 6.4.4 | DO ↔ Domain 转换**必须**走 Converter，**禁止**在 Application Service / Controller 中做转换 | Application Service 里写 `new AccountDO(...)` |
| 6.4.5 | MyBatis Mapper **只服务于** Infrastructure 层的 Repository 实现和 Converter | — |

### 6.5 Application Service 只做用例编排（MUST）

```java
@Service
public class TransferApplicationService {

    private final AccountRepository accountRepository;
    private final DomainEventPublisher eventPublisher;

    public TransferApplicationService(AccountRepository accountRepository,
                                       DomainEventPublisher eventPublisher) {
        this.accountRepository = accountRepository;
        this.eventPublisher = eventPublisher;
    }

    /**
     * 同行转账用例编排（事务边界挂在此处）
     *
     * 编排步骤（只有编排，没有业务规则判断）：
     *   1. 加载聚合根
     *   2. 授权校验（客户归属）
     *   3. 调用聚合根行为方法（业务规则在聚合根内）
     *   4. 持久化
     *   5. 发布领域事件
     */
    @Transactional(rollbackFor = Exception.class)
    public void transfer(TransferCommand cmd) {
        // 1. 加载
        Account from = accountRepository.findById(cmd.fromAccountId())
            .orElseThrow(() -> new BusinessException("ACC_E_NOT_FOUND", "转出账户不存在"));
        Account to = accountRepository.findById(cmd.toAccountId())
            .orElseThrow(() -> new BusinessException("ACC_E_NOT_FOUND", "转入账户不存在"));

        // 2. 授权（跨聚合授权是 Application 层职责）
        requireOwnedBy(from, cmd.customerId());

        // 3. 行为（业务规则在聚合根内部，Application 层不判断）
        from.debit(cmd.amount());
        to.credit(cmd.amount());

        // 4. 持久化
        accountRepository.save(from);
        accountRepository.save(to);

        // 5. 事件发布
        eventPublisher.publishAll(from.pullDomainEvents());
        eventPublisher.publishAll(to.pullDomainEvents());
    }

    private void requireOwnedBy(Account account, CustomerId customerId) {
        if (!account.getCustomerId().equals(customerId)) {
            throw new BusinessException("ACC_E_NOT_OWNED", "客户与账户不匹配");
        }
    }
}
```

#### 6.5.2 硬约束

| # | 约束 | 违反信号 |
|:-:|------|---------|
| 6.5.1 | Application Service 方法**禁止** `if (account.getStatus() == ...)` 式业务判断 | Service 方法行数 > 50 |
| 6.5.2 | 事务边界**必须**挂在 Application Service 方法上，**不在** Domain 层 | Domain 层出现 `@Transactional` |
| 6.5.3 | Application Service 方法**禁止**调用 `Mapper` / `XxxDO` | — |
| 6.5.4 | 领域事件发布**必须**在持久化完成后、事务提交前 | 事务外发事件导致不一致 |

### 6.6 领域事件发布/订阅（若适用）

核心约束：
- 事件定义在 `domain/<context>/event/`，用 `record` 实现不可变
- 发布方是聚合根（通过 `domainEvents` 列表）
- 订阅方在 Application 层或独立的 EventHandler 组件
- 跨上下文事件须走异步机制，不走同进程 Spring Event

---

## §7 提交前的 DDD+OOP 自检表

```markdown
### DDD+OOP 落地自检
- [ ] 四层包结构已建立
- [ ] Domain 层 grep 无框架 import（spring/mybatis/persistence）
- [ ] 聚合根无 public setXxx 方法
- [ ] 聚合根不变式在构造函数/行为方法内检查（非外部 Service）
- [ ] 行为方法命名为业务动词（非 updateXxx / setXxxStatus）
- [ ] 值对象用 record 实现，紧凑构造器做校验
- [ ] 仓储接口在 Domain 层，签名面向领域对象（不返 DO）
- [ ] 仓储实现在 Infrastructure 层，走 Converter 做 DO↔Domain 转换
- [ ] Application Service 无业务规则 if-else，只做"加载→授权→调行为→持久化→发事件"
- [ ] @Transactional 挂在 Application Service 方法上
- [ ] 领域事件在事务提交前发布（持久化之后）
- [ ] DTO 在 Interface 层，通过 Assembler 与领域对象转换
```

---

## §8 与其他 Skill / Rules 的衔接

| 关联 | 文件 | 衔接点 |
|------|------|--------|
| 上游 PRD 建模 | PRD 轻量 DDD 建模产出 | §3 把关清单对照其产出 |
| 上游架构设计 | `skills/solution-architect/ddd-oop-fusion-design.md` | §4 把关清单对照其 §5 产出；§6 落地对照其 §3 / §4 |
| 设计对齐 SOP | `skills/solution-architect/design-handoff-to-developer.md` | §4.2.5 复核其 9 项对齐是否完成 |
| 技术栈基线 | `skills/solution-architect/tech-stack-baseline.md` | §6.1 四层包结构按其 §2.3 |
| S3 准入 | `rules/01-stage-entry-exit.md §S3` | 本 skill §5 Pass 是 S3 准入的前置条件 |
| S3 实现自检 | `skills/developer/implementation-checklist.md` | §7 自检表合并到其 §4 |
| 角色映射 | `rules/03-role-mapping.md §2.3 developer` | 本 skill 承载 developer MUST 的"上游把关 + DDD+OOP 落地"条款 |
