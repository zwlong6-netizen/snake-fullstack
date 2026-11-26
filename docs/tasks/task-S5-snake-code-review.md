# 任务书 · S5 贪吃蛇网站独立代码评审

**Task ID**：`TASK-20261127-005`
**派发时间**：2026-11-27 00:12
**派发人**：项目经理（刘备）
**接单人（Bot）**：代码评审员（陆逊）
**任务阶段**：S5（独立代码评审）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 说明 |
|------|-------------|------|
| 源码目录 | `/Users/zwl/Desktop/test2/index.html`<br>`/Users/zwl/Desktop/test2/js/`<br>`/Users/zwl/Desktop/test2/css/` | 开发工程师（关羽）全量交付的前端工程源码 |
| 单元测试 | `/Users/zwl/Desktop/test2/tests/` | 88 项断言覆盖率自测套件 |
| 单测报告 | `/Users/zwl/Desktop/test2/docs/testing/snake-unit-test-report-2026-11-27.md` | 用例通过率 100% |
| 架构设计说明书 | `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.0.md` | 四层分层架构、DDD+OOP 类定义与契约单一真源 |
| 需求规格说明书 | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md` | 业务功能验收标准（FR-001 ~ FR-011） |
| 评审规则 | `/Users/zwl/.orca/shared-harness/rules/01-stage-entry-exit.md` §S5 | S5 准入与准出检查规范 |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | 当前阶段 `S5` |

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/reviews/code/S5-snake-code-review-2026-11-27.md` | 新建 | 独立代码审查报告：<br>1. 交付物基本面与物理存在性核对；<br>2. 逻辑正确性与业务规则审查（蛇身长逻辑、网格边界与自咬判定、输入防抖队列）；<br>3. 架构与设计一致性审查（四层分层合规性、DDD 聚合根与值对象封装、Tell Don't Ask）；<br>4. 安全性与容错健壮性审查（`textContent` 防 XSS、`localStorage` 捕获兜底、无痕模式内存降级、`AudioContext` 交互唤醒）；<br>5. 性能与资源生命周期审查（60 FPS 主循环累加器、Canvas 重绘开销、内存泄漏防范）；<br>6. 发现的问题清单与改进建议（Blocker/Major/Minor/Suggestion）；<br>7. 明确评审结论（Pass / Conditional Pass / Reject）及 G3 风险档位建议（低风险 Low / 中风险 Medium / 高风险 High）。 |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 评审报告落盘至 `/Users/zwl/Desktop/test2/docs/reviews/code/S5-snake-code-review-2026-11-27.md` 且结构规范
- [ ] 审查结论严格明确为 `Pass`、`Conditional Pass` 或 `Reject`，且给出 G3 门禁风险档位建议
- [ ] 针对纯前端单机版的核心约束进行重点复核：零外部后端依赖、静态双击直开、防 XSS 渲染
- [ ] 若存在 Blocker 问题必须详细定位至具体文件与行号并附带修复建议

**MUST NOT**：
- [ ] 不得将报告写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 18:00 (Asia/Shanghai) | `S5-snake-code-review-2026-11-27.md` 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

评审完成后，请通过以下命令回传 PM，以便立即驱动后续流转（通过则推进 G3 门禁裁决或进入 S6 系统测试）：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[S5完成] 贪吃蛇网站独立代码评审已交付" --body "评审报告：/Users/zwl/Desktop/test2/docs/reviews/code/S5-snake-code-review-2026-11-27.md，评审结论：<Pass | Conditional Pass | Reject>，G3 档位建议：<Low | Medium | High>。"
```
