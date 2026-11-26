# 任务书 · S6 贪吃蛇网站系统功能与端到端测试

**Task ID**：`TASK-20261127-007`
**派发时间**：2026-11-27 00:17
**派发人**：项目经理（刘备）
**接单人（Bot）**：测试工程师（赵云）
**任务阶段**：S6（系统与功能测试）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 说明 |
|------|-------------|------|
| 源码与页面入口 | `/Users/zwl/Desktop/test2/index.html`<br>`/Users/zwl/Desktop/test2/js/`<br>`/Users/zwl/Desktop/test2/css/` | 前端全套工程资产，支持本地直接打开或静态服务托管 |
| 自动化单元测试 | `/Users/zwl/Desktop/test2/tests/run-tests.js` | 88 项领域与存储断言测试套件（运行方式：`node tests/run-tests.js`） |
| 需求规格说明书 | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md` | 业务需求与验收标准（FR-001 ~ FR-011，NFR-001 ~ NFR-007）单一真源 |
| 架构设计说明书 | `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.0.md` | 技术实现与接口契约基准 |
| G3 门禁裁决报告 | `/Users/zwl/Desktop/test2/docs/reviews/gate/G3-snake-code-2026-11-27.md` | G3 中风险扫描 Pass 裁决（司马懿出具） |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | 当前阶段 `S6` |

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/testing/snake-web-test-summary-2026-11-27.md` | 新建 | 系统与功能测试总结报告：<br>1. **测试执行概览**（用例总数、通过数、失败数、通过率）；<br>2. **自动化测试执行结果**（`node tests/run-tests.js` 实际运行日志与断言覆盖）；<br>3. **功能特性测试验证矩阵**（逐条对照 FR-001 ~ FR-011：经典网格移动、进食生长、撞墙/自咬碰撞、难度速度梯度、皮肤切换、排行榜 Top 10 持久化与清空、Web Audio 8-bit 音效与静音、移动端触控/手势与响应式）；<br>4. **非功能与安全异常测试**（XSS 输入防护、存储数据损坏自动重置、Safari 无痕模式内存降级、页面切后台自动暂停）；<br>5. **缺陷记录与闭环跟踪**（Blocker=0, Major=0）；<br>6. **明确测试验收结论**（Pass / Conditional Pass / Reject），给出进入 G4 终审的建议。 |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 报告落盘至 `/Users/zwl/Desktop/test2/docs/testing/snake-web-test-summary-2026-11-27.md` 且内容完整
- [ ] 执行自动化测试 `node tests/run-tests.js`，通过率必须为 100%（88/88 断言全过）
- [ ] 核心功能用例执行率 100%，通过率 100%，无遗留 Blocker 或 Major 级缺陷
- [ ] 逐项对齐 PRD 验收标准，确认“纯前端单机版、零外部依赖”约束得到验证

**MUST NOT**：
- [ ] 不得将报告写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 18:00 (Asia/Shanghai) | `snake-web-test-summary-2026-11-27.md` 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

测试完成后，请通过以下命令回传 PM，以便立即启动 **G4 发布准入门禁评审（终审）**：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[S6完成] 贪吃蛇网站系统功能与端到端测试已交付" --body "测试报告：/Users/zwl/Desktop/test2/docs/testing/snake-web-test-summary-2026-11-27.md，测试结论：<Pass | Conditional Pass | Reject>，请安排 G4 终局门禁评审。"
```
