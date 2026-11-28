---
name: service-interface-separation
description: "Service interface and implementation separation specification for modular backend architectures."
title: Service 接口与实现分离规范
skill-id: service-interface-separation
owner: developer
scope: [S2, S3, S5]
status: Active
version: v1.0.0
date: 2026-05-11
applies-to:
  - corebanking-* 全部业务模块
  - 横切模块中对外暴露 Service 的部分（如 auth）
depends-on:
  - harness-conf/skills/solution-architect/tech-stack-baseline.md
---

# Service 接口与实现分离规范 v1.0.0

> 本规范规定 corebanking 工程内 Service 层「接口 / 实现」分离的命名、包位置、注入、测试约束。
> **目的**：让模块对外暴露稳定契约（接口 + DTO），实现细节可独立演进。

---

## §1 命名

### 1.1 硬约束

| 角色 | 命名规则 | 示例 |
|------|---------|------|
| Service 接口 | `I<业务名词>Service`，**必须** `I` 前缀 | `IAccountService`、`ITransferService` |
| Service 实现 | `<业务名词>ServiceImpl`，1 接口 1 默认实现 | `AccountServiceImpl` |
| 多实现场景 | `<业务名词>ServiceImpl<Variant>`，Variant 为业务/技术变体 | `AccountServiceImplCache` |

### 1.2 反模式

- `AccountService` / `AccountServiceInterface` / `AbstractAccountService` 作为对外契约名
- 接口名带技术后缀（`AccountServiceJdbc` / `AccountServiceMyBatis`）—— 技术细节应留在 Impl
- 一个接口存在 2 个 `Impl` 后缀的默认实现（必须用 Variant 区分或合并）

---

## §2 注入规则

### 2.1 硬约束

| 场景 | 必须注入 | 禁止注入 |
|------|---------|---------|
| Controller → Service | 接口 `IXxxService` | `XxxServiceImpl` |
| Service → Service | 接口 | Impl |
| 单元测试 | 接口（Mock 接口） | Impl（除非显式测试 Impl 内部辅助方法） |

### 2.2 注入方式

- **构造器注入优先**（便于 final 字段 + 单测无 Spring 容器）
- 字段注入 `@Autowired` 仅在测试基类或框架强制场景使用
- Setter 注入仅在循环依赖兜底（且循环依赖本身视为架构异味，需单独评审）

### 2.3 反模式

```java
// 反模式 1：注入 Impl
@Autowired
private AccountServiceImpl accountServiceImpl;

// 反模式 2：字段名指向 Impl
@Autowired
private IAccountService accountServiceImpl;

// 正确
private final IAccountService accountService;

public TransferServiceImpl(IAccountService accountService) {
    this.accountService = accountService;
}
```

---

## §3 多实现

### 3.1 触发场景

仅以下场景允许 1 接口多实现：

1. **测试替身**：生产 `XxxServiceImpl` + 测试 `XxxServiceInMemoryImpl`（`@Profile("test")`）
2. **技术变体**：带缓存 vs 不带缓存

### 3.2 硬约束

- 多实现必须使用 `@Qualifier("xxx")` **明确**指定，**禁止**依赖字段名隐式绑定
- 每个 Impl 必须用 `@Service("qualifierName")` 显式命名

### 3.3 示例

```java
@Service("accountService")
public class AccountServiceImpl implements IAccountService { ... }

@Service("accountServiceCache")
@ConditionalOnProperty(name = "cache.enabled", havingValue = "true")
public class AccountServiceImplCache implements IAccountService { ... }

// 调用方
@Autowired
@Qualifier("accountService")
private IAccountService accountService;
```

---

## §4 测试

### 4.1 硬约束

- 每个 Service 接口**至少** 1 个单元测试，Mock 掉 Mapper / 依赖后验证业务路径
- `Impl` 类的 `public` 方法**必须** 100% 在接口中有对应声明（避免 Impl 偷偷扩展契约）
- 单元测试**必须** 通过接口调用（而非反射或强转 Impl）

### 4.2 测试覆盖率基线

| 维度 | 基线 | 评审要求 |
|------|------|---------|
| Service 接口方法覆盖 | 100% 有对应单测 | G3 准入项 |
| Service 业务分支覆盖 | ≥ 80% | code-reviewer 检查 |
| Impl 类行覆盖 | ≥ 70% | qa-tester 报告项 |

### 4.3 测试示例骨架

```java
class AccountServiceImplTest {

    @Mock private AccountMapper accountMapper;
    @Mock private AccountConverter converter;

    @InjectMocks private AccountServiceImpl impl;

    private IAccountService service;   // 通过接口调用

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        service = impl;   // 上转型，强制只用接口方法
    }

    @Test
    void should_return_account_when_exists() {
        // given ... when ... then ...
        AccountDTO dto = service.findById(1L);   // 接口调用
        ...
    }
}
```

---

## §5 反模式清单

| # | 反模式 | 危害 | 处置档位 |
|---|--------|------|---------|
| AM-1 | 接口中塞实现细节参数（`Connection` / `HttpServletRequest` / `JdbcTemplate`） | 契约被实现技术绑死，无法替换实现 | Blocker |
| AM-2 | Impl 中新增接口未声明的 `public` 方法 | 调用方绕过契约直接依赖 Impl，破坏分层 | Major |
| AM-3 | `api` 包出现 `@Service` / `@Transactional` 注解 | 契约包被 Spring 框架污染 | Major |
| AM-4 | 注入 `XxxServiceImpl` 而非接口 | 实现暴露，违反分层 | Blocker |
| AM-5 | 同接口存在 2 个无 `@Qualifier` 的实现 | Spring 启动报 `NoUniqueBeanDefinitionException` | Blocker |
| AM-6 | 用 `instanceof XxxServiceImpl` 在调用方做类型判断 | 调用方知道实现细节，等同于直接耦合 Impl | Major |
| AM-7 | 接口方法返回 Domain 对象（如 `AccountDO` / `AccountEntity`） | 跨层泄漏内部领域模型，应返 DTO | Major |

---

## §6 grep 自检

提交前**必跑**以下 grep，命中即按表中档位处置：

### 6.1 注入 Impl 检测

```bash
git grep -nE "@Autowired[^;]*ServiceImpl[ ;]" -- 'corebanking-*/src/main/java/**/*.java'
```
- 命中 ≥1 → **Blocker**

### 6.2 字段名隐式绑定 Impl 检测

```bash
git grep -nE "private\s+\w+Service\s+\w+ServiceImpl\s*;" -- 'corebanking-*/src/main/java/**/*.java'
```
- 命中 ≥1 → **Major**

### 6.3 api 包内禁用注解检测

```bash
git grep -nE "@(Service|Component|Transactional|Autowired|Repository)\b" -- 'corebanking-*/src/main/java/**/api/**/*.java'
```
- 命中 ≥1 → **Major**

---

## §7 生效时点

| 阶段 | 强制行为 |
|------|---------|
| S2 架构设计 | solution-architect 必须给出每个 Service 接口的方法签名（参数 + 返回 + 异常），写入 ADR |
| S3 编码 | developer 按 ADR 给出的接口签名落地，Impl **不得**擅自扩展接口外的 `public` 方法 |
| S5 评审 | code-reviewer 执行 §6 全部 grep 自检 + 人工核 §5 反模式 |
| G2 准入 | gate-reviewer 抽样 1~2 个 Service，验证 §2 注入规则 |
| G3 准出 | qa-tester 提供 §4.2 覆盖率报告 |
