---
name: review-output-guide
description: "Standardized code review report format, severity classification (Blocker/Major/Minor), and security checklist."
title: code-review 报告输出规范
skill-id: code-reviewer.review-output-guide
owner: code-reviewer
scope: project-local
status: Baseline
version: v1.0.0
date: 2026-05-11
applies-to: [S5, G3]
source-of-truth:
  - docs/reviews/code/S5-code-review-2026-04-25.md
  - docs/reviews/code/S5-code-review-2026-04-25-retry1.md
  - harness-conf/rules/03-role-mapping.md §2.4
---

# code-review 报告输出规范 v1.0.0

> 本 skill 面向 **code-reviewer（陆逊）**，固化两件事：
> 1. **Minor 合并规范**：同级同类 Minor 合并为 1 条，避免 9 条 Minor 散列让 developer 无从下手；
> 2. **报告结构**：作为 S5 评审报告的输出骨架。
>
> 与 rules 的关系：`03-role-mapping.md §2.4` 已将"Minor 合并""可一键复制修复 snippet"列为 code-reviewer 的 MUST；`01-stage-entry-exit.md §S5` 将"代码评审"列为 S5 MUST 准出项。本 skill 是这些 MUST 的可执行细则。

---

## 1. Minor 合并规范（MUST）

### 1.1 为什么要合并

批次 1 S5 评审出了 9 条 Minor，分散在 6 个文件、涉及命名 / 注释 / 硬编码 / 格式化 4 类问题。developer 反馈"不知道先改哪一个，改完一条又发现同类还在别处"。**根因是同类问题被散列展示，缺少归类视图**。

### 1.2 合并规则

| 规则 | 具体做法 |
|------|---------|
| 归类轴 | 按"**问题类别**"归类，不按文件归类 |
| 类别字典 | 命名 / 注释 / 格式化 / 硬编码常量 / 过度日志 / 重复代码 / 无效代码 / 其他 |
| 单条容量 | 每个类别 1 条 Minor，条目下列出全部 `文件:行号` 位置 |
| 上限 | 合并后 Minor 总数不得超过 **5 条**；超过则必须抽象为"技术债务条目"登记到下一迭代，不再在本次 Review 中列 |
| 顺序 | 按"预估修复耗时"升序排列，方便 developer 批量处理 |

### 1.3 合并模板

```markdown
## 🔵 Minor

### Minor-1: 命名风格不一致（驼峰 vs 下划线混用）
**涉及位置**（5 处）：
- `com/bank/.../AccountService.java:42` — `user_id` 应为 `userId`
- `com/bank/.../TransactionDao.java:17` — `tx_id` 应为 `txId`
- `com/bank/.../TransactionDao.java:55` — `tx_id` 同上
- `com/bank/.../AccountController.java:89` — `customer_Id` 应为 `customerId`
- `test/.../AccountServiceTest.java:120` — `expected_result` 应为 `expectedResult`

**统一修复建议**：
```java
// 统一为 Java 驼峰命名；数据库列名保持下划线，仅在 @Result / ResultMap 映射
private String customerId;  // ← 字段
@Result(column = "customer_id", property = "customerId")  // ← 映射
```

**预估耗时**：10 min（IDE 重命名一键完成）
```

### 1.4 反模式（禁止）

```markdown
## 🔵 Minor  <!-- 错误示范：散列 9 条 -->

- [AccountService.java:42] 变量名不规范
- [TransactionDao.java:17] 变量名不规范
- [TransactionDao.java:55] 变量名不规范
- [AccountController.java:89] 变量名不规范
- [AccountServiceTest.java:120] 变量名不规范
- [AccountService.java:88] 缺注释
- [TransactionDao.java:102] 缺注释
...
```

---

## 2. 每条问题必须附"可执行修复"（MUST）

### 2.1 三选一：snippet / 定位 / 思路

对每条 Blocker / Major，必须附以下之一：

| 类型 | 适用 | 示例 |
|------|------|------|
| **snippet** | 修复边界清晰的代码问题 | 给出 `- 旧代码` + `+ 新代码` 的 diff 片段 |
| **定位+思路** | 架构级问题不适合给 snippet | 精确指出"在 XXX 方法插入 YYY helper 调用，helper 签名为 ..." |
| **方法签名重构建议** | 接口设计问题 | 给出目标方法签名 + 调用方适配点清单 |

