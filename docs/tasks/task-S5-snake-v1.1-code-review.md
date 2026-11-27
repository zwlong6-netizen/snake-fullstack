# 任务书 · S5 贪吃蛇网站 v1.1 独立代码评审

**Task ID**：`TASK-20261127-014`
**派发时间**：2026-11-27 09:10
**派发人**：项目经理（刘备）
**接单人（Bot）**：代码评审员（陆逊）
**任务阶段**：S5（独立代码评审 v1.1）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 说明 |
|------|-------------|------|
| 源码目录 | `/Users/zwl/Desktop/test2/index.html`<br>`/Users/zwl/Desktop/test2/js/`<br>`/Users/zwl/Desktop/test2/css/` | 关羽交付的 v1.1 全量源码 |
| 单元测试 | `/Users/zwl/Desktop/test2/tests/` | 111 项断言覆盖自测套件 |
| 单测报告 | `/Users/zwl/Desktop/test2/docs/testing/snake-v1.1-unit-test-report-2026-11-27.md` | 用例通过率 100% |
| 架构设计说明书 | `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.1.md` | v1.1 架构单一真源 |
| 需求规格说明书 | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.1.md` | 验收标准基准 |
| 评审规则 | `/Users/zwl/.orca/shared-harness/rules/01-stage-entry-exit.md` §S5 | S5 评审规范 |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | 当前阶段 `S5 (v1.1)` |

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/reviews/code/S5-snake-code-review-v1.1-2026-11-27.md` | 新建 | 独立代码审查报告（v1.1）：<br>1. 交付物基本面核对；<br>2. **纯前端单机离线开箱即玩专项复核**（【重点注意】：核查 `index.html` 是否直接引入了 `<script type="module" src="js/main.js">`，在用户直接双击 `file:///` 打开时是否会因浏览器的 origin=null CORS 策略导致脚本被拦截不执行？若存在该隐患，必须指出并要求提供打包兼容单机运行方案）；<br>3. Lookahead Audio 调度器与音色合成算法审查；<br>4. 粒子对象池 0 GC 性能与生命周期审查；<br>5. 屏幕微震（±3px/150ms）人机工程安全性审查；<br>6. XSS 与本地存储 Schema 兼容性审查；<br>7. 结论（Pass / Conditional Pass / Reject）及 G3 档位建议（Low / Medium / High）。 |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 评审报告落盘至 `/Users/zwl/Desktop/test2/docs/reviews/code/S5-snake-code-review-v1.1-2026-11-27.md` 且结构规范
- [ ] 审查结论严格明确为 `Pass`、`Conditional Pass` 或 `Reject`，并给出 G3 风险档位建议
- [ ] 严谨审查单机运行可行性（本地直开与静态托管兼容性）

**MUST NOT**：
- [ ] 不得将报告写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 18:00 (Asia/Shanghai) | `S5-snake-code-review-v1.1-2026-11-27.md` 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

评审完成后，请通过以下命令回传 PM，以便立即驱动 G3 门禁裁决或进入 S6 系统测试：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[S5完成] 贪吃蛇网站 v1.1 独立代码评审已交付" --body "评审报告：/Users/zwl/Desktop/test2/docs/reviews/code/S5-snake-code-review-v1.1-2026-11-27.md，评审结论：<Pass | Conditional Pass | Reject>，G3 档位建议：<Low | Medium | High>。"
```
