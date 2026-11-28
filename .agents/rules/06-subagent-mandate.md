---
title: Subagent 强制使用 Mandate
version: v1.0
author: developer（关羽）
date: 2026-05-04
status: Baseline
applies-to: [PM, S3, S4, S5, G1, G2, G3, G4]
---

# Subagent 强制使用 Mandate v1.0

> **Orca 多 Bot 协同适配说明（2026-11-26）**：
> - 在 Orca 多 Bot 模式下，本 Mandate 中的“spawn subagent”映射为 **PM 必须通过 `orca orchestration send --to bot:<Bot名称> --type handoff` 派发给对应独立角色 Bot**（或通过 `orca orchestration worker-start` 拉起独立 Worker），**禁止 PM 或其他 Bot 越界代行其他角色的专属任务**。

> 本文档是 `00-workflow.md §3B` 的单一真源展开。任何涉及 subagent 使用的判定以本文档为准。
> 本文档为 M2-批次 2 全部缺陷复盘后制定，旨在通过独立评审视角防止自审盲区。

## 0. 总则 —— 主 Agent 禁止代行（MUST）

**主 Agent 在任何情况下不得代替 subagent 执行其专属任务。**

- 只要任务属于某 subagent 的职责范围（无论该 subagent 是否已 spawn、是否超时、是否返回异常），主 Agent **必须** spawn 该 subagent 执行，**禁止**主 Agent 自行接手完成。
- 主 Agent 不得以"效率""补位""子 agent 未就绪""超时""异常""演示方便"等任何理由绕过本条。
- 主 Agent 可对 subagent 进行**调度**（spawn、停止、重启、重新 prompt），但调度本身不等于代行。

**违规判定**：主 Agent 未 spawn 对应 subagent 而自行执行该 subagent 专属任务 → **流程违规**，必须回退并重新 spawn subagent 执行。

---

## 1. 强制使用场景（无一可免）

| # | 场景 | 执行方式 | 强制 Subagent | 原因 |
|---|------|---------|--------------|------|
| 1 | S1 需求分析 | 主 Agent 切换 `requirement-analyst` 人设 | — | 人设切换执行 |
| 2 | S2 架构设计 | 主 Agent 切换 `solution-architect` 人设 | — | 人设切换执行 |
| 3 | S3 功能开发 | **Team 模式 spawn subagent** | `dev-backend` / `dev-frontend` | 强制并行开发（前端+后端 2 成员） |
| 4 | S4 单元测试 | **Team 模式 spawn subagent** | `test-backend` / `test-frontend` | 强制并行测试（前端+后端 2 成员） |
| 5 | S5 代码 Review | **Team 模式 spawn subagent** | `code-reviewer`（`review-backend` / `review-frontend`） | 独立评审视角，防止自审盲区（2 成员） |
| 6 | G1/G2/G3/G4 门禁评审 | **spawn subagent** | `gate-reviewer` | 角色隔离，防止自评 |
| 7 | S6 功能测试 | **Team 模式 spawn subagent** | `qa-backend` / `qa-frontend` | 强制并行测试（前端+后端 2 成员） |
| 8 | 资金/安全/鉴权代码修改 | spawn subagent | `code-reviewer` | 高危路径必须独立审计 |
| 9 | 跨模块修改 | spawn subagent | `code-reviewer` + `code-explorer` | 调用链复杂，需全链路扫描 |
| 10 | 大规模代码探索（>5 个文件） | spawn subagent | `code-explorer` | 效率与全面性 |

## 2. 允许主 agent 直接执行的场景

> **废止说明**：自 2026-05-11 起，根据 `00-workflow.md §3B.0` 总则，主 Agent 在任何情况下不得代 subagent 执行任务。本条原列出的例外条件全部取消，不再适用。

## 3. 判定标准（满足任一即强制 spawn subagent）

1. 任务处于 S3 / S4 / S5 / S6 阶段（必须使用 Team 模式 spawn subagent）
2. 任务涉及 G1/G2/G3/G4 门禁评审（必须 spawn `gate-reviewer`）
3. 修改涉及复杂调用链（MQ / 异步事务）
4. 修改涉及资金路径（account / balance / transaction 表）
5. 修改涉及安全校验（鉴权 / 风控 / 加密 / 敏感信息）
6. 需要独立评审视角（code-reviewer 与 developer 不得由同一 agent 实例担任）
7. 代码修改量 > 50 行（新增 + 修改，不含格式化）
8. S1 / S2 阶段**不 spawn subagent**，由主 Agent 切换人设执行

## 4. 违规处理

- S3 / S4 / S6 未使用 Team 模式 spawn subagent → **流程违规**，必须回退重做
- S5 未 spawn `code-reviewer` → **流程违规**，必须回退到 S5
- G1 / G2 / G3 / G4 门禁评审未 spawn `gate-reviewer` → **评审结论无效**，重新评审
- 资金/安全类修改未经过独立 code-reviewer → **高风险违规**，G3 必须按高档位处理
- S1 / S2 spawn subagent 执行 → **流程违规**，必须回退并由主 Agent 切换人设执行
