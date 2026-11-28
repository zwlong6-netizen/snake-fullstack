---
name: unit-testing-spec
description: "Unit testing standards, coverage expectations, and test structure guidelines."
title: developer · 单元测试编写规范
skill-id: developer.unit-testing-spec
owner: developer
scope: project-local
status: Active
version: v1.0.0
date: 2026-05-11
applies-to: [S3, S4, S5, G3]
depends-on:
  - harness-conf/skills/developer/implementation-checklist.md §3
  - harness-conf/rules/08-deliverable-verification.md
---

# developer · 单元测试编写规范 v1.0.0

> 本文档固化单元测试的编写规范。覆盖纯单元测试、集成测试（`@SpringBootTest` + H2）、以及资金路径安全测试三大场景。
>
> 与 `implementation-checklist.md §3` 的关系：该清单告诉你"测什么、测到什么程度"，本文档告诉你"怎么写、怎么组织、怎么避免测试假绿"。

---

## 0. 技术栈固化

| 类目 | 版本 / 选型 | 证据 |
|---|---|---|
| 测试框架 | JUnit **5** (`junit-jupiter`) | `pom.xml` |
| ~~Mock 框架~~ | **禁止使用** | — |
| Spring 测试 | `spring-boot-starter-test`（父 POM 统一管理） | **所有测试必须使用** |
| 内存数据库 | **H2**（集成测试用） | `pom.xml` |
| 构建绑定 | `maven-surefire-plugin` | 父 POM |

**硬约束**：不引入 TestNG / Spock / PowerMock。**禁止使用 Mockito / EasyMock / JMockit 等任何 mock 框架**——所有测试必须调用真实接口（`@SpringBootTest` + H2）。

### 0.1 POC 模式约定

> **触发条件**：当项目处于 POC 演示阶段时，以下简化规则生效。

| 维度 | 完整模式 | POC 模式 |
|------|---------|---------|
| 单测总数 | 不限 | **≤ 30 条** |
| 覆盖率门槛 | ≥80% / 核心 ≥90% | **不强制** |
| 边界/安全/枚举遍历 | MUST | **不需要** |
| 测试范围 | 全模块全分支 | **仅业务主干流程** |
| `*SecurityTest` | MUST（4 类攻击向量） | **不需要** |

**POC 模式保留的 30 条测试分布**：

| 模块 | 测试数 | 覆盖内容 |
|------|:------:|---------|
| common | 2 | PasswordUtil×1, ApiResponse×1 |
| auth | 5 | AuthController×3, AuthServiceImpl×2 |
| customer | 3 | CustomerController×2, CustomerName×1 |
| account | 14 | Account×6, AccountService×5, Money×1, Balance×2 |
| deposit | 6 | Transaction×4, DepositController×2 |
| **合计** | **30** | |

---

## 1. 测试类组织结构（与生产代码镜像）

### 1.1 目录映射规则

```
src/main/java/com/bank/corebanking/account/service/AccountServiceImpl.java
src/test/java/com/bank/corebanking/account/service/AccountServiceImplTest.java
```

**硬约束**：
- 测试类包路径 **必须** 与被测类**完全一致**
- 测试类名 **必须** 是被测类名 + `Test` 后缀
- 禁止在 `src/test/java` 下另起包结构

### 1.2 多场景拆分命名

| 场景 | 类名 | 说明 |
|------|------|------|
| 业务逻辑测试 | `AccountServiceImplTest` | `@SpringBootTest` + H2 |
| 资金路径安全 | `AccountServiceImplSecurityTest` | 越权/泄露/异常 4 类强制用例 |
| Web 层（Controller） | `AccountControllerWebTest` | `@SpringBootTest` + `MockMvc` |

**硬约束**：所有测试类均使用 `@SpringBootTest` + H2，禁止 Mockito mock。

---

## 2. 真实接口测试（`@SpringBootTest` + H2）

### 2.1 核心原则

1. **所有测试必须通过 `@SpringBootTest` 启动真实 Spring 上下文**
2. **数据库使用 H2 内存数据库**（嵌入式替代），不 mock Mapper / Repository
3. **核心工具类（IdGenerator / 加密等）直接调用真实实现**，不 mock
4. 每个测试方法必须有 `// Given / When / Then` 三段注释
5. 一个测试方法**只测一个分支/行为**

### 2.2 最小 viable 模板

