---
name: dao-mybatis-spec
description: "Data access layer specification (MyBatis/persistence rules) when working on Java/MyBatis projects."
title: DAO 层规范（MyBatis 强制）
skill-id: developer.dao-mybatis-spec
owner: developer
scope: project-local
status: Active
version: v1.0.0
date: 2026-05-11
applies-to: [S3, S4, S5, G3]
related:
  - docs/design/adr/ADR-OQ05-tech-stack-selection.md（持久层选型）
trigger: 写 SQL / 新增 Mapper / Service 调 DB / DAO / 持久层 / JdbcTemplate 残留
---

# DAO 层规范（MyBatis 强制）v1.0.0

> 本 skill 是 **银行域持久层硬约束**。所有数据库访问 **必须** 走 MyBatis Mapper（接口 + XML），SQL 集中管控。
>
> 与 `security_rules` 的关系：本 skill §1/§4 是 SQL 注入防御的**项目级落地**——`security_rules` 说"必须参数化"，本 skill 说"用 MyBatis `#{}` + 白名单校验 `${}`"。

---

## §1 硬约束（MUST）

| # | 约束 | 违反等级 |
|---|------|:------:|
| H1 | SQL **只**在 `*Mapper.xml` 中，**不**在 Service / Impl / Domain / Controller | Blocker |
| H2 | Mapper 接口方法名 **=** XML `<select>/<insert>/<update>/<delete>` 的 `id` | Blocker |
| H3 | Mapper **只**返回 `*DO`（DataObject），**不**返回领域对象 / DTO | Major |
| H4 | DO ↔ Domain 的转换走 `<module>.infrastructure.persistence.converter.*Converter` | Major |
| H5 | 新代码 **禁止**使用 `JdbcTemplate` | Blocker |
| H6 | 新代码 **禁止**使用 MyBatis 注解 SQL（`@Select` / `@Insert` / `@Update` / `@Delete`），**强制 XML** | Major |

---

## §2 Mapper 命名

| 元素 | 规则 | 示例 |
|------|------|------|
| Mapper 接口 | `<Entity>Mapper.java` | `AccountMapper.java` |
| Mapper XML | `<Entity>Mapper.xml` | `AccountMapper.xml` |
| XML namespace | 接口的全限定名 | `com.bank.corebanking.account.infrastructure.persistence.mapper.AccountMapper` |
| 包位置（接口） | `<module>.infrastructure.persistence.mapper` | — |
| 包位置（XML） | `<module>/src/main/resources/mapper/` | `corebanking-account/src/main/resources/mapper/account/` |
| DO 类 | `<Entity>DO.java`，位于 `<module>.infrastructure.persistence.dataobject` | `AccountDO.java` |
| Converter | `<Entity>Converter.java`，位于 `<module>.infrastructure.persistence.converter` | `AccountConverter.java` |

---

## §3 XML 结构

| 规则 | 说明 |
|------|------|
| **MUST**：复杂查询声明 `<resultMap>` | 禁止仅靠 `map-underscore-to-camel-case` 自动映射应对嵌套对象、列别名 |
| **MUST**：可复用的列清单/where 片段抽 `<sql>` + `<include>` | `<sql id="Base_Column_List">` 命名要有业务语义 |
| **MUST**：`<select>` 必须显式列出列名 | 禁止 `SELECT *` |
| **MUST NOT**：在 XML 内拼复杂 Java 表达式 | OGNL 仅用于 `<if test="...">` 条件判断，不做计算 |

**XML 骨架范例**：
```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE mapper PUBLIC "-//mybatis.org//DTD Mapper 3.0//EN"
        "http://mybatis.org/dtd/mybatis-3-mapper.dtd">
<mapper namespace="com.bank.corebanking.account.infrastructure.persistence.mapper.AccountMapper">

  <resultMap id="AccountResultMap" type="com.bank.corebanking.account.infrastructure.persistence.dataobject.AccountDO">
    <id     column="id"             property="id"/>
    <result column="account_no"     property="accountNo"/>
    <result column="customer_id"    property="customerId"/>
    <result column="balance"        property="balance"/>
    <result column="status"         property="status"/>
    <result column="created_at"     property="createdAt"/>
  </resultMap>

  <sql id="Base_Column_List">
    id, account_no, customer_id, balance, status, created_at
  </sql>

  <select id="selectByAccountNo" resultMap="AccountResultMap">
    SELECT <include refid="Base_Column_List"/>
    FROM account
    WHERE account_no = #{accountNo}
  </select>

</mapper>
```

---

## §4 动态 SQL 安全（与 security_rules 对齐）

### §4.1 `#{}` vs `${}`（生死边界）

| 语法 | 用途 | 安全性 |
|------|------|:------:|
| `#{xxx}` | **值**绑定（PreparedStatement 参数） | 100% 参数化，免疫 SQL 注入 |
| `${xxx}` | **字符串**直接拼接（非参数化） | 等同 SQL 拼接，注入风险 |

### §4.2 `${}` 使用红线

**唯一允许**的 `${}` 使用场景：动态 **表名 / 列名 / ORDER BY 方向**，**且必须经白名单校验**。

