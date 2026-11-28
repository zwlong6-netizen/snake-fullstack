# 01 · 各阶段准入/准出标准

本规则定义每个阶段（`S1~S6` + `G1`、`G2`、`G3`、`G4`）的 **Entry Criteria（准入）** 与 **Exit Criteria（准出）**。`gate-reviewer` 以此为唯一评判依据；其他角色在启动阶段前先行自查。

> 约定：`MUST` = 不满足则直接 `Reject`；`SHOULD` = 不满足计入 `Conditional Pass` 的整改条件；`MAY` = 可选项。

> 门禁强度速查：
> - **G1 / G2 / G4** 强制执行；
> - **G3** 按变更风险档位动态决定（高/中/低），判定规则见 `00-workflow.md §4`。

---

## S1 · 需求分析

### 准入（Entry）
- `MUST` 业务方或 `pm` 已提供项目目标陈述（1 段以上）。
- `MUST` 已存在 `docs/requirements/` 目录（不存在由 `requirement-analyst` 创建）。

### 准出（Exit）
| # | 检查项 | 级别 |
|---|--------|------|
| 1 | PRD 文件已生成（见 `02-deliverables.md` §S1） | MUST |
| 2 | 所有核心功能均有"验收标准 / Acceptance Criteria"字段 | MUST |
| 3 | 所有非功能需求（性能、安全、可用性）已量化或显式标注"不适用" | MUST |
| 4 | `@open-question` 条目数 ≤ 3 | SHOULD |
| 5 | 需求优先级（P0/P1/P2）已标注 | MUST |
| 6 | 风险登记表已提交 | SHOULD |
| 7 | **限界上下文清单与映射图**（MUST·轻量 DDD）：PRD 包含限界上下文清单表（职责 + 边界声明）+ 上下文映射图（Mermaid，标注 U/D / INT / SW） | MUST |
| 8 | **统一语言表**（MUST·轻量 DDD）：按限界上下文分组的术语定义表，跨上下文同名异义术语已标注歧义说明 | MUST |
| 9 | **聚合识别清单**（MUST·轻量 DDD）：含聚合根 / 标识 / 聚合内实体 / 值对象 / 状态机 / 跨聚合引用 | MUST |
| 10 | **跨聚合一致性需求表**（SHOULD·轻量 DDD）：标注源聚合 / 目标聚合 / 一致性要求（强一致/最终一致） / 触发场景 / 架构建议 | SHOULD |

---

## G1 · 需求门禁

### 准入
- `MUST` S1 所有 MUST 级准出项已声称完成（由 `requirement-analyst` 提交"准出自查表"）。

### 准出（即是否批准进入 S2）
| # | 检查项 | 判定逻辑 | 级别 |
|---|--------|---------|------|
| 1 | 需求完整性 | 所有功能/非功能需求文档齐全 | MUST |
| 2 | 需求一致性 | 无自相矛盾；跨模块引用一致 | MUST |
| 3 | 可测试性 | 每条需求的验收标准可转化为测试用例 | MUST |
| 4 | 干系人确认 | PRD 中显式标注业务方确认状态（`已确认` / `待确认` / `异议`） | **SHOULD**（POC/Demo 场景下非必须，但不满足计入 Conditional Pass 整改条件） |
| 5 | 遗留风险可接受 | 未闭合的 `@open-question` 不阻塞 S2 启动 | MUST |
| 6 | **DDD 建模完整性**（轻量 DDD） | 限界上下文清单、统一语言表、聚合识别清单三项齐全；无"无处安放"的功能点；无未标注的跨上下文同名异义术语；聚合根间只通过 ID 引用 | MUST |

**决策映射**：
- 全部 MUST ✅ 且 SHOULD 无重大瑕疵 → `Pass`
- 1~2 项非关键不足（含 SHOULD 未满足） → `Conditional Pass`（限期整改）
- 任一 MUST 项不满足 → `Reject`

---

## S2 · 架构/功能设计

### 准入
- `MUST` G1 结论为 `Pass` 或 `Conditional Pass`。
- `MUST` PRD 最新版本号已锁定（记录 commit 或文件快照）。

