---
name: java-code-commenting-standard
description: "Java code commenting and Javadoc standards when working on Java projects."
title: Java 代码注释规范
doc-id: developer.java-code-commenting-standard
owner: developer
scope: project-local
status: Active
version: v1.0.0
date: 2026-05-11
applies-to: [S3, S5, G3]
---

# Java 代码注释规范 v1.0.0

> 本 skill 约束项目中 **所有 Java 源码** 的注释标准。`developer` 在 S3 编码阶段必须遵循；`code-reviewer` 在 S5 评审时逐条核验；`gate-reviewer` 在 G3 将注释完整性纳入代码准入检查。
>
> **核心原则**：注释不是代码的重复翻译，而是对**设计意图、业务规则、边界条件、调用契约**的补充说明。不写注释 = 拒绝合入。

---

## 1. 强制注释范围（MUST）

以下代码元素**必须**编写 Javadoc 或行内注释，缺失即视为 S5 Blocker：

| 元素类型 | 注释类型 | 必须包含的信息 | 违反等级 |
|----------|----------|----------------|----------|
| **公共接口（public interface）** | Javadoc | 接口职责、设计意图、版本历史、作者 | Blocker |
| **公共类（public class）** | Javadoc | 类职责、所属限界上下文、聚合根标注（如是）、作者、日期 | Blocker |
| **枚举类（enum）** | Javadoc | 枚举用途、每个枚举值的业务含义 | Blocker |
| **公共/受保护方法（public/protected）** | Javadoc | 方法职责、参数说明、返回值、抛出异常、业务规则、幂等性标注 | Blocker |
| **主类（@SpringBootApplication）** | Javadoc | 服务标识、启动职责、端口、依赖说明 | Blocker |
| **Controller 类** | Javadoc | 接口分组说明、统一前缀、安全角色 | Blocker |
| **Service 实现类** | Javadoc | 用例编排说明、事务边界、跨模块调用说明 | Blocker |
| **关键业务算法/状态机/金额计算** | 行内注释 | 每一步的业务意图、边界条件、精度处理方式 | Blocker |
| **复杂条件判断（if-else 链 > 2 层）** | 行内注释 | 每个分支的业务含义、触发场景 | Major |
| **魔法数字/字符串常量** | 行内注释 | 常量业务含义、来源依据 | Major |
| **TODO / FIXME** | 行内注释 | 必须包含创建人、创建日期、预计解决时间、详细描述 | Major |

---

## 2. Javadoc 格式规范

### 2.1 标准模板

```java
/**
 * 【一句话职责说明】
 *
 * <p>【详细设计意图/业务背景，可选但建议写】
 *
 * <p>【边界条件/特殊处理/性能考虑，如涉及】
 *
 * @param paramName 参数说明（必填/可选、格式约束、业务含义）
 * @return 返回值说明（为空时的语义、特殊取值含义）
 * @throws XXXException 触发条件与业务语义
 * @since 1.0
 * @author developer
 * @date 2026-05-11
 */
```

### 2.2 接口类范例

```java
/**
 * 账户应用服务接口。
 *
 * <p>定义账户上下文（AccountContext）对外的业务契约，包括开户、销户、冻结、解冻、查询等操作。
 * 所有实现类必须保证账户状态机的合法性校验（NORMAL ↔ FROZEN → CLOSED）。
 *
 * <p>幂等性约定：freeze/unfreeze 对已是目标状态的账户直接返回成功，不抛异常。
 *
 * @since 1.0
 * @author developer
 * @date 2026-05-11
 */
public interface IAccountService {

    /**
     * 根据账号查询账户详情。
     *
     * @param accountId 账号，15位纯数字，格式：^[0-9]{15}$
     * @return 账户详情，不存在时返回 null
     */
    AccountResponse getAccountById(String accountId);
}
```

### 2.3 主类（Spring Boot 启动类）范例