```java
// 错误：直接拼用户输入
public List<AccountDO> listByOrder(String orderBy) {
    return mapper.listByOrder(orderBy);  // XML: ORDER BY ${orderBy}
}

// 正确：白名单校验后才允许进入 ${}
private static final Set<String> ALLOWED_ORDER_COLUMNS =
    Set.of("created_at", "balance", "account_no");
private static final Set<String> ALLOWED_ORDER_DIRECTIONS =
    Set.of("ASC", "DESC");

public List<AccountDO> listByOrder(String orderBy, String direction) {
    if (orderBy == null || !ALLOWED_ORDER_COLUMNS.contains(orderBy)) {
        throw new IllegalArgumentException("Invalid orderBy: " + orderBy);
    }
    String dir = direction == null ? "ASC" : direction.toUpperCase();
    if (!ALLOWED_ORDER_DIRECTIONS.contains(dir)) {
        throw new IllegalArgumentException("Invalid direction: " + direction);
    }
    return mapper.listByOrder(orderBy, dir);
}
```

### §4.3 `<if>` / `<foreach>` 注意点

| 规则 | 说明 |
|------|------|
| **MUST**：`<foreach>` 的 `item` 用 `#{}` 绑定 | 禁止 `${item}` |
| **MUST**：`<if test="...">` 的条件只能引用方法参数，不可执行业务逻辑 | OGNL 表达式越长越脆 |
| **MUST**：`<where>` / `<set>` 标签处理"首尾 AND/逗号"，不要手拼 | 用框架机制避免低级错误 |

---

## §5 事务边界

| 规则 | 说明 |
|------|------|
| **MUST**：`@Transactional` **只**声明在 `*ServiceImpl` 的 public 方法上 | 接口上不写、Mapper 上不写 |
| **MUST**：写操作 `@Transactional(rollbackFor = Exception.class)` | 默认只回滚 RuntimeException，业务异常会丢数据 |
| **MUST**：只读查询用 `@Transactional(readOnly = true)`（性能优化） | 仅多语句关联查询时使用 |
| **MUST NOT**：在事务方法内捕获并吞掉异常 | 异常必须抛出否则事务不回滚 |

---

## §6 批处理

| 规则 | 说明 |
|------|------|
| **MUST**：批量 insert 用 `<foreach>` 拼 `VALUES (...)` | 比逐条调用快 10x+ |
| **MUST**：单批 ≤ 1000 条 | 超出时分批，避免 SQL 长度超 H2 限制 |
| **SHOULD**：提供工具方法 `BatchUtils.partition(list, 1000)` | 团队复用 |

```xml
<insert id="batchInsert">
  INSERT INTO account (account_no, customer_id, balance, status, created_at)
  VALUES
  <foreach collection="list" item="item" separator=",">
    (#{item.accountNo}, #{item.customerId}, #{item.balance}, #{item.status}, #{item.createdAt})
  </foreach>
</insert>
```

---

## §7 H2 方言注意点

本项目所有服务共用单个 H2 实例，SQL 编写遵循 H2 方言：

| 项 | H2 支持情况 | 注意 |
|----|------------|------|
| 自增主键 | `AUTO_INCREMENT` | 与 MySQL 一致 |
| 时间戳函数 | `CURRENT_TIMESTAMP` | 与 MySQL 一致 |
| 分页 | `LIMIT n OFFSET m` | 与 MySQL 一致 |
| 字符串拼接 | `CONCAT(a, b)` | 一致（**禁止** `\|\|` 运算符） |
| `INSERT ... ON DUPLICATE` | 不支持 | 改用 SELECT-then-INSERT/UPDATE |
| `MERGE INTO` | 支持 | 优先用业务层判断 |
| 关键字保留 | `USER`, `KEY` | 表/列名避免使用，或用反引号转义 |

---

## §8 反模式

| # | 反模式 | 违反等级 |
|---|--------|:------:|
| R1 | Service 里写 SQL 字符串 | Blocker |
| R2 | Mapper 接口上用 `@Select` / `@Insert` 注解（违反"强制 XML"） | Major |
| R3 | 1 个 Mapper 方法做多种 CRUD（违反单一职责） | Major |
| R4 | Mapper 返回领域对象（违反 H3） | Major |
| R5 | `${}` 直接拼用户输入（SQL 注入） | Blocker |
| R6 | 事务方法捕获并吞掉异常 | Blocker |

---

## §9 grep 自检（提交前 MUST 跑）

```bash
# 1. SQL 是否泄漏到 Service 层（应为 0）
git grep -nE "\b(SELECT|INSERT|UPDATE|DELETE)\s" -- \
  '*/src/main/java/**/service/**/*.java' \
  '*/src/main/java/**/application/**/*.java' \
  | grep -v test

# 2. JdbcTemplate 残留（应为 0）
git grep -n "JdbcTemplate" -- '*/src/main/java'

# 3. MyBatis 注解 SQL 残留（应为 0）
git grep -nE "@(Select|Insert|Update|Delete)\(" -- '*/src/main/java/**/mapper/*.java'

# 4. ${} 使用扫描（每条命中都需人工确认是否经白名单）
git grep -nE '\$\{[^}]+\}' -- '*/src/main/resources/mapper/**/*.xml'
```

---

## §10 生效时点

| 阶段 | 行为 |
|------|------|
| **S3** 动键盘前 | developer **MUST** 读本 skill；新增 Mapper 必须按 §2 命名、§3 结构 |
| **S4** 单元测试 | 每个 Mapper **MUST** 有 H2 单元测试覆盖（至少 1 个 select + 1 个 update 路径） |
| **S5** 代码评审 | code-reviewer **MUST** 跑 §9 的 4 条 grep；任意命中按 §1/§8 等级处理 |
| **G3** 准入 | gate-reviewer 抽查 1 个新 Mapper 验证 §1 H1~H6 全合规 |