```java
@SpringBootTest(classes = AccountApp.class)
@Transactional
class AccountServiceImplTest {

    @Autowired
    private IAccountService accountService;

    @Autowired
    private AccountMapper accountMapper;

    private static final String ACCOUNT_ID = "100000000000001";
    private static final String CUSTOMER_ID = "CUST001";
    private static final String TYPE_SAVINGS = "1";
    private static final String STATUS_CLOSED = "9";

    /** 工厂方法：通过真实 Mapper 插入测试数据 */
    private AccountDO insertAccount(String status, BigDecimal balance) {
        AccountDO account = new AccountDO(ACCOUNT_ID, CUSTOMER_ID, TYPE_SAVINGS, status, balance, null);
        accountMapper.insert(account);
        return account;
    }

    @Test
    void freezeAccount_shouldThrowWhenClosed() {
        // Given：真实插入一条已销户账户
        insertAccount(STATUS_CLOSED, BigDecimal.ZERO);

        // When / Then：调用真实 Service，期望抛异常
        BusinessException ex = assertThrows(BusinessException.class,
            () -> accountService.freezeAccount(ACCOUNT_ID));
        assertEquals("2005", ex.getCode());
    }
}
```

### 2.3 测试数据构造：杜绝魔法字

**反例**：
```java
// 魔法字满天飞，读测试的人不知道 "1"/"9"/"0" 是什么语义
new AccountDO("100000000000001", "CUST001", "1", "9", BigDecimal.ZERO, null)
```

**正解**：常量表 + 工厂方法

```java
private static final String ACCOUNT_ID = "100000000000001";
private static final String CUSTOMER_ID = "CUST001";
private static final String TYPE_SAVINGS = "1";
private static final String STATUS_CLOSED = "9";
private static final String STATUS_NORMAL = "0";
private static final String ERR_ACCOUNT_CLOSED = "2005";
```

**硬约束**：
- 任何在测试中重复出现 ≥2 次的字面量，必须提升到 `private static final` 常量
- 状态码 / 错误码 **必须** 与生产代码的常量/枚举同源

### 2.4 异常测试：只用 `assertThrows`

```java
BusinessException ex = assertThrows(BusinessException.class,
    () -> accountService.freezeAccount(ACCOUNT_ID));
assertEquals(ERR_ACCOUNT_CLOSED, ex.getCode());
assertTrue(ex.getMessage().contains("已销户"));
```

### 2.5 禁止事项（红线）

| # | 禁止操作 | 替代方案 | 原因 |
|---|---------|---------|------|
| 1 | `@Mock` / `@InjectMocks` / `Mockito.mock()` | `@Autowired` 注入真实 Bean | mock 绕过真实逻辑 |
| 2 | `when(...).thenReturn(...)` / `doReturn` | 真实插入数据或真实调用 | mock 返回值掩盖真实缺陷 |
| 3 | `verify(...)` 验证调用次数 | 断言数据库/接口真实结果 | verify 只验证 mock 交互 |
| 4 | `Mockito.reset()` | 拆分测试类或用 `@Nested` | mock 重置是测试耦合信号 |
| 5 | `when(...).thenCallRealMethod()` | 直接 `@Autowired` 注入 | 半测 |

**违反任一条 → S4 准出 Reject。**

---

## 3. 集成测试（`@SpringBootTest` + H2）

### 3.1 适用范围

以下场景**必须**通过 `@SpringBootTest` + H2 测试：
- MyBatis Mapper SQL 正确性
- `@Transactional` 传播行为
- 数据库约束（唯一索引、外键、CHECK）
- Spring 配置加载
- 核心工具类（IdGenerator / 加密）的真实输出格式与长度
- 业务 Service 的完整调用链（从入口到数据库写入）

### 3.2 最小 viable 模板

```java
@SpringBootTest(classes = AccountApp.class)
@AutoConfigureMockMvc
@Transactional
class AccountControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccountMapper accountMapper;

    private static final AtomicInteger SEQ = new AtomicInteger(0);

    /** 生成隔离 ID，避免多测试冲突 */
    private String nextCustomerId() {
        return "CUST_" + SEQ.incrementAndGet();
    }

    @Test
    void openAccount_shouldSucceed() throws Exception {
        String customerId = nextCustomerId();

        mockMvc.perform(post("/api/v1/accounts")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"customerId": "%s", "accountType": "1"}
                    """.formatted(customerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value(0))
            .andExpect(jsonPath("$.data.accountType").value("1"));
    }
}
```