```java
/**
 * 账户服务启动类。
 *
 * <p>服务标识：corebanking-account</p>
 * <p>监听端口：9003</p>
 * <p>职责：账户生命周期管理（开户/销户/冻结/解冻/余额查询）</p>
 * <p>数据存储：H2 共享实例，account 前缀表</p>
 * <p>上游依赖：customer-service（开户时校验 customerId 存在性）</p>
 *
 * @since 1.0
 * @author developer
 * @date 2026-05-11
 */
@SpringBootApplication(scanBasePackages = "com.bank.corebanking.account")
@MapperScan("com.bank.corebanking.account.dao.mapper")
public class AccountApplication {
    public static void main(String[] args) {
        SpringApplication.run(AccountApplication.class, args);
    }
}
```

### 2.4 Controller 类范例

```java
/**
 * 账户管理接口。
 *
 * <p>统一前缀：/api/v1/accounts</p>
 * <p>角色约束：USER（查询本人账户）、TELLER（全功能代办）</p>
 * <p>安全规则：R-4 账户归属校验（账户 customerId 与会话 customerId 不一致 → 200 / code=3002）</p>
 *
 * @since 1.0
 * @author developer
 * @date 2026-05-11
 */
@RestController
@RequestMapping("/api/v1")
public class AccountController {
    // ...
}
```

### 2.5 Service 实现类范例

```java
/**
 * 账户业务服务实现。
 *
 * <p>事务边界：所有写操作（开户/销户/冻结/解冻）均标注 @Transactional，
 *    保证账户状态变更与余额检查的原子性。</p>
 * <p>跨模块调用：开户时通过 CustomerService 校验 customerId 存在性。</p>
 * <p>状态机规则：
 *    <ul>
 *      <li>NORMAL ↔ FROZEN（freeze/unfreeze）</li>
 *      <li>NORMAL → CLOSED（close，余额必须为0）</li>
 *      <li>FROZEN 不可直接 close（业务规则拦截 → code=2007）</li>
 *    </ul>
 * </p>
 *
 * @since 1.0
 * @author developer
 * @date 2026-05-11
 */
@Service
public class AccountServiceImpl implements IAccountService {
    // ...
}
```

---

## 3. 关键流程注释规范

### 3.1 资金动账流程（四步注释法）

所有涉及余额变动的操作（存款、取款、转账）必须在方法内按以下四步注释：

```java
/**
 * 执行存款操作。
 *
 * @param request 存款请求
 * @return 交易结果
 * @throws BusinessException 账户不存在/已冻结/已销户
 */
@Transactional
public DepositResponse deposit(DepositRequest request) {
    // Step 1: 加载并校验账户（存在性 + 状态 + 归属）
    Account account = accountRepository.findById(request.getAccountId())
            .orElseThrow(() -> new BusinessException("2001", "账户不存在"));
    account.validateStatusForTransaction(); // 状态机校验：NORMAL 才能动账
    account.validateOwnership(request.getCustomerId()); // 归属校验

    // Step 2: 执行余额变动（余额 = 余额 + 金额）
    account.credit(request.getAmount());

    // Step 3: 生成交易流水
    Transaction transaction = Transaction.create(
            idGenerator.nextTxId(),
            account.getAccountId(),
            account.getCustomerId(),
            TxType.CREDIT,
            request.getAmount(),
            account.getBalance(),
            request.getOperatorUserId()
    );

    // Step 4: 持久化（账户余额 + 交易流水，同事务提交）
    accountRepository.save(account);
    transactionRepository.save(transaction);

    return new DepositResponse(transaction);
}
```

### 3.2 转账流程（双边记账注释法）

