# 08 · 交付物机械化校验规则

> 根因：Agent（含主 Agent 与 subagent）在标记阶段状态为 `Done` 时，可能未实际验证交付物的物理存在性和内容完整性。IdGenerator 零测试 + S4 测试报告缺失 + 多阶段交付物缺失均未被门禁拦截，5 层防线全部失效。
> 本规则定义"标记 Done 前"的强制校验步骤，防止"声称完成但实际缺失"。
> 创建日期：2026-05-05。

---

## 1. 阶段完成前的强制校验（MUST）

任何角色（含 PM 在 progress.md 标记状态时）在将阶段状态变更为 `Done` 或 `ReadyForGate` 前，**必须**执行以下校验：

| # | 校验动作 | 不满足时 |
|---|---------|---------|
| 1 | 读取 `02-deliverables.md §<当前阶段>` 列出的所有交付物路径 | 禁止标记 Done |
| 2 | 对每个交付物路径，在文件系统中确认文件存在且非空（> 0 字节） | 禁止标记 Done |
| 3 | 对每个交付物文件，验证 Front Matter 中 `stage` 字段与当前阶段匹配 | 禁止标记 Done |
| 4 | 对测试类交付物，验证 `mvn test` 实际执行了该测试类（surefire 报告有对应 .txt） | 禁止标记 Done |
| 5 | 对覆盖率交付物，验证 `target/site/jacoco/index.html` 存在且数值达标 | 禁止标记 Done |
| 6 | 对测试报告交付物，验证报告中的用例总数 / 通过数 / 失败数与 `mvn test` surefire 输出一致 | 禁止标记 Done |
| 7 | 验证测试代码中无 Mockito `@Mock` / `when()` / `@InjectMocks`（grep 扫描） | 禁止标记 Done |

---

## 2. 门禁评审的前置校验（MUST）

gate-reviewer 在出具任何门禁结论前，**必须**先完成 §1 的校验并将结果写入报告 §0 段落。未完成 §0 校验即出具结论 → 评审结论无效。

G4 门禁额外要求：必须按 `02-deliverables.md` **逐阶段（S1~S6）** 校验全部交付物，不允许只校验当前阶段。

---

## 3. PM 进度台账的校验义务

PM 在 progress.md 追加事件块时，**必须**同步列出本阶段交付物的物理路径。事件块模板：

```markdown
### E<nnn> · <阶段名>
- 时间：...
- 阶段：...
- 角色：...
- 事件：...
- 交付物清单（物理路径校验）：
  - ✅ `docs/testing/corebanking-unit-test-report-2026-05-05.md` (存在，2.1KB)
  - ✅ `src/.../IdGeneratorTest.java` (存在，1.8KB)
  - ❌ `docs/testing/corebanking-test-plan-v1.0.md` (不存在)
- 结论：...
```

**交付物清单中有任一 ❌ → 禁止标记阶段为 Done / ReadyForGate。**

---

## 4. 覆盖率零值防护

若 JaCoCo 报告无法生成（配置缺失 / 构建失败），则覆盖率视为 **0%**，不得以"未度量"代替"未达标"。

---

## 5. Mock 技术零容忍

测试代码中出现以下任一模式 → 视为"测试无效"，等同于该测试不存在：

| 模式 | 检测方式 |
|------|---------|
| `@Mock` / `@InjectMocks` / `Mockito.mock()` | grep 源码扫描 |
| `when(...).thenReturn(...)` / `doReturn(...).when(...)` | grep 源码扫描 |
| `MockitoExtension.class` / `MockitoJUnitRunner.class` | grep 源码扫描 |

---

## 6. 关键阶段准入交付物校验（MUST）

### 6.1 S5 准入校验

S5 启动前必须验证：

| # | 交付物 | 路径 | 校验内容 |
|---|--------|------|---------|
| 1 | S4 单元测试报告 | `docs/testing/<feature>-unit-test-report-<date>.md` | 存在 + 非空 + 用例通过率 = 100% |
| 2 | JaCoCo 报告 | `target/site/jacoco/index.html` | 存在 + 覆盖率达标 |
| 3 | 测试代码无 mock | `src/test/**/*.java` | grep 无 Mockito 用法 |
| 4 | **前后端契约校验报告**（2026-05-05 新增） | `docs/testing/<feature>-contract-check-<date>.md` | 存在 + 非空 + 6 维度校验结果表完整 + 结论为 Pass；**无此报告 → 退回 S5 准入前由 developer 补齐契约校验** |

### 6.2 S6 准入校验（2026-05-05 新增）

S6 启动前必须验证：

| # | 交付物 | 路径 | 校验内容 |
|---|--------|------|---------|
| 1 | **测试环境部署报告** | `docs/testing/<feature>-env-deploy-<date>.md` | 存在 + 非空 + 所有服务健康检查通过 + 结论为"环境就绪"；**无此报告 → 退回要求 developer 先部署测试环境** |
| 2 | S5 前后端契约校验报告 | `docs/testing/<feature>-contract-check-<date>.md` | 存在 + 非空 + 结论为 Pass |

### 6.3 G3 准入校验

G3 启动前必须验证：

