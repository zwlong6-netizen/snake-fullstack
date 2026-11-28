---
description: 全局 Git 工作流规范：月度分支 dev_YYYYMM_A 管理与 Git 变动人类确认铁律
alwaysApply: true
---

# Git 分支与变动确认铁律

1. **月度专属分支模型**：
   - 当月所有研发需求统一汇聚到当月唯一开发分支 `dev_YYYYMM_A`（如 `dev_202611_A`）；
   - 严禁直接在 `main` 主干分支上开发或提交代码；
   - 月底封版时统一通过 PR 将 `dev_YYYYMM_A` 合并至 `main`。

2. **临时分支 vs 核心分支权限边界**：
   - **临时分支豁免**：Subagent 在本地建立的临时沙箱分支（`tmp/*` 或本地临时 worktree）允许自主创建、编码测试与销毁，**但绝不允许 `git push` 到远程**。
   - **核心分支人类确认铁律**：针对 `dev_YYYYMM_A` 和 `main` 的任何写操作（`git commit`、`git push`、`git merge`、`git rebase`、`git reset`、创建/删除分支或 Tag、提 PR），**严禁擅自执行**。必须在操作前向用户说明改动文件、命令及影响，获得用户明确确认后方可执行。
   - 只读命令（`git status`、`git log`、`git diff`、`git branch`）可自主执行。