```java
/**
 * 执行行内转账。
 *
 * <p>转账为原子操作：付款方扣款 + 收款方入账 + 双边流水，
 *    任一环节失败整体回滚，防止单边账。</p>
 *
 * @param request 转账请求
 * @return 转账结果（含双方交易后余额）
 * @throws BusinessException 账户异常/余额不足/收款人校验失败
 */
@Transactional
public TransferResponse transfer(TransferRequest request) {
    // Step 1: 校验付款方账户（存在 + 状态 NORMAL + 归属 + 余额充足）
    Account fromAccount = accountRepository.findById(request.getFromAccountId())
            .orElseThrow(() -> new BusinessException("2001", "付款账户不存在"));
    fromAccount.validateStatusForTransaction();
    fromAccount.validateOwnership(request.getCustomerId());
    fromAccount.validateSufficientBalance(request.getAmount());

    // Step 2: 校验收款方账户（存在 + 状态 NORMAL）
    Account toAccount = accountRepository.findById(request.getToAccountId())
            .orElseThrow(() -> new BusinessException("2001", "收款账户不存在"));
    toAccount.validateStatusForTransaction();

    // Step 3: 执行双边余额变动（付款方扣款，收款方入账）
    fromAccount.debit(request.getAmount());
    toAccount.credit(request.getAmount());

    // Step 4: 生成双边交易流水（同一 txId 前缀，分别记录双方视角）
    String txId = idGenerator.nextTxId();
    Transaction fromTx = Transaction.createDebit(txId, fromAccount, request.getAmount(), toAccount.getAccountId());
    Transaction toTx = Transaction.createCredit(txId, toAccount, request.getAmount(), fromAccount.getAccountId());

    // Step 5: 批量持久化（账户余额 + 双边流水，同事务原子提交）
    accountRepository.save(fromAccount);
    accountRepository.save(toAccount);
    transactionRepository.save(fromTx);
    transactionRepository.save(toTx);

    return new TransferResponse(fromTx, toTx);
}
```

### 3.3 状态机流转注释

```java
/**
 * 冻结账户。
 *
 * <p>幂等实现：若账户已是 FROZEN 状态，直接返回成功，不抛异常。</p>
 * <p>状态机约束：CLOSED 账户不可冻结（已终结状态）。</p>
 */
public void freeze() {
    // CLOSED 为终态，不允许任何状态变更
    if (this.status == AccountStatus.CLOSED) {
        throw new BusinessException("2005", "账户已销户，无法办理该业务");
    }
    // 幂等：已是 FROZEN 则不重复处理
    if (this.status == AccountStatus.FROZEN) {
        return;
    }
    // 正常流转：NORMAL → FROZEN
    this.status = AccountStatus.FROZEN;
}
```

---

## 4. 枚举值注释规范

```java
/**
 * 账户生命周期状态。
 *
 * <p>状态机规则：
 *    <ul>
 *      <li>{@link #NORMAL} ↔ {@link #FROZEN}（可反复冻结/解冻）</li>
 *      <li>{@link #NORMAL} → {@link #CLOSED}（销户，余额必须为0）</li>
 *      <li>{@link #FROZEN} → {@link #CLOSED}（业务规则拦截，需先解冻）</li>
 *      <li>{@link #CLOSED} 为终态，不可逆向</li>
 *    </ul>
 * </p>
 */
public enum AccountStatus {

    /** 正常状态：允许存款、取款、转账、查询。 */
    NORMAL(0),

    /** 冻结状态：仅允许查询、解冻；禁止动账、销户。 */
    FROZEN(1),

    /** 销户状态：终态，禁止任何操作。 */
    CLOSED(9);

    private final int code;

    AccountStatus(int code) {
        this.code = code;
    }

    /** 获取数据库存储值。 */
    public int getCode() {
        return code;
    }
}
```

---

## 5. 行内注释规范

### 5.1 何时使用行内注释

| 场景 | 注释内容 | 位置 |
|------|----------|------|
| 复杂正则表达式 | 正则匹配的业务规则说明 | 正则所在行上方 |
| 金额计算/精度处理 | BigDecimal 运算的精度与舍入策略 | 计算逻辑上方或右侧 |
| 分支判断 | if/else/switch 每个分支的业务语义 | 分支内部首行 |
| 循环逻辑 | 循环的终止条件与业务含义 | 循环上方 |
| 数据库操作 | SQL 意图（特别是复杂查询） | Mapper 方法上方 |
| 魔法数字 | 数字的业务来源与计算依据 | 数字右侧或上方 |

