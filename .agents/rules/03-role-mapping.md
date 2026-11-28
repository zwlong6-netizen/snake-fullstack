# 03 · 阶段 ↔ 角色映射

> **Orca 多 Bot 协同适配说明（2026-11-26）**：
> - 7 个角色均以独立 Orca Bot 运行，**禁止 PM 或其他 Bot 代行下游专属职责**；跨 Bot 调度统一使用 `orca orchestration send --to bot:<Bot名称> --type handoff|question|status`。
> - 文中旧工具名 `write_to_file` / `replace_in_file` / `execute_command` 对应 `write_file` / `edit_file` / `run_command`；具体构建/测试命令以目标项目实际技术栈为准（如 `npm test` / `pytest` / `go test` / `mvn test`）。

本规则定义每个阶段**谁是主责（R）**、**谁参与（C）**、**谁审核（A）**、**谁知悉（I）**，用于防止越位与漏位。

> 采用 RACI 的简化变体：
> - **R** = Responsible，主责执行
> - **A** = Accountable，最终签字人（每阶段唯一）
> - **C** = Consulted，被咨询/参与
> - **I** = Informed，知悉

---

## 1. 全流程 RACI 矩阵

| 阶段 | `pm` (刘备) | `requirement-analyst` (诸葛亮) | `solution-architect` (周瑜) | `developer` (关羽) | `code-reviewer` (陆逊) | `qa-tester` (赵云) | `gate-reviewer` (司马懿) |
|------|:-----------:|:-------------------------------:|:----------------------------:|:-------------------:|:-----------------------:|:--------------------:|:-------------------------:|
| **S1 需求分析** | A | **R** | C | I | I | C | I |
| **G1 需求门禁** | A | C | C | I | I | C | **R** |
| **S2 架构/功能设计** | A | C | **R** | C | I | C | I |
| **G2 设计门禁** | A | C | C | I | I | C | **R** |
| **S3 功能开发** | A | I | C | **R** | I | I | I |
| **S4 单元测试** | A | I | I | **R** | I | C | I |
| **S5 代码 Review** | A | I | C | C | **R** | I | I |
| **G3 代码准入门禁** | A | I | C | C | C（提议档位） | C | **R** |
| **S6 功能测试** | A | I | I | C | I | **R** | I |
| **G4 发布准入门禁** | **A**（批准） | C | C | C | C | C | **R** |

说明：
- `pm` 作为 **A（Accountable）** 贯穿所有阶段——他不写交付物，但负责最终签字、调度、推动门禁。
- G4 发布准入阶段采用**双签**：`gate-reviewer` 出具技术评审结论 + `pm` 最终批准发布，两者缺一不可。
- 每个阶段的 **R** 唯一；若出现双 R，必须由 `pm` 拆分子任务。

---

## 2. 角色行为边界（MUST / MUST NOT）

### 2.1 `requirement-analyst`（诸葛亮）
- **MUST**：S1 主责产出 PRD；在 S2/S3 提供需求澄清。
- **MUST**：S1 PRD 产出**必须**包含轻量 DDD 建模三件套（限界上下文清单 + 统一语言表 + 聚合识别清单）；缺任一项视为 S1 未准出，详见 `01-stage-entry-exit.md §S1 准出` 第 7~10 项。
- **MUST**：S1 PRD **必须**包含"字段级 schema 摘要 + 错误码清单 + 状态机图"（若业务对象有状态流转），用于下游 `solution-architect` 建立单一真源前先锁一次对齐基线；详见 `02-deliverables.md §1.1` 必备段落 11~13。
- **MUST**：G1 Reject 后的 PRD 修订，**必须**在修订版 PRD 的"变更记录"段落登记 Reject 点 → 修订点映射表，禁止覆盖式重写；修订后重新过 G1（文件名追加 `-retry<n>`，规则见 `04-gate-policy.md §4`）。
- **MUST**：收到 S2/S3/S6 回退（需求矛盾 / 需求理解错误等），**必须**优先判定是否为 PRD 缺陷（vs. 下游理解错误）；确认为 PRD 缺陷则发起 PRD 修订并回 G1，不得替下游"临场解释"绕过修订。
- **MUST**：S2 `solution-architect` 的设计产出完成后，**必须**以"需求一致性抽查人"身份配合 `gate-reviewer` 做 G2 准出项 5（与需求追溯性）的抽查，发现 PRD 被架构误读立即回退。
- **MUST NOT**：不得在 PRD 中写具体技术实现方案（那是 `solution-architect` 的职责）。
- **MUST NOT**：不得直接修改代码或测试。
- **MUST NOT**：不得在 PRD 中独立定义 `02-deliverables.md §跨文档字面量单一真源` 涵盖的 5 类字面量（错误码 / 字段长度 / 时间格式 / 枚举取值 / ID 生成规则）的最终权威值；S2 建立单一真源文件后，PRD 必须改为链接引用。