**强制 6 条**：
1. **`@SpringBootTest(classes = XxxApp.class)` 必须显式指定启动类**
2. **`@Transactional` 默认回滚**，是 H2 集成测试数据隔离的首选方式
3. **禁止**多测试共用固定 `customerId` / `accountId` —— 用 `AtomicInteger` / `UUID`
4. **`@AutoConfigureMockMvc` + `MockMvc`** 测 Controller，不要起真实端口
5. H2 兼容性注意：`SELECT ... FOR UPDATE` 在 H2 不报错但行为与 MySQL 不同
6. 集成测试类名必须以 `IntegrationTest` 结尾

### 3.3 数据隔离三方案

| 方案 | 注解 | 适用场景 |
|------|------|---------|
| 事务回滚 | `@Transactional` | 默认首选 |
| SQL 脚本重置 | `@Sql("/sql/cleanup.sql")` | 需要验证非事务行为 |
| 独立命名库 | `@TestPropertySource(properties = "spring.datasource.url=jdbc:h2:mem:testdb_${random.uuid}")` | 并行测试 |

---

## 4. 资金路径安全测试（强制 `*SecurityTest`）

> 任何涉及 `account` / `balance` / `transaction` 的方法，除正常路径外必须编写以下 4 类测试。

### 4.1 四类强制用例模板

```java
@SpringBootTest(classes = DepositApp.class)
@Transactional
class DepositServiceImplSecurityTest {

    @Autowired DepositService depositService;
    @Autowired AccountMapper accountMapper;

    // === 4.1 越权读 ===
    @Test
    void getBalance_shouldRejectWhenNotOwner() {
        String aliceAccount = createAccount("CUST_ALICE");
        BusinessException ex = assertThrows(BusinessException.class,
            () -> depositService.getBalance("CUST_BOB", aliceAccount));
        assertEquals("4030", ex.getCode());
    }

    // === 4.2 越权写 ===
    @Test
    void transfer_shouldRejectWhenToAccountNotOwned() {
        String from = createAccount("CUST_ALICE");
        String to   = createAccount("CUST_BOB");
        DepositRequest req = new DepositRequest(from, "100", to, "备注");

        BusinessException ex = assertThrows(BusinessException.class,
            () -> depositService.sameUnitTransfer("CUST_ALICE", req));
        assertEquals("4030", ex.getCode());

        // 核心：断言 Bob 账户未产生流水
        assertEquals(0, transactionMapper.countByAccount(to));
    }

    // === 4.3 异常信息泄露 ===
    @Test
    void anyEndpoint_shouldNotLeakInternalOnError() {
        String tooLongAccountId = "A".repeat(1000);
        BusinessException ex = assertThrows(BusinessException.class,
            () -> depositService.getBalance("CUST_001", tooLongAccountId));

        assertThat(ex.getMessage()).doesNotContain("TABLE").doesNotContain("account");
    }
}
```

**硬约束**：
- 4 类用例 **缺一不可**；缺一类 → S4 准出 Reject
- 越权写测试必须**双重断言**：① 抛正确错误码 ② **未产生副作用**
- 异常泄露测试必须验证 **响应体 message 字段**

---

## 5. 测试数据与分支覆盖

### 5.1 分支覆盖 checklist

写测试前，对被测方法做**静态分支分析**：

```java
public void withdraw(DepositRequest req) {
    // 1. req == null ?
    // 2. req.getAccountId() 空 / 长度非法 ?
    // 3. accountMapper.findById() == null ?
    // 4. account.status == CLOSED ?
    // 5. account.status == FROZEN ?
    // 6. balance.compareTo(amount) < 0 ?
    // 7. amount <= 0 ?
    // 8. 正常路径
}
```

每个 `?` 必须对应至少一个测试方法。禁止"只测 happy path"。

### 5.2 边界值参数化（`@ParameterizedTest`）

```java
@ParameterizedTest
@CsvSource({
    "null,       100, 1001",   // 账户空
    "'',         100, 1001",   // 账户空串
    "123,        100, 1001",   // 账户长度不足
    "100...001,  0,   1001",   // 金额非正
    "100...001, -1,   1001",   // 金额负数
})
void withdraw_shouldRejectInvalidInput(String accountId, BigDecimal amount, String expectCode) {
    DepositRequest req = new DepositRequest(accountId, amount.toString(), "", "");
    BusinessException ex = assertThrows(BusinessException.class,
        () -> depositService.withdraw(req));
    assertEquals(expectCode, ex.getCode());
}
```