### 5.2 行内注释范例

```java
// 账号格式：15位纯数字，首位为账户类型标识 + 后续14位序号
private static final Pattern ACCOUNT_ID_PATTERN = Pattern.compile("^[0-9]{15}$");

// 客户号格式：16位英文字母+数字混合
private static final Pattern CUSTOMER_ID_PATTERN = Pattern.compile("^[A-Za-z0-9]{16}$");

// 金额计算：使用 HALF_UP 舍入，保留2位小数，符合财务规范
BigDecimal newBalance = balance.add(amount)
        .setScale(2, RoundingMode.HALF_UP);

// 限流阈值：USER 每用户 10次/分钟（业务阈值，见需求文档 §2.4）
private static final int PAYEE_LOOKUP_USER_RATE = 10;
```

---

## 6. TODO / FIXME 注释规范

```java
// TODO(developer, 2026-05-11): 当前使用内存存储会话，后续迭代需替换为持久化方案
// FIXME(developer, 2026-05-11): 转账并发场景下存在极小概率的幻读，需引入乐观锁（version字段）
```

**格式要求**：
- 必须包含创建人标识
- 必须包含创建日期
- 必须包含具体待办事项描述
- **禁止**遗留无归属、无日期的 TODO/FIXME 进入主干

---

## 7. 禁止事项

| # | 禁止行为 | 正确做法 |
|---|----------|----------|
| P1 | 写无意义的注释（如 `// 赋值` `// i++`） | 删除或改写为业务意图说明 |
| P2 | 注释与代码逻辑不一致（代码改了注释没改） | 每次修改代码时同步更新注释 |
| P3 | 用注释删除代码（大量 `//` 块遗留） | 直接删除，用 Git 历史回溯 |
| P4 | 在注释中泄露敏感信息（密码、密钥、内网地址） | 使用配置项或环境变量，注释中不写真实值 |
| P5 | 使用非标准字符编码编写注释（如 GBK 导致乱码） | 统一使用 UTF-8 |
| P6 | 公共方法不写 Javadoc | 必须按 §2 模板编写完整 Javadoc |

---

## 8. 自检清单（提交前必跑）

```bash
# C1: 检查所有 public/protected 方法是否有 Javadoc
find src -name "*.java" -exec grep -L "^\s*\*\s*@param\|^\s*\*\s*@return" {} \; \
  | xargs grep -l "public\|protected" \
  | grep -v "test/"
# 期望：无输出（或仅输出确实不需要注释的类如 DTO/DO/常量类）

# C2: 检查所有公共类是否有类级 Javadoc
find src -name "*.java" -exec sh -c '
  head -20 "$1" | grep -q "/\*\*" || echo "$1"
:' _ {} \;
# 期望：无输出（或仅输出确实不需要的类）

# C3: 检查是否存在无归属的 TODO/FIXME
grep -rn "TODO\|FIXME" src --include="*.java" | grep -v "TODO(.*,\|FIXME(.*,"
# 期望：无输出（所有 TODO 必须带归属和日期）

# C4: 检查 Controller/Service/主类是否有 Javadoc
grep -rn "@RestController\|@Controller\|@Service\|@SpringBootApplication" \
  src --include="*.java" -B 5 | grep -B 5 "@RestController\|@Service\|@SpringBootApplication" \
  | grep -c "/\*\*"
# 期望：匹配数量 = 标注数量（每个标注上方都有 /**）
```

---

## 9. 与下游角色的衔接

| 角色 | 如何使用本 skill |
|------|----------------|
| developer（S3） | 编码时遵循本规范；提交前执行 §8 自检清单 |
| code-reviewer（S5） | 将注释完整性纳入评审维度；发现 P1~P6 禁止项记为 Blocker/Major |
| gate-reviewer（G3） | 抽查核心类（Controller/Service/主类）的注释质量，缺失即拒 |
| qa-tester（S6） | 通过注释理解业务规则，辅助测试用例设计 |