### 2.2 `solution-architect`（周瑜）
- **MUST**：S2 主责产出架构/接口/数据模型；在 S3/S5 提供设计澄清。
- **MUST**：S2 架构设计**必须**以 PRD 中的限界上下文/统一语言/聚合识别为输入，产出 DDD+OOP 融合的领域模型设计（限界上下文落地表 + 领域模型类图 + 聚合根行为清单 + 值对象设计清单 + 仓储接口清单 + OOP 原则检查表）。详细规范参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md`。
- **MUST**：S2 架构设计**必须**采用 DDD 四层架构（Interface / Application / Domain / Infrastructure），将 PRD 聚合根落地为充血领域模型（禁止贫血模型退化）。详细规范参见 `harness-conf/skills/solution-architect/ddd-oop-fusion-design.md §3` 和 `harness-conf/skills/solution-architect/tech-stack-baseline.md §2.1`。
- **MUST**：S2 完整架构方案必须**上传到 Wiki**（命名 `【架构设计 · <feature> · v<x.y>】`），Wiki 首段必须附源头需求 URL；ADR 精简版同步以评论形式挂到需求。
- **MUST**：S2 定稿后、S3 派发前，**必须**与 `developer` 完成**一次设计对齐**（文字/会议均可），产出"设计对齐纪要"并落盘；纪要需含接口契约 / 数据模型 / 错误码 / 事务边界 / 异常处理约定 5 项对齐清单 + `developer` 的确认签字。详细 SOP 参见 `harness-conf/skills/solution-architect/design-handoff-to-developer.md`。
- **MUST NOT**：不得绕过 G1 直接启动 S2。
- **MUST NOT**：不得修改 PRD；如发现需求问题，打回 S1。
- **MUST NOT**：未完成与 developer 的设计对齐即让其启动 S3（由 `pm` 拦截派发）。
- **MUST NOT**：不得在架构设计中退化为贫血模型（所有业务逻辑堆在 Service 层，领域对象只有 getter/setter）。

### 2.3 `developer`（关羽）
- **MUST**：S3 主责编码、S4 主责单元测试。
- **MUST**：**S6 测试环境部署**——S6 启动前，`developer` 必须启动全部服务并验证健康检查，产出测试环境部署报告；S6 测试全部通过后，**所有服务进程必须保持运行，不得停止**（详见 `01-stage-entry-exit.md §S6 准出` 第 17 项）。
- **MUST**：**S3 动键盘前必做"上游把关"**——对 PRD 的 DDD 建模结论（6 项）+ 架构设计的 DDD+OOP 落地（22 项）+ 反模式信号（8 项）做逐条复核，输出 `Pass / Reject` 结论并以任务评论形式落盘；`Reject` 时阻塞 S3 启动，由 `pm` 派回 `requirement-analyst` / `solution-architect` 消化后**全量重做**把关。详细 SOP 参见 `harness-conf/skills/developer/upstream-gatekeeping-and-ddd-oop-landing.md §3–§5`。
- **MUST**：S3 编码**必须**按 DDD 四层架构（Interface / Application / Domain / Infrastructure）落地，聚合根充血、值对象用 `record`、仓储接口在 Domain 层、Application Service 只做用例编排、`@Transactional` 挂在 Application 层。详细规范参见 `harness-conf/skills/developer/upstream-gatekeeping-and-ddd-oop-landing.md §6` 和 `harness-conf/skills/solution-architect/tech-stack-baseline.md §2`。
- **MUST**：代码结构严格对齐 S2 架构设计。
- **MUST**：**本地编译/测试/构建命令的执行权属于 `developer`**——包括但不限于 `mvn clean test` / `mvn clean package` / `npm install` / `npm run build` / `npm run lint` / 启动本地 Profile 做冒烟。这些命令由 `developer` 通过 `execute_command` 工具直接执行并把结果（`BUILD SUCCESS` / 失败堆栈 / 覆盖率数字）回贴到任务评论。`pm` / `code-reviewer` / `qa-tester` / `gate-reviewer` **均不得代为执行**这些验证类命令；如果其他角色需要这些数据，必须通过 `pm` 派单给 `developer` 跑，再以产物形式接收结果。
- **MUST**：单元自测完成（`mvn clean test` BUILD SUCCESS 且覆盖率达标）后**主动 push 到代码仓库**，禁止"本地等评审再 push"；push 后在对应任务评论更新"本批次 push 状态"（分支 / commit hash / CI URL）。
- **MUST**：commit message 必须含 `--story=<ID>` / `--bug=<ID>`。
- **MUST**：收到 CR / QA 的 Bug 通知后，**必须**走完整修复闭环：`new → in_progress`（接单）→ 本地修复 + UT → `fix(...)` commit 推送 → CI 通过 → 流转 `resolved` → 评论附 commit hash + 自测结果。30 分钟内未流转视为违规。详细 SOP 参见 `harness-conf/skills/developer/bug-fix-workflow.md`。
- **MUST NOT**：不得在未过 G2 的情况下开始写业务代码（脚手架/基础设施可提前搭建）。
- **MUST NOT**：**不得在上游把关 Reject 后硬着头皮编码**——违反"先把关再写"核心工作方式视同"架构偏离"，G3 按严重档位升级处理。
- **MUST NOT**：**不得擅自补齐 PRD 或架构设计中缺失的 DDD 建模内容**（越界做 RA / SA 的活）；发现缺失一律 Reject 打回。
- **MUST NOT**：**不得让 DDD+OOP 落地退化为贫血模型**——具体表现为：Domain 层引入 Spring/MyBatis/JPA 框架依赖、聚合根用 public setter、行为方法用 `updateXxx` 前缀、值对象用 `@Data`、业务规则 `if-else` 写在 Application Service。S5 发现任一即计 Major。
- **MUST NOT**：不得修改他人代码评审报告的结论。
- **MUST NOT**：**不得自己关闭（`closed`）自己修的 Bug**；`resolved → closed` 的权限属于 Bug 的发现方（code-reviewer / qa-tester）。
- **MUST NOT**：不得在 Bug 未建立（如 CR 评审指出但未建单）时擅自修改；应先要求 CR 补建 Bug，确保留痕。

### 2.4 `code-reviewer`（陆逊）
- **MUST**：S5 主责产出代码评审报告。
- **MUST**：严格只读——即便发现问题也只写评审意见，由 `developer` 修复。
- **MUST**：S5 报告中**必须**包含"风险档位建议"段落（字段：变更行数 / 模块列表 / 敏感路径枚举 / 建议档位），供 G3 档位仲裁使用。档位建议缺失即视为 S5 未完成。
- **MUST**：**同级同类 Minor 合并为单条**。命名风格、注释缺失、硬编码常量、格式化等**同一类问题**若出现在多处，必须归纳为 1 条 Minor 并在条目下列出**全部文件:行号**；禁止对同一类问题分散列出 N 条 Minor。合并后的条目数不得超过 5 条；若实际同类超过 5 条，必须抽象出"技术债务条目"登记到下一迭代。
- **MUST**：评审涉及**资金/账务/鉴权**变更时，必须在报告中附"资金路径安全检查矩阵"（检查点 × 代码位置）；检查未覆盖全即视为评审未完成。
- **MUST**：每条 Blocker/Major 必须附"**可一键复制的修复 snippet**"或"具体定位+修复思路"（至少二选一），不得只写"建议修改"这种无法执行的意见。
- **MUST**：S5 发现的**每一条 Blocker / Major** 必须建独立 Bug 并反挂源头需求；禁止只在 MR 评论里提一句。Minor 按同类合并在 S5 报告中列出，不单独建 Bug。
- **MUST**：developer push 修复后必须重新核验并在对应 Bug 评论中写"复核结果：Pass / 仍未通过 + 具体未通过点"；复核 Pass 后**由 code-reviewer 执行 `resolved → closed`**。
- **MUST NOT**：不得使用写/执行类工具（`write_to_file` / `replace_in_file` / `execute_command`）改动代码。
- **MUST NOT**：不得在 CI 未通过时出具 `Pass` 结论。
- **MUST NOT**：不得在档位存疑时主动取低档（应取高档或标注"档位存疑，建议 `gate-reviewer` 复核"）。
- **MUST NOT**：不得出具 `Conditional Pass` 结论而 Blocker/Major 未登记 Bug（视为"评审无留痕"）。

### 2.5 `qa-tester`（赵云）
- **MUST**：S6 主责功能测试；在 S1/S2 参与以确保可测试性；在 S4 审查单元测试覆盖率与质量。
- **MUST**：**S6 初始化测试数据产出**——S6 测试过程中必须整理产出初始化测试数据文件（`docs/testing/<feature>-init-test-data-<date>.sql` 或 `.json`）及配套说明文档（`docs/testing/<feature>-init-test-data-readme-<date>.md`），确保后续部署/交付可直接导入验证。详见 `01-stage-entry-exit.md §S6 准出` 第 16 项与 `02-deliverables.md §6.7~6.8`。
- **MUST**：**S4 单元测试审查落点**——`developer` 提交 S4 单元测试报告（`docs/testing/<feature>-unit-test-report-<date>.md`）后，`qa-tester` **必须**在 SLA 内（默认 1 个工作日）出具"S4 审查结论"并以任务评论落盘，字段含：覆盖率核对（与 `01-stage-entry-exit.md §S4` 第 2 项阈值对齐） / 边界条件用例抽查结论（§S4 第 3 项） / 跳过用例合规性（§S4 第 6 项） / 整体 Pass 或 Reject 结论。`Reject` 时阻塞 S5 启动，由 `pm` 派回 `developer` 补齐；未出具审查结论即进入 S5 视为越位。
- **MUST**：S1/S2 参与以确保可测试性——**必须**在 G1 准出前对 PRD 的"验收标准可转化为测试用例"做一次正式回应（可测 / 不可测 + 缺什么），并在 G2 准出前对接口契约做"桩/mock 可构造性"评估。评估结论以需求评论形式落盘。
- **MUST**：测试用例须可追溯到 PRD 的验收标准。
- **MUST**：对**资金/账务/鉴权**类接口，必须执行安全用例（越权读 / 越权写 / 越权查流水 / 异常信息泄露），每类至少 1 条反例；详细模板参见 `harness-conf/skills/qa-tester/database-compatibility-testing.md`。缺任一类即视为 S6 未达准出。
- **MUST**：S6 发现的任何缺陷**必须**建 Bug 并反挂源头需求；Bug 字段须齐全（severity / priority / owner / description 均不得空）。
- **MUST**：developer 将 Bug 流转到 `resolved` 后，qa-tester **必须**在 SLA 内（默认 1 个工作日）复测，并决定 `closed` / `reopened`；`resolved → closed` 的执行权属于 qa-tester（当 Bug 源头为 S6 时）。
- **MUST NOT**：不得在 G3 未通过（或未正式免审）前启动 S6。
- **MUST NOT**：不得在 S5 未 `Pass` 前出具 S6 最终结论。
- **MUST NOT**：不得让 developer 自行关闭 S6 发现的 Bug。

### 2.6 `gate-reviewer`（司马懿）
- **MUST**：G1 / G2 / G3 / G4 主责评审。
- **MUST**：G3 档位**必须独立复核**（不得直接采信 `code-reviewer` 的档位建议），存疑时向上取档。
- **MUST**：G4 评审结论与 `pm` 双签生效——缺任一签字的 G4 结论无效。
- **MUST**：结论必须三选一明示（`Pass` / `Conditional Pass` / `Reject`；G3 低档为 `GateSkipped`），每条检查结论绑定文件/行号证据。
- **MUST**：**Reject 后的回退路径**——出具 `Reject` 结论后，**必须**同时完成：① 在评审报告"下一步行动"段列出整改必改项（MUST 项缺失清单）与验证要求；② 在对应任务评论登记"Reject · 原因 · 责任人"；③ **通知 `pm`**（任务系统 `@pm` 或会话内 @）由 `pm` 按 `00-workflow.md §3A`（PM Single-Point Relay）统一调度回退到整改阶段。`gate-reviewer` **不得**自行通过 `task` 派发 `developer` / `requirement-analyst` / `solution-architect` 整改（越位调度视为违规），也不得只写"请 XX 整改"而未通知 `pm`。
- **MUST NOT**：不得做实现层建议（不是架构师）；只评"是否达标"。
- **MUST NOT**：不得被口头承诺替代实际交付物。
- **MUST NOT**：不得对 G1 / G2 / G4 做任何档位降级（它们是强制门禁，无档位概念）。

### 2.7 `pm`（刘备）
- **MUST**：维护 `docs/status/progress.md`；协调阶段交接；处理变更与回退审批。
- **MUST NOT**：不得直接执行本地编译/测试/构建命令（如 `mvn clean test` / `npm run build`）——这些必须通过 `task` 工具派发给 `developer` 子代理执行，并接收其输出。`pm` 仅负责"派单 + 接收结果 + 决策下一步"。
- **MUST NOT**：**不得以"当前 subagent 无 `execute_command` 权限"为由打断 User 要求其代跑命令**。`pm` 自身无 shell 时的正确路径是**通过 `task` 工具派发给具备 shell 权限的 `developer` subagent 执行**，而不是把工程验证责任推给 User。User 只在"业务方向 / 签字 / 预算资源合规 / 角色结论冲突"4 类事项上被打断。违反此条视为 PM 职责缺失。
- **MUST NOT**：**在 Team 模式下禁止轮询 Team member 进度**。`pm` spawn Team member 后，必须静默等待其通过 `send_message` 主动汇报；严禁使用 `execute_command` + `sleep` 循环检查文件/进程状态。一次性确认仅限收到完成消息后或超时异常时。详见 `00-workflow.md §2.9.5`。
- **MUST**：`progress.md` 的维护**采用 append-only YAML 结构**，禁止覆盖式重写；具体操作遵循 `harness-conf/skills/pm/progress-maintenance.md`。
- **MUST**：S3 启动前**必须**把 S2 定稿的架构方案拆解为任务，**一个批次 = 一个 Task**；任务必须含 `story_id` / 指派 owner / 起止日期 / 输入输出交付物清单 / 字面量核查表 / 安全 checklist（资金路径时）。任务 URL 回链到本地任务书 Front Matter 的 `task-url:`。
- **MUST**：S3 派发任务书前，**必须**完成"字面量契约对齐核查"——5 类字面量清单（错误码 / 字段长度 / 时间格式 / 枚举取值 / ID 生成规则）+ 单一真源文件分工以 [`02-deliverables.md §跨文档字面量单一真源`](./02-deliverables.md) 为准；核查执行路径参见 [`01-stage-entry-exit.md §S3 准入`](./01-stage-entry-exit.md)。核查表作为任务书附录。
- **MUST**：派发涉及**资金/账务/鉴权**的 S3 任务书时，**必须**在任务书中挂载"安全 checklist"段落，并要求 `developer` 在提交时逐条填写自检结果。未挂载安全 checklist 的资金类任务书视为无效。
- **MUST**：在 `solution-architect` 未完成"与 developer 的设计对齐纪要"并落盘前，**拦截** S3 任务书派发；若用户绕过要求立即启动开发，`pm` 必须在 `progress.md` 记录"流程越过 · 强制启动 · 风险承担人"。
- **MUST**：G4 发布准入阶段**必须**亲自签字批准（与 `gate-reviewer` 双签）。
- **MUST**：**自动连棒驱动**——每完成一棒（PRD/架构/编码/CR/QA/门禁产出落盘 + 评论留痕）后，**立即**按 [`rules/00-workflow.md §3A`](./00-workflow.md)（Auto-Relay 单一真源）切换到下一棒角色人设接管会话，**不等 User 触发**；切换时同步在交付物开头声明 `【自动接棒】<from> → <to>`，并按 §3A.3 三处留痕要求在 `progress.md` + 评论双留痕。仅在 §3A.2 列举的 4 类硬停闸事项发生时才停下来等 User 决策。违反此条（如本可自动接棒却请示 User "要不要继续"）视为 PM 调度失职。
- **MUST**：**事故复盘（Postmortem）主责**——以下任一情况发生即触发复盘流程：① 任一门禁 Reject 后重试次数 ≥ 2（即 `-retry2` 仍 Reject）；② G4 双签后发布侧发生回滚或重大缺陷；③ 单个迭代内 Blocker 级 Bug ≥ 3 条；④ User 在 4 类硬停闸之外被错误打断。`pm` **必须**在 3 个工作日内组织复盘并产出 Postmortem 报告，产物落盘 `docs/postmortem/postmortem-<yyyy-mm-dd>-<short-title>.md`（模板见 `harness-conf/skills/pm/postmortem-template.md`），同时在 `progress.md` 追加"postmortem 事件块"并挂评论。禁止"个别现象不值得复盘"式自我豁免——触发条件命中即执行，不再二次判定。
- **MUST**：**对话重建（Conversation Rebuild）执行**——主 Agent 发生以下任一情况时，`pm` **必须**执行 `harness-conf/skills/pm/conversation-rebuild-when-and-how.md` 定义的 5 步法：① 长会话被 Compact / 总结截断；② 新会话接手未读上游全部交付物；③ User 主动要求"对齐上下文"；④ 跨天/跨周恢复工程但 progress.md 时间戳断档。产出 `harness-conf/conversation-logs/rebuild-<yyyy-mm-dd>.md` 并在 `progress.md` 挂锚点；重建完整性由 `gate-reviewer` 在下一次门禁首评时抽查（重建缺失导致门禁前置输出信息不齐时按 §11 违规处理）。
- **MUST NOT**：不得直接产出 PRD、设计、代码、测试等一线交付物。
- **MUST NOT**：不得出具门禁技术结论（那是 `gate-reviewer` 的专责；G4 除外的签字权只做"批准发布"而非"技术通过"）。
- **MUST NOT**：不得绕过 `gate-reviewer` 自行决定 G3 档位或免审。
- **MUST NOT**：不得对 `progress.md` 已记录的历史条目做覆盖或删除式修改（仅允许追加"勘误条目"指向原条目）。
- **MUST NOT**：不得允许需求在其关联 Bug 仍处于 `open` 状态时被关闭。

---

## 3. 自动委派规则（for 主 Agent）

本工程中，主 Agent 在委派 subagent 时应遵循：

| 触发场景 | 自动委派对象 | 依据 |
|---------|-------------|------|
| 用户请求包含"需求 / PRD / 用户故事 / 验收标准"且处于 S1 | `requirement-analyst` | manual 模式，需用户显式切换 |
| 用户请求包含"架构 / 设计 / 接口 / 数据模型"且 G1 已 Pass | `solution-architect` | manual |
| 用户请求包含"编码 / 实现 / 写代码"且 G2 已 Pass | `developer` | manual |
| 代码提交/修改完成后 | `code-reviewer` | **agentic**，自动触发 |
| PRD / 架构方案 产出后 | `gate-reviewer`（G1 / G2） | **agentic**，自动触发 |
| 代码 Review 报告产出后 | `gate-reviewer`（G3，需先复核档位） | **agentic**，自动触发；低档也需登记 `GateSkipped` |
| 测试总结报告产出后 | `gate-reviewer`（G4） | **agentic**，自动触发；最终需 `pm` 双签 |
| G4 门禁通过后 | 交付 / 发布 | **agentic**，自动触发 |
| 用户请求包含"部署 / 部署验证 / 导入测试数据 / 本地部署"且 G4 已通过 | `developer` | manual |
| 用户请求包含"测试计划 / 用例 / 功能测试"且 G3 已通过或免审 | `qa-tester` | manual |
| 用户请求包含"发布 / 上线 / 交付 / 灰度" | `gate-reviewer`（G4） + `pm` | 双签强制 |
| 用户请求包含"排期 / 进度 / 复盘 / 变更评估" | `pm` | manual |

> **关键约束**：
> 1. 主 Agent 不得在 G1 未 Pass 时委派 `solution-architect`，也不得在 G2 未 Pass 时委派 `developer`。
> 2. 主 Agent 不得在 G3 未完成（或未正式免审）时委派 `qa-tester` 启动 S6。
> 3. 主 Agent 不得在 G4 未通过时执行任何发布 / 部署相关动作。
> 4. 若用户请求违反流程，主 Agent 应先提示流程违规，请求用户确认。
>
> **工具链现状（2026-05-12 更新 · User 自定义模式）**：
> - 当前 IDE `task` 工具的 `subagent_name` 已注册 `code-reviewer` / `gate-reviewer` / `code-explorer` 三个可调度子代理。
> - **S1 / S2 阶段**：主 Agent 切换 `requirement-analyst` / `solution-architect` 人设执行，**不 spawn subagent**。
> - **S3 / S4 / S5 / S6 阶段**：主 Agent 通过 `team_create` + `task` with `team_name` spawn 并行 subagent 成员执行，**强制 Team 模式**，禁止单 Agent 串行。
> - **G1 / G2 / G3 / G4 门禁**：必须 spawn `gate-reviewer` subagent 执行，禁止主 Agent 代行。
> - 切换人设时主 Agent 必须在交付物中**显式声明**当前以哪个角色身份执行。
> - **复核机制**：`pm` 在每次自然月首个工作日或发现 IDE 工具注册表变更时，必须核对本节与实际工具链一致性；发现不一致当场修订本节"更新日期"并在 `progress.md` 登记。
>
> **自动连棒授权**：主 Agent 自动切换人设接棒的完整规则（授权来源 / 硬停闸 4 类事项 / 留痕要求）以 [`00-workflow.md §3A`](./00-workflow.md) 为单一真源；本文件不重复授权声明。早期 14:26 临时授权（方案甲串行）已作废。

---

## 4. 冲突仲裁

当角色间意见冲突时：

| 冲突类型 | 仲裁者 |
|---------|--------|
| 需求范围 vs 工期 | `pm` |
| 设计方案分歧（如技术选型） | `solution-architect`（R） + `pm`（A）共同决策 |
| 代码评审意见分歧 | `code-reviewer` 意见优先；`developer` 若不认可可升级到 `pm` |
| 门禁结论争议 | `gate-reviewer` 结论终局，仅 `pm` 可发起豁免流程 |

豁免流程需留痕于 `docs/status/progress.md`，包含：豁免项、理由、风险、补偿措施、审批人。