### 准出
| # | 检查项 | 级别 |
|---|--------|------|
| 1 | 架构设计文档已生成（见 `02-deliverables.md` §S2） | MUST |
| 2 | 模块划分与 PRD 功能对应（附可追溯矩阵） | MUST |
| 3 | 关键技术选型有明确依据（性能/安全/成本） | MUST |
| 4 | 核心接口契约已定义（字段、类型、约束、错误码） | MUST |
| 5 | 数据模型已定义（含索引策略） | MUST |
| 6 | 关键风险点（性能/一致性/安全）已有应对方案 | MUST |
| 7 | POC 或方案验证（对未使用过的技术） | SHOULD |
| 8 | **限界上下文落地表**（MUST·DDD+OOP）：PRD 限界上下文 → 模块映射表 + 上下文映射落地图，参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §5.1` | MUST |
| 9 | **领域模型设计**（MUST·DDD+OOP）：领域模型类图 + 聚合根行为清单 + 值对象设计清单 + 仓储接口设计清单 + 领域服务设计清单，参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §5.2` | MUST |
| 10 | **OOP 原则检查表**（MUST·DDD+OOP）：SOLID + 封装 + 不可变 + Tell Don't Ask 逐条检查，参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §5.3` | MUST |
| 11 | **四层架构合规**（MUST·DDD+OOP）：依赖方向 Interface → Application → Domain ← Infrastructure 正确；Domain 层无框架依赖；聚合根无 public setter；值对象用 record，参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §6.3` | MUST |
| 12 | **设计文档上传**：完整架构方案已上传，文档首段含源头需求 URL，形成双向关联 | MUST |
| 13 | **设计对齐纪要落盘**：`solution-architect` 已与 `developer` 完成一次设计对齐，纪要已落盘（含接口契约 / 数据模型 / 错误码 / 事务边界 / 异常处理约定 5 项对齐清单 + developer 确认签字；**POC 下签字豁免，纪要落盘即可**） | MUST |
| 14 | **ADR 代码事实对齐签字页**：每一份新建或修订的 ADR 在提交 G2 评审前，必须在 ADR 文末附"§代码事实对齐"章节，逐条列出本 ADR 所依赖的**代码现存事实**（文件路径 + 行号 + 关键符号），并由 `developer` 实查代码后以"✅ 已核对一致 / ❌ 不一致"签字确认；任何 ❌ 条目必须在 ADR 正文或补充 ADR 中消化，禁止带 ❌ 进入 G2。（由 solution-architect 与 developer 共同维护）。**未附此签字页的 ADR 一律 G2 Reject，不予 Conditional Pass。**（**POC 下签字页豁免，代码事实核对即可，不触发 Reject**） | MUST |

---

## G2 · 设计门禁

### 准入
- `MUST` S2 所有 MUST 级准出项声称完成。

### 准出
| # | 检查项 | 判定逻辑 |
|---|--------|---------|
| 1 | 架构合理性 | 无明显过度设计 / 设计不足 |
| 2 | 技术可行性 | 无未验证的高风险技术 |
| 3 | 安全设计 | 已覆盖身份、授权、数据传输、敏感数据存储 |
| 4 | 可测试性 | 接口与模块均可被独立测试 |
| 5 | 与需求追溯性 | PRD 所有 P0/P1 需求在设计中均有承接 |
| 6 | **DDD 建模落地完整性**（DDD+OOP） | 限界上下文 → 模块映射表齐全；每个 PRD 聚合根都有充血领域模型设计；聚合根行为覆盖 PRD 全部业务规则；无贫血模型退化的设计。检查清单参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §6.1` |
| 7 | **OOP 原则合规**（DDD+OOP） | SOLID + 封装 + 不可变 + Tell Don't Ask 逐条检查通过；Domain 层无框架依赖；聚合根无 public setter。检查清单参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §6.2` |
| 8 | **四层架构合规**（DDD+OOP） | 依赖方向正确；Application Service 无业务逻辑；DO 不泄露到 Domain 层；DTO 隔离到位。检查清单参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §6.3` |
| 9 | **ADR 代码事实对齐签字页** | 每一份进入 G2 评审范围的 ADR（新建或修订）必须附"§代码事实对齐"章节；所有列明的代码事实条目由 `developer` 实查代码后逐条标记为 ✅；任何 ❌ 条目必须在 G2 前消化。`gate-reviewer` 在 G2 首评时首项检查此签字页，缺失或含 ❌ 一律 Reject。 |

**决策映射**：同 G1。

---

## S3 · 功能开发

### 准入

> **执行顺序**：以下 7 条 MUST 项必须按编号顺序**串行**通过——前一项未通过不得启动后一项。任何跳序视为 PM 调度失职。

- `MUST` **① G2 结论为 `Pass` 或 `Conditional Pass`**（门禁前置）。
- `MUST` **② 架构设计文档版本已锁定**（无锁定版本则 S3 无对齐基线）。
- `MUST` **③ 开发环境/分支策略已就绪**（由 `pm` 确认；环境未就绪会让后续 push 步骤失败）。
- `MUST` **④ 字面量契约对齐核查**已完成：`pm` 在派发 S3 任务书前，必须按 [`02-deliverables.md §跨文档字面量单一真源`](./02-deliverables.md) 列出的 5 类字面量（错误码 / 字段长度 / 时间格式 / 枚举取值 / ID 生成规则）对 PRD / 架构设计 / 接口契约 / 数据模型四处做逐项比对；发现不一致必须回退到 S1/S2 修订真源文件，不得让 `developer` 在编码时"现场兜底"。核查结果以表格形式附在 S3 任务书中。5 类清单的定义、维护职责、真源文件**以 `02-deliverables.md` 为单一真源**，本条仅触发核查动作。
- `MUST` **⑤ 设计对齐纪要已落盘**：S2 产出的"设计对齐纪要"已由 `solution-architect` 落盘；未落地则 S3 不得启动。（放在 ⑥ 前：若纪要未落，⑥ 的"上游把关"缺少对齐依据。）
- `MUST` **⑥ developer 上游把关已 Pass**：`developer` 已按 `harness-conf/skills/developer/upstream-gatekeeping-and-ddd-oop-landing.md §3–§5` 对 PRD DDD 建模（6 项）+ 架构设计 DDD+OOP 落地（22 项）+ 反模式信号（8 项）逐条复核，输出 `Pass` 结论并以任务评论落盘；`Reject` 时 `pm` 须派回对应上游角色消化，S3 不得启动。
- `MUST` **⑦ 任务建单就绪**：`pm` 已为每个批次建任务（`story_id` / owner / 起止日期 / 输入输出清单 / 字面量核查表 / 安全 checklist 全部填完）；任务 URL 回链到本地任务书 Front Matter 的 `task-url:` 字段。（必须在 ④ 字面量核查表 + ⑤ 设计对齐纪要落地后才能建单，否则任务字段不齐。）
- `MUST` **⑧ 前后端接口契约对齐确认已签署**：`developer`（前端 + 后端）在启动编码前，必须共同阅读 S2 产出的接口契约文档（如 `deposit-api-contract-v1.0.md`），逐条确认：① 本批次需实现的所有 API 路径已在契约中定义；② 请求方法（GET/POST/PUT/DELETE）与契约一致；③ 请求参数名、类型、必填性与契约一致。**若发现契约缺失或前后端理解不一致，必须在 S3 启动前反馈 `solution-architect` 修订契约，禁止编码时"现场发明路径"**。确认结果以签字（评论落盘）形式附在 S3 任务书中（2026-05-12 新增 · 根因：前端调用 `GET /api/v1/accounts` 而后端未实现该路径，导致 S6 暴露 500 异常）。**POC 下签字豁免，前后端在任务评论中确认对齐即可，不签字不触发 Reject。**

### 准出
| # | 检查项 | 级别 | POC 精简调整 |
|---|--------|------|-------------|
| 1 | 按模块拆分的实现代码已提交到约定分支 | MUST | — |
| 2 | 代码结构与架构设计一致 | MUST | — |
| 3 | 编译/构建通过（无编译错误） | MUST | — |
| 4 | Lint 通过（遵循项目 Java 代码规范 + `java-code-commenting-standard.md`） | MUST | — |
| 5 | 无 `TODO`/`FIXME` 遗留在 P0 路径上 | SHOULD | — |
| 6 | 依赖库版本已锁定（`pom.xml` parent 版本管理） | MUST | — |
| 7 | **代码已 push 到代码仓库**：功能代码编译通过后，`developer` 已主动 push 本批次所有 commit 到代码仓库对应分支；禁止"本地等评审再 push"。 | MUST | **POC 下本地代码即可，不强制 push** |
| 8 | **commit ↔ 需求关联**：本批次每条 commit 的 message 含 `--story=<ID>` / `--task=<ID>`；push 后在对应任务评论中已更新"本批次 push 状态"（分支 / commit hash / CI URL）。 | MUST | **POC 下豁免** |
| 9 | **DDD+OOP 落地合规**（若架构设计采用 DDD 四层）：Domain 层零框架依赖（grep 自查通过）、聚合根无 public setter、值对象用 `record`、仓储接口在 Domain 层签名面向领域对象、Application Service 无业务规则 if-else、`@Transactional` 挂在 Application 层、DTO/DO 隔离到位。详见 `harness-conf/skills/developer/upstream-gatekeeping-and-ddd-oop-landing.md §6` 与 `harness-conf/skills/developer/implementation-checklist.md §2.6 / §4 自检表`。 | MUST | **POC 下降级为 SHOULD，允许贫血模型** |
| 10 | **端口与架构文档一致**：所有 `application.yml` 的 `server.port` + `vite.config.js` 的 `server.port`，与 `docs/design/corebanking-architecture-v1.0.md §5.3 端口分配表` 逐项一致；**不一致即 S3 准出未通过，不得进入 S4** | MUST | — |
| 11 | **双通道功能覆盖完整**：对照 PRD §2.12 角色-功能矩阵，每个"USER 支持 + TELLER 支持"的双通道功能点，前端 USER 页面和 TELLER 页面**均有对应 UI 入口**；TELLER 代客四件套（存款/取款/转账/流水查询）不可遗漏；**任一通道遗漏即 S3 准出未通过，不得进入 S4** | MUST | — |
| 12 | **前后端契约自测已通过**：`developer` 在 S3 编码完成后、提交 S4 前，必须执行一次"契约自测"——后端通过 SpringDoc/OpenAPI 在线文档（`/swagger-ui.html`）核对所有实现的 Controller 路径与 S2 契约一致；前端核对所有 `api/*.js` 中的调用路径与 S2 契约一致。**自测发现的路径缺失、方法不匹配、参数名不一致等问题必须在 S3 内修复，不得带入 S4**。自测结果以简要表格形式记录在代码仓库的 `docs/testing/<feature>-contract-selfcheck-<date>.md` 中，或在 S3 任务评论中落盘（2026-05-12 新增 · 根因：后端未实现 `GET /api/v1/accounts` 而前端已调用，S5/S6 均未能拦截）。 | MUST | **POC 下可简化为前端/后端各自在任务评论中声明"所有 API 路径已与契约对齐"，但仍强制不可跳过** |

---

## S4 · 单元测试

### 准入
- `MUST` S3 代码已可编译、可运行。

### 准出
| # | 检查项 | 级别 | POC 精简调整 |
|---|--------|------|-------------|
| 1 | 单元测试全部通过 | MUST | — |
| 2 | **POC 模式：单元测试总数 ≤ 30 条**，仅覆盖业务主干流程（登录→查询→开户→存取→转账→销户），不强制覆盖率门槛、不要求边界/安全/枚举遍历类用例（2026-05-07 更新 · 根因：POC 演示效率优先，332 条测试跑完 S6 都没结束） | MUST | — |
| 3 | 测试用例命名清晰、可独立运行 | MUST | — |
| 4 | 无被临时 `skip` 的用例（若有必须在交付物中说明原因） | MUST | — |
| 5 | **禁止使用任何 mock 技术**：所有测试必须调用真实接口（`@SpringBootTest` + H2），禁止 Mockito `@Mock` / `when()` / `@InjectMocks`；外部依赖用嵌入式替代（H2 替代 MySQL、WireMock 替代外部 HTTP）而非 mock（2026-05-05 新增 · 根因：IdGenerator 被 mock 绕过导致 DDL 长度溢出上线） | MUST | — |
| 6 | **单元测试报告已生成**（`docs/testing/<feature>-unit-test-report-<date>.md`）且必备段落齐全（用例统计 + 覆盖率 + 未覆盖清单 + 跳过用例说明） | MUST | **POC 下覆盖率段落改为"记录即可"，不强制数值门槛** |

---

## S5 · 代码 Review

### 准入
- `MUST` S3 代码与 S4 单元测试已提交。
- `MUST` **S4 单元测试报告已生成且全部通过**（报告路径：`docs/testing/<feature>-unit-test-report-<date>.md` 存在且非空，报告显示用例通过率 = 100%；2026-05-05 新增 · 根因：S4 无测试报告也可进入 S5，导致 IdGenerator 零测试未被门禁拦截）。
- `MUST` `mvn clean test` BUILD SUCCESS。
- `SHOULD` API 接口测试（集成/冒烟）已通过，核心主干接口全部可通（POC 轻量模式，2026-05-07 降级）。
- `MUST` **前后端契约校验已执行**：`developer` 必须执行前后端契约逐项比对，产出契约校验报告 `docs/testing/<feature>-contract-check-<date>.md`；校验维度必须包含 7 项（路径 / 方法 / 参数 / 响应 / 枚举 / 错误码 / Token），其中 **"路径存在性"为 MUST 级维度**——即契约中定义的每条 API 路径必须在后端 Controller 中有对应 `@RequestMapping`/`@GetMapping`/`@PostMapping` 实现，且前端 `api/*.js` 中有对应调用；**任一路径缺失即视为契约校验未通过，S5 不得进入 S6**。POC 模式下其他 6 个维度可简化为记录即可，但"路径存在性"不可降级（2026-05-12 更新 · 根因：`GET /api/v1/accounts` 后端未实现导致 S6 500 异常）。

### 准出
| # | 检查项 | 级别 | POC 精简调整 |
|---|--------|------|-------------|
| 1 | **必须** spawn `code-reviewer` subagent 执行评审（见 `00-workflow.md §3B`） | MUST | — |
| 2 | **POC 轻量级 Review**：仅扫描业务主干路径（登录→查询→开户→存取→转账→销户），聚焦逻辑正确性 + 架构一致性，不要求完整安全评审/性能评审/测试充分性评审（2026-05-07 更新 · 根因：POC 演示效率优先，完整 5 维度评审耗时过长） | MUST | — |
| 3 | Blocker 问题数 = 0 | MUST | **POC 下仅"影响运行和演示的卡点技术问题"算 Blocker；架构设计偏差（如贫血模型、DTO 无校验）降级为 Major** |
| 4 | 架构一致性评审通过（与 S2 设计一致） | MUST | **POC 下降级为 SHOULD，允许架构偏差作为后续技术债记录** |
| 5 | **前后端接口路径一致性已复核**：`code-reviewer` 在评审中必须专项检查——对比 S2 接口契约文档中的 API 路径清单与代码实际实现：① 后端 Controller 中每条 `@RequestMapping`/`@GetMapping`/`@PostMapping` 路径是否在契约中有定义（防止"后端私自新增未契约路径"）；② 契约中定义的每条路径是否在后端有实现（防止"前端调用但后端缺失"，如 `GET /api/v1/accounts`）；③ 前端 `api/*.js` 中的调用路径是否与契约一致。**路径不一致必须记为 Major 以上问题，不得遗漏**（2026-05-12 新增 · 根因：`GET /api/v1/accounts` 后端未实现导致 S6 500 异常）。 | MUST | — |
| 6 | **S5 报告已回写**：`code-reviewer` 已将 S5 报告摘要（含结论、档位建议、Top 3 问题）评论到对应任务。 | MUST | — |

> S5 的评审报告由 `code-reviewer` subagent 输出，落盘为 `docs/reviews/code-review-<feature>-<date>.md`。
> 评审报告**必须**包含"风险档位建议"段落（字段见 `00-workflow.md §4.1`），供 G3 档位仲裁使用。
> **未 spawn code-reviewer 即进入 S6 → 视为流程违规，必须回退到 S5**。

---

## G3 · 代码准入门禁（分级执行）

> **触发规则**：由 `code-reviewer` 在 S5 结束时提交档位建议，`gate-reviewer` 复核后决定执行强度。
> **档位单一真源**：档位触发条件 / 处理方式 / 落盘要求以 [`04-gate-policy.md §6.1`](./04-gate-policy.md) 为唯一权威来源；本节只定义每档的"准出检查项"，不再复述触发条件。

### 准入
- `MUST` S5 代码 Review 已出具结论，且 Blocker = 0。
- `MUST` S4 单元测试全部通过，覆盖率达标。
- `MUST` **S4 单元测试报告已生成且全部通过**（报告路径：`docs/testing/<feature>-unit-test-report-<date>.md` 存在且非空，用例通过率 = 100%；2026-05-05 新增 · 根因：G3 曾在无测试报告的情况下通过，IdGenerator 零测试未被拦截）。
- `MUST` **S5 代码评审报告已生成**（报告路径：`docs/reviews/code-review-<feature>-<date>.md` 存在且非空，含 Blocker/Major/Minor 分级与整改结论；2026-05-05 新增 · 同上根因）。
- `MUST` CI（构建 + Lint + 单元测试）最新一次运行为绿。
- `MUST` `code-reviewer` 提交的"风险档位建议"字段完整（变更行数 / 模块列表 / 敏感路径枚举）。

### 档位分流准出

#### 高风险档位 · 完整 G3
| # | 检查项 | 判定逻辑 | 级别 | POC 精简调整 |
|---|--------|---------|------|-------------|
| 1 | 档位复核 | `gate-reviewer` 独立复核档位判定无误 | MUST | — |
| 2 | CR 报告完整性 | `code-reviewer` 报告覆盖所有 MUST 维度（逻辑/安全/架构/测试） | MUST | **POC 下仅覆盖逻辑正确性 + 安全基线（SQL 注入/硬编码凭据），架构/性能/测试充分性可跳过** |
| 3 | 测试证据充分 | UT 覆盖率 ≥ 90%（核心账务路径 ≥ 95%），关键分支有用例 | MUST | **POC 下改为 SHOULD，仅记录测试通过即可，不强制覆盖率数值** |
| 4 | 敏感路径审计 | 涉及资金/账务/鉴权的改动有二次审计证据（含安全规则合规） | MUST | **POC 下仅审计安全规则合规（SQL 注入/硬编码凭据/越权访问），其他降级为记录** |
| 5 | 回归影响分析 | `developer` 提交《回归影响分析》说明变更涉及的上下游模块 | MUST | **POC 下豁免** |
| 6 | 不可回滚操作方案 | 涉及数据迁移/不可回滚操作的有回滚预案或补偿方案 | MUST | **POC 下豁免（H2 内存库无数据迁移场景）** |
| 7 | 性能基线比对 | 关键路径无性能回退（或显式说明可接受） | SHOULD | **POC 下豁免** |

#### 中风险档位 · 轻量 G3（Checklist 扫描，仅判定 MUST）
| # | 检查项 | 级别 | POC 精简调整 |
|---|--------|------|-------------|
| 1 | CR 结论为 Pass 或 Conditional Pass 且整改已闭合 | MUST | — |
| 2 | CI 最新运行为绿 | MUST | **POC 下改为本地构建通过即可** |
| 3 | UT 覆盖率达标（≥ 80%） | MUST | **POC 下改为 SHOULD，仅记录测试通过** |
| 4 | 无 Blocker 遗留 | MUST | **POC 下仅"影响运行和演示的卡点技术问题"算 Blocker** |

> 轻量 G3 不要求完整报告，但**必须**在 `docs/status/progress.md` 登记结论（Pass / Reject）、耗时、核对人。

#### 低风险档位 · 免审（`GateSkipped`）
| # | 检查项 | 级别 |
|---|--------|------|
| 1 | 命中 `04-gate-policy.md §6.1` 低风险档位触发条件（变更行数 < 300 行且不涉及业务逻辑；不涉及敏感路径枚举） | MUST |
| 2 | `code-reviewer` 明确标注"免审建议"且 `gate-reviewer` 复核同意 | MUST |
| 3 | 在 `docs/status/progress.md` 登记"G3 免审"条目，含依据与复核人 | MUST |

**档位决策映射**：
- 档位存疑 → **向上取档**（不得向下）。
- 拆小 PR 规避档位 → 按整体累计变更重新判定。
- 档位由 `developer` / `pm` 自行声明 → **一律 Reject**。

---

## S6 · 功能测试

### 准入
- `MUST` G3 已执行（高/中风险）或已正式免审（低风险，`GateSkipped`）。
- `MUST` **本地测试环境已由 developer 部署就绪**：`developer` 必须启动 Spring Boot 后端服务和前端服务，验证服务健康检查通过（后端端口可达 + H2 数据库已初始化），环境部署报告 `docs/testing/<feature>-env-deploy-<date>.md` 存在且非空；**环境未就绪 → S6 不得启动用例执行，qa-tester 不得开始测试**。
- `MUST` **H2 属于常驻服务**：一旦启动后保持运行，不在 S6 结束时关停，后续阶段（G4/交付/复验）可直接复用，除非收到用户明确关停指令。
- `MUST` **S5 前后端契约校验报告已存在且全部通过**（2026-05-05 新增 · 根因：S6 E2E 才暴露的契约问题本应在更早阶段拦截；若 S5 契约校验未通过就进入 S6，等于重复 S5 遗留的集成债务）：`docs/testing/<feature>-contract-check-<date>.md` 存在且非空 + **7 个校验维度（路径存在性 / 方法一致性 / 参数 / 响应 / 枚举 / 错误码 / Token）**，其中 **"路径存在性"和"方法一致性"必须为 Pass**——即契约中定义的每条 API 路径和方法必须在后端 Controller 中有实现、在前端 `api/*.js` 中有调用；**任一路径或方法不匹配 → 退回 S5 补齐，不得跳过进入 S6**（2026-05-12 更新 · 根因：`GET /api/v1/accounts` 后端未实现导致 S6 500 异常）。
- `MUST` **S6 必须强制使用 Team 模式执行**：`qa-tester` 不得作为独立子 agent 直接启动，必须先由 `team-lead` 创建 team（如 `s6-smoke-test-team`），再通过 Task 工具 spawn team member 方式启动；**未使用 Team 模式 → S6 执行无效，必须重建 team 重新执行**。POC 精简下允许单 team 单 agent，但仍强制要求走 Team 模式（2026-05-12 更新）。

### 准出
| # | 检查项 | 级别 | POC 精简调整 |
|---|--------|------|-------------|
| 1 | 用例执行率 ≥ 95% | MUST | **POC 下改为 9 条冒烟测试全部执行即可** |
| 2 | 用例通过率 ≥ 98% | MUST | **POC 下改为 9 条冒烟测试全部通过即可** |
| 3 | P0/P1 缺陷遗留数 = 0 | MUST | **POC 下改为"影响演示的卡点缺陷 = 0"** |
| 4 | **9 条冒烟测试全部通过**（POC 模式：柜员登录→客户列表→账户查询→存款→取款→转账→流水查询→开户→前端页面，见 `unit-testing-spec.md §8.2`，不跑安全反例）（2026-05-07 更新 · 根因：POC 演示效率优先，安全反例在 POC 阶段非必要） | MUST | — |
| 5 | 测试总结报告已产出 | MUST | — |
| 6 | 与 PRD §验收标准逐条对齐 | MUST | **POC 下改为与主干流程对齐即可** |
| 7 | **S6 缺陷已登记**：S6 发现的每个缺陷已建独立 Bug，并反挂源头需求。 | MUST | **POC 下改为记录到测试总结报告即可，不强制建独立 Bug** |
| 8 | **缺陷闭环完整**：S6 阶段建立的 Bug 必须完成闭环 —— `new → in_progress`（developer 接单）→ `resolved`（修复 + push + CI 通过）→ `closed`（qa-tester 复测通过）；P0/P1 Bug 若遗留在 `open` / `reopened` 状态，本项判定未通过。 | MUST | **POC 下豁免** |
| 9 | **测试全部通过后保留所有服务进程**：S6 所有测试全部通过后，**所有已启动的服务进程必须保持运行，不得停止任何一个服务**（包括但不限于后端 Spring Boot 服务 / 前端开发服务器）。**H2 属于常驻服务，一次启动后持续运行直到收到用户明确关停指令**。此要求的目的是：① 保留可验证的运行环境供 G4 评审复验；② 保留服务可用状态直接进入交付；③ 与生产环境"服务持续运行"保持一致。**任一服务被停止 → S6 准出未通过，必须重新启动全部服务并重新验证** | MUST | — |

---

## G4 · 发布准入门禁（强制）

> **这是最后一道刹车。G4 通过后方可对外发布/交付。无任何档位豁免。**

### 准入
- `MUST` S6 功能测试所有 MUST 级准出项已满足。
- `MUST` **S6 功能测试报告已生成且全部通过**（测试总结报告 `docs/testing/<feature>-test-summary-<date>.md` 存在且非空，用例通过率 ≥ 98%，P0/P1 缺陷 = 0；2026-05-05 新增 · 根因：G4 曾在无功能测试报告的情况下通过）。
- `MUST` 发布计划（Release Plan）已提交（含灰度策略、回滚方案、发布时间窗、责任人）。
- `MUST` 运维/部署就绪声明（环境、开关、配置、容量）。

### 准出
| # | 检查项 | 判定逻辑 | 级别 | POC 精简调整 |
|---|--------|---------|------|-------------|
| 1 | 发布计划完整性 | 含灰度比例 / 回滚 SOP / 监控指标 / 值守安排 | MUST | **POC 下豁免（无发布场景）** |
| 2 | 回滚可行性 | 每一项变更有可执行的回滚方案（代码 / 数据 / 配置） | MUST | **POC 下豁免** |
| 3 | 数据迁移验证 | 若涉及数据迁移，已完成预演并验证数据一致性 | MUST | **POC 下豁免（H2 内存库无迁移）** |
| 4 | 开关/配置核对 | 特性开关、配置项、密钥已按发布清单核对完毕 | MUST | **POC 下豁免** |
| 5 | 监控与告警就绪 | 关键指标监控与告警规则已配置并测试 | MUST | **POC 下豁免** |
| 6 | 合规与审计留痕 | 涉及资金/账务/鉴权的变更有独立审计记录 | MUST | **POC 下豁免** |
| 7 | 生产数据特征确认 | 测试环境与生产数据特征差异已评估，无阻塞性差异 | MUST | **POC 下豁免** |
| 8 | 灰度放量策略 | 放量节奏、观察窗、回退判据已明确 | SHOULD | **POC 下豁免** |
| 9 | 值守与应急联络 | 发布窗内值守人员与应急联络已就位 | MUST | **POC 下豁免** |
| 10 | **Harness 全部交付件完整性验证**：gate-reviewer 必须按 `02-deliverables.md` 逐阶段校验所有交付物物理存在、非空、Front Matter 合规；任一交付物缺失 → 本项 ❌ → 整体 Reject（2026-05-05 新增） | MUST | **POC 下按 02-deliverables.md §POC 精简条款执行，非 POC 交付物豁免** |

**决策映射**：同 G1。

> G4 评审报告落盘为 `docs/reviews/gate/G4-<feature>-<date>.md`，由 `gate-reviewer` 签字，`pm` 最终批准。

---

---

## 自查模板（各角色准出前必填）

```markdown
# <阶段> 准出自查表 · <YYYY-MM-DD>

角色：<role-name>
交付物：<路径列表>

| # | 检查项 | 是否满足 | 证据（文件/行号/截图） |
|---|--------|:-------:|----------------------|
| 1 | ...    | ✅/❌   | ...                  |

结论：□ 申请进入下一阶段  □ 申请门禁评审  □ 尚需整改
```