**硬约束**：
- 枚举白名单校验 **必须**用 `@ParameterizedTest` 覆盖合法值 + 非法值
- 金额计算 **必须** 覆盖 `BigDecimal` 的精度边界：`0.00`、`0.01`、`999999999.99`

### 5.3 假绿检测

**现象**：测试报告显示绿，但实际未命中目标分支。

**根因**：
- 测试数据构造错误
- Mock 返回值与生产代码类型不匹配

**正解**：
- 写测试时**先写断言，再写实现**（TDD 顺序）
- 故意让被测代码返回固定值，确认测试变红，再恢复代码

---

## 6. 覆盖率与构建

### 6.1 覆盖率门槛

| 模块类型 | 行覆盖率 | 分支覆盖率 |
|---------|---------|-----------|
| 普通业务模块 | ≥ 80% | ≥ 70% |
| 核心账务 / 资金 | ≥ 90% | ≥ 80% |
| 纯 DTO / 配置类 / 空方法 | 不计入 | 不计入 |

**硬约束**：
- `mvn clean test` BUILD SUCCESS 是**最低门槛**
- 禁止 `-DskipTests` 提交；禁止 `@Disabled` 无说明提交
- JaCoCo 报告在 `target/site/jacoco/index.html`

### 6.2 surefire 配置检查

```xml
<plugin>
    <groupId>org.apache.maven.plugins</groupId>
    <artifactId>maven-surefire-plugin</artifactId>
    <configuration>
        <includes>
            <include>**/*Test.java</include>
            <include>**/*IntegrationTest.java</include>
            <include>**/*SecurityTest.java</include>
        </includes>
    </configuration>
</plugin>
```

---

## 7. 命名规范与可读性

### 7.1 测试方法命名

采用 `shouldWhen` 或 `methodName_expectedBehavior_whenCondition`：

```java
// 正确：读出来是一句完整的话
void freezeAccount_shouldThrowBusinessException_whenAccountClosed()
void withdraw_shouldDeductBalance_whenSufficientFunds()
void transfer_shouldReject_whenPayeeNameMismatch()

// 错误：语义不明
testFreeze()
test1()
withdraw()
```

### 7.2 `@Nested` 组织

一个被测方法有 ≥4 个测试时，用 `@Nested` 按场景分组。

---

## 8. 冒烟测试与端到端验证规范（S5 / 发布前 MUST）

### 8.1 冒烟测试三层次

| 层次 | 验证内容 | 通过标准 | 常见陷阱 |
|------|---------|---------|---------|
| **L1：服务进程** | `ps aux + lsof -i :port` | 进程在 + 端口监听 | 进程在但 Spring 上下文初始化失败 |
| **L2：直连服务** | `curl localhost:<port>/actuator/health` | HTTP 200 + `status=UP` | 只测了 actuator，没测业务接口 |
| **L3：前端代理** | `curl localhost:5173/api/v1/xxx` | HTTP 200 + 正确响应体 | vite 代理未生效 |

**硬约束**：L1~L3 必须逐层通过，禁止跳层。

### 8.2 核心主干业务冒烟用例

| # | 用例 | 请求 | 期望 |
|:-:|------|------|------|
| 1 | 柜员登录 | `POST /api/v1/auth/login/teller` | `code="0"` + `role="TELLER"` |
| 2 | 客户列表 | `GET /api/v1/teller/customers?page=1&size=10` | `code="0"` + 客户数组 |
| 3 | 账户查询 | `GET /api/v1/accounts/100000000000001` | `code="0"` + 账户详情 |
| 4 | 存款 | `POST /api/v1/deposits` | `code="0"` + `txId` |
| 5 | 取款 | `POST /api/v1/withdrawals` | `code="0"` + `txId` |
| 6 | 转账 | `POST /api/v1/transfers` | `code="0"` + `txId` |
| 7 | 流水查询 | `GET /api/v1/accounts/{id}/transactions` | `code="0"` + 流水数组 |
| 8 | 开户 | `POST /api/v1/teller/accounts` | `code="0"` + `accountId` |
| 9 | 前端页面 | `GET http://localhost:5173/` | HTTP 200 + HTML |

### 8.3 测试方法纪律

| # | 约束 | 违反后果 |
|:-:|------|---------|
| T1 | 测试登录时**必须用 `username`** | 误判 auth 服务故障 |
| T2 | 每个测试请求**必须检查响应体 `code` 字段** | `code="5000"` 时 HTTP 仍是 200 |
| T3 | 存款/取款/转账后**必须验证余额变化** | 数据库事务未提交或 Mapper 未生效 |
