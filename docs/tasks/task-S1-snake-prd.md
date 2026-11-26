# 任务书 · S1 贪吃蛇网站需求分析与 PRD 编写

**Task ID**：`TASK-20261126-001`
**派发时间**：2026-11-26 23:53
**派发人**：项目经理（刘备）
**接单人（Bot）**：需求分析师（诸葛亮）
**任务阶段**：S1（需求分析）
**目标项目**：`test2`（贪吃蛇网站）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 说明 |
|------|-------------|------|
| 业务诉求 | User 发起 + Item 42 确认 | 启动「贪吃蛇网站」项目，定位为**纯前端单机版** |
| 核心范围约束 | Item 42 决策结论 | 经典贪吃蛇玩法 + 难度选择/主题皮肤 + 本地排行榜（`localStorage`），零后端依赖 |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | 当前阶段 `S1` |

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md` | 新建 | 结构化 PRD：项目背景与目标、用户角色与核心流程（含 Mermaid 流程图）、功能需求清单（核心玩法、计分与本地排行榜、难度/速度、皮肤/主题、音效/暂停/移动端适配等）、非功能需求（性能/兼容性/响应式）、本地存储数据结构定义（`localStorage` schema）、验收标准（AC） |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] PRD 文档落盘至 `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md` 且可读
- [ ] 严格遵循**纯前端单机版、零后端依赖**约束，不引入服务端 API 或数据库需求
- [ ] 包含清晰的功能需求编号（FR-xxx）、用户故事与可测试的验收标准（AC-xxx）
- [ ] 包含核心游戏状态流转 Mermaid 流程图（如：待机 → 游戏中 → 暂停 → 结束 → 重新开始）
- [ ] 明确定义 `localStorage` 数据结构（键名、字段类型、版本/容错处理）
- [ ] 无"合理"、"适当"、"TBD"等未收敛的模糊需求描述

**MUST NOT**：
- [ ] 不得将项目文档写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 12:00 (Asia/Shanghai) | `snake-web-prd-v1.0.md` 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

- 若发现必须由业务方决策的范围歧义，请立即通过以下方式通知 PM：
  `orca orchestration send --to bot:"项目经理（刘备）" --type question --subject "[S1疑问] 贪吃蛇网站需求澄清" --body "..."`
- 产出完成后，请**务必**通过以下命令回传 PM，以便立即启动 **G1 需求门禁评审**：
  ```bash
  orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[S1完成] 贪吃蛇网站 PRD v1.0 已交付" --body "产出路径：/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md，请安排 G1 门禁评审。"
  ```