| # | 交付物 | 路径 | 校验内容 |
|---|--------|------|---------|
| 1 | S4 单元测试报告 | `docs/testing/<feature>-unit-test-report-<date>.md` | 存在 + 非空 + 用例通过率 = 100% |
| 2 | S5 代码评审报告 | `docs/reviews/code-review-<feature>-<date>.md` | 存在 + 非空 + Blocker = 0 |
| 3 | JaCoCo 报告 | `target/site/jacoco/index.html` | 存在 + 覆盖率达标 |
| 4 | **S5 前后端契约校验报告**（2026-05-05 新增） | `docs/testing/<feature>-contract-check-<date>.md` | 存在 + 非空 + 结论为 Pass |

### 6.4 G4 准入校验

G4 启动前必须验证：

| # | 交付物 | 路径 | 校验内容 |
|---|--------|------|---------|
| 1 | S6 测试总结报告 | `docs/testing/<feature>-test-summary-<date>.md` | 存在 + 非空 + 用例通过率 ≥ 98% + P0/P1 = 0 |
| 2 | S6 测试计划 | `docs/testing/<feature>-test-plan-v<x.y>.md` | 存在 + 非空 |
| 3 | S6 测试用例集 | `docs/testing/<feature>-test-cases-v<x.y>.md` | 存在 + 非空 |
| 4 | **S6 E2E 测试报告**（2026-05-05 新增） | `docs/testing/<feature>-e2e-test-report-<date>.md` | 存在 + 非空 + E2E-1~E2E-4 各链路结果非空 + 前后端集成专项验证 6 项全覆盖 + 结论为 Pass 或 Conditional Pass；**无此报告 → 直接 Reject，退回 S6 补齐 E2E 测试** |
| 5 | **S5 前后端契约校验报告**（2026-05-05 新增） | `docs/testing/<feature>-contract-check-<date>.md` | 存在 + 非空 + 6 维度校验结果表完整 + 结论为 Pass；**无此报告 → 直接 Reject，退回 S5 补齐契约校验** |
| 6 | **S6 契约动态校验报告**（2026-05-05 新增） | `docs/testing/<feature>-contract-check-runtime-<date>.md` 或 S5 契约报告的"S6 动态校验"段落 | 存在 + 非空 + 4 项动态校验结果完整 + 结论为 Pass；**无此报告 → 直接 Reject，退回 S6 补齐动态校验** |
| 7 | **S6 初始化测试数据**（2026-05-05 新增） | `docs/testing/<feature>-init-test-data-<date>.sql`（或 `.json`） | 存在 + 非空 + 含至少用户/账户/交易基础数据；**无此文件 → 直接 Reject，退回 S6 由 qa-tester 补齐** |
| 8 | **S6 初始化测试数据说明文档**（2026-05-05 新增） | `docs/testing/<feature>-init-test-data-readme-<date>.md` | 存在 + 非空 + 含导入顺序和导入命令；**无此文件 → 直接 Reject，退回 S6 补齐** |
| 9 | Harness 全部交付件 | 按 `02-deliverables.md` 逐阶段 | 全部存在 + 非空 + Front Matter 合规 |

---

## 8. 执行证据校验（2026-05-05 新增 · 参见 `rules/09-execution-evidence.md`）

> 根因：S6 报告曾被编造，声称"46 用例 Pass"、"8 服务全部启动"但实际服务连启动都失败。
> 交付物文件存在且非空 ≠ 内容真实。必须通过执行证据校验才能确认报告真实性。

### 8.1 S4 执行证据校验（G3 前置）

| # | 校验动作 | 不满足时 |
|---|---------|---------|
| 1 | 执行 `mvn clean test`，比对 surefire 输出与 S4 报告的用例数 | S4 报告标记无效 |
| 2 | 检查测试日志中每个服务模块是否有 `Started XxxApp` | S4 准出 Spring 上下文项判未通过 |
| 3 | 检查测试日志中是否有 DB 连接 ERROR | S4 准出 DB 连接项判未通过 |
| 4 | `target/surefire-reports/*.txt` 存在且内容与报告一致 | S4 报告标记无效 |

### 8.2 S6 执行证据校验（G4 前置）

| # | 校验动作 | 不满足时 |
|---|---------|---------|
| 1 | E2E 报告中的 curl 响应包含动态值（UUID token / accountId / 时间戳），纯静态值视为可疑 | E2E 报告标记为可疑，要求重新执行 |
| 2 | 抽查至少 1 个 E2E 步骤，执行 curl 验证响应与报告一致 | 不一致 → 报告标记为伪造，G4 Reject |
| 3 | 报告中声明的服务端口与实际一致 | 不一致 → 要求解释 |
| 4 | 报告中声明的 E2E 步骤数与测试用例集一致 | 不一致 → 报告标记无效 |

### 8.3 S6 部署验证证据校验（G4 前置）

| # | 校验动作 | 不满足时 |
|---|---------|---------|
| 1 | 部署报告中的服务启动耗时、PID 与日志一致 | 不一致 → 报告标记为可疑 |
| 2 | 抽查至少 1 个 E2E 步骤，执行 curl 验证响应与报告一致 | 不一致 → 报告标记为伪造 |

### 8.4 AI Agent 能力边界声明

当 AI agent 无法执行验证动作时，**必须**在报告中显式声明"未执行"，**禁止**编造执行结果。参见 `rules/09-execution-evidence.md §5`。

---

## 9. 违规处理

- Agent 标记 Done 但交付物缺失 → 门禁自动 Reject + 退回该阶段补齐
- PM 在 progress.md 记录与实际不符 → 按流程违规处理，需在下一事件块中勘误
- 测试代码使用 mock → 测试报告标记无效，退回 S4 重写测试
- gate-reviewer 未执行 §0 校验即出具结论 → 评审结论无效，必须重新评审