### 2.2 反模式（禁止）

```markdown
## 🔴 Blocker

- 授权校验缺失。【建议修改】  <!-- 错：没有定位、没有思路 -->
- 异常处理有问题。             <!-- 错：连文件都没指 -->
```

### 2.3 正确示范

```markdown
## 🔴 Blocker

### B-1: 授权校验缺失 · `AccountServiceImpl.sameUnitTransfer`
**位置**：`AccountServiceImpl.java:142-168`

**问题**：`toAccount` 的锁定仅按 `account_id` 过滤，未校验 `customer_id`，攻击者可向任意已知 accountId 转入。

**修复 snippet**（可直接复制）：
```java
// BEFORE (L142-145):
Account toAcc = jdbcTemplate.queryForObject(
    "SELECT * FROM " + toTable + " WHERE account_id=? FOR UPDATE",
    accountRowMapper, toAccountId);

// AFTER:
Account toAcc = lockAccount(toTable, toAccountId, toCustomerId);
// lockAccount 内部：WHERE account_id=? AND customer_id=? FOR UPDATE
// 不匹配抛 BusinessException(3002, "账户不属于该客户")
```

**配套改动**：
- 方法签名需加 `toCustomerId` 入参 → Controller 调用方 L88 同步修改
- 错误码 3002 需在 `docs/design/registry/error-codes.md` 登记（若未登记）
```

---

## 3. 报告结构（整合版）

在代码评审报告的标准输出格式基础上，补充两个新段落：

```markdown
---
sync: required
entry_type: tasks
entry_id: <任务ID>
---

# 代码评审报告
- 评审范围：...
- 评审时间：YYYY-MM-DD
- 关联需求：Task <id>

## 0. 评审维度前置声明  ← 【新增】
（若本次变更为敏感路径 / 高风险档位，必填）
- 维度 1：性能（含 SQL 索引命中 / N+1 / 锁竞争）
- 维度 2：可维护性（含架构一致性 / 分层 / 命名）
- 维度 3：契约一致性（含错误码 / 字段长度 / 枚举）

## 🔴 Blocker
（每条必须含 snippet / 定位+思路 / 签名重构 三选一，见 §2）

## 🟡 Major
（同上）

## 🔵 Minor
（按 §1.2 合并规则，最多 5 条）

## 💡 Suggestion

## 架构一致性自检（必填）  ← 【新增，对齐 .codebuddy/agents/code-reviewer.md "架构维度评审能力"】

- [ ] SQL 未泄漏到 Service：✅ / ❌（证据：`<file>:<line>` 或命中行数 0）
- [ ] JdbcTemplate 无遗留（白名单外）：✅ / ❌
- [ ] **前后端接口路径一致性**：前端 `api.js` 路径与后端 Controller 路径逐字比对，无偏差 ✅ / ❌
- [ ] **前端功能完整性**：新增/修改页面对照契约表，功能点全覆盖 ✅ / ❌

> 任意 1 项 ❌ → 下文"风险档位建议"自动上调（至少 C 档，不允许 A 档）

## 风险档位建议（G3 专属输入）

## 评审结论

## 同步评论体
```

---

## 4. 自检清单（出报告前）

- [ ] Minor 是否按 §1.2 合并？合并后 ≤ 5 条？
- [ ] 每条 Blocker / Major 是否附 snippet 或定位+思路？
- [ ] 若为高风险档位，§0 评审维度声明是否已填？
- [ ] 风险档位建议段落是否齐全（变更行数 / 模块 / 敏感路径 / 建议档位）？
- [ ] **架构一致性自检 4 项是否已跑（SQL/JdbcTemplate/前后端路径/功能完整）？任一 ❌ 是否已触发档位上调？**
- [ ] 同级同类问题是否有漏判？

**任一为否，禁止提交 S5 报告。**

---

## 5. 衔接点

| 阶段 | 衔接方式 |
|------|---------|
| S3/S4 编码 | developer 按 `harness-conf/skills/developer/implementation-checklist.md` 自检 |
| S5 评审 | 本 skill 作为 code-reviewer 主参考 |
| G3 高档 | gate-reviewer 按 §3 报告结构逐段核对，重点校验 §0 声明 |
| 下迭代 | 合并后剩余的同类 Minor → 技术债务条目，pm 登记到 `progress.md` |
