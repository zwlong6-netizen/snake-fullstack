# Git 研发全生命周期与实战 Shell 脚本手册 (Study Guide)

本文档面向实战，为本项目的**月度版本分支模型（`dev_YYYYMM_A`）**提供**纯文本 ASCII 流程图**与**每个阶段可直接复制执行的标准 Shell 脚本**，无需任何 Mermaid 插件即可清晰查阅。

---

## 一、整体架构全景图（纯文本 ASCII 图谱）

```text
===================================================================================================
【阶段 1：月初建分支】
  [远程/本地 main] (稳定生产状态)
         │
         ▼  (每月 1 号执行一次)
  [创建并推送 dev_202611_A] (当月开发大分支，统一蓄水池)
===================================================================================================
【阶段 2：月中需求迭代（以需求1为例）】
  [dev_202611_A]
         │
         ├──► 创建本地临时沙箱 1: [tmp/req1-arch] ──► 周瑜设计接口契约并 commit ──┐
         │                                                                   │ (本地合并)
         ├──► 创建本地临时沙箱 2: [tmp/req1-code] ──► 关羽编码实现单测并 commit ───┴──► [合并入 dev_202611_A]
         │                                                                             │
         │    (销毁本地 tmp/* 临时分支，绝不推往远程)                                    │
===================================================================================================
【阶段 3：本地测试验票】
         │
         ▼  (在 dev_202611_A 终端跑测)
  [执行自动化测试: npm test / mvn test] ──► 必须 100% 绿灯 (Exit Code 0)
===================================================================================================
【阶段 4：人类确认与推送远程】
         │
         ▼  (向用户陈述改动详情与影响，等待用户确认)
  [用户明确确认授权] ──► git add -A && git commit && git push origin dev_202611_A
===================================================================================================
【阶段 5：月底封版与 PR 合流】
         │  (11 月底全部需求开发完毕)
         ▼
  [发起当月唯一 PR] (dev_202611_A ──► 申请合并至 ──► main)
         │
         ▼  (GitHub 网页端核对审查并通过 CI)
  [点击 Confirm Merge] (成果正式安全沉淀进远程 main，打发布 Tag: v2.1.0)
===================================================================================================
【阶段 6：次月接力准备】
         │
         ▼  (本地切回 main 拉取最新)
  [git checkout main && git pull origin main] ──► 12 月初创建 dev_202612_A，周而复始
===================================================================================================
```

---

## 二、各阶段标准 Shell 执行脚本与指令详解

### 阶段 1：月初创建当月版本大分支（Master 执行，一月一次）

> **场景**：每月月初（如 11 月 1 号），基于生产主干 `main` 建立当月专属开发分支。

```bash
#!/bin/bash
# 1. 切换到本地主干并拉取远程最新生产代码
git checkout main
git pull origin main

# 2. 从最新主干检出当月专属版本分支 (格式: dev_YYYYMM_A)
git checkout -b dev_202611_A

# 3. 将新分支推送到远程 GitHub 并建立追踪
git push -u origin dev_202611_A

# 4. 检查分支对齐状态
git branch -vv
```

---

### 阶段 2：月中需求研发与本地沙箱隔离（各子 Agent 执行，临时分支豁免确认）

> **场景**：用户提出需求（如“前后端分离与鉴权改造”），周瑜和关羽在本地沙箱各自研发，完成后汇聚。

#### 2.1 周瑜进行方案设计（在独立临时分支）
```bash
#!/bin/bash
# 确保站在当月大分支上
git checkout dev_202611_A

# 创建周瑜专属临时方案分支
git checkout -b tmp/auth-arch

# 编写 docs/requirements/ 与 docs/design/ 文档...
git add docs/requirements/ docs/design/
git commit -m "docs(auth): design prd and restful api spec"
```

#### 2.2 关羽进行前后端编码与自测（在独立临时分支）
```bash
#!/bin/bash
# 创建关羽专属临时开发分支
git checkout dev_202611_A
git checkout -b tmp/auth-dev

# 编写 backend/ 与 frontend/ 业务代码及单测...
git add backend/ frontend/
git commit -m "feat(auth): implement spring boot jwt auth and frontend ui"
```

#### 2.3 本地成果汇聚与临时分支销毁（Master 执行）
```bash
#!/bin/bash
# 切回当月大分支
git checkout dev_202611_A

# 合并周瑜的架构成果
git merge tmp/auth-arch -m "merge: integrate auth design spec"

# 合并关羽的开发代码
git merge tmp/auth-dev -m "merge: integrate auth implementation"

# 当场物理删除两个临时沙箱分支 (保持本地干净，绝不推往远程)
git branch -D tmp/auth-arch tmp/auth-dev
```

---

### 阶段 3：自动化质量红线验证（赵云执行，机器客观证据）

> **场景**：汇聚完成后，严禁盲目向远端推送，必须在终端用客观测试结果验票。

```bash
#!/bin/bash
# 1. 运行前端全量单元测试套件 (必须 Exit Code 0)
npm run test:frontend
if [ $? -ne 0 ]; then
  echo "❌ 前端测试失败，阻断推送，立刻修复！"
  exit 1
fi

# 2. 运行后端 Spring Boot 自动化集成测试 (必须 Exit Code 0)
cd backend && mvn test
if [ $? -ne 0 ]; then
  echo "❌ 后端测试失败，阻断推送，立刻修复！"
  exit 1
fi
cd ..

echo "✅ 前后端全部测试通过，具备交付与推送资格！"
```

---

### 阶段 4：人类授权确认与远程推送（Master 执行，受控铁律）

> **场景**：测试通过后，向用户汇报改动内容。**在用户明确发出“确认 / 提交 / 推送”指令后**方可执行。

```bash
#!/bin/bash
# 1. 查看待提交文件状态
git status -s

# 2. 暂存所有已变更文件并进行规范化 Commit
git add -A
git commit -m "feat(auth): complete spring boot backend refactor with jwt auth (v2.1.0)"

# 3. 推送到远程当月专属分支
git push origin dev_202611_A

# 4. 确认远程分支对齐
git log -n 1 --oneline
```

---

### 阶段 5：月底封版与发起 PR（用户 / Master 执行，一月一次）

> **场景**：11 月底，当月全部需求已齐备，发起当月唯一发版 PR，合入生产 `main`。

#### 5.1 发起 GitHub Pull Request
```bash
#!/bin/bash
# 使用 GitHub CLI 一键向主干发起发版 PR
gh pr create \
  --base main \
  --head dev_202611_A \
  --title "release(v2.1.0): 2026年11月版本正式收官发版" \
  --body "### 📦 11月版本变更总览
- 需求1: 前后端分离重构与 Spring Boot JWT 鉴权
- 需求2: 模块化 Monorepo 目录划分 (frontend/ + backend/)
- 质量验收: 前端 213 项单测 100% PASS，后端集成测试 100% PASS"
```

#### 5.2 网页端点击合流或命令行确认合并
在 GitHub 网页核对无误后点击 **【Confirm merge】**（或命令行合并）：
```bash
# 也可通过命令行快速合并已批准的 PR
gh pr merge --merge --subject "release: merge dev_202611_A into main (v2.1.0)"
```

---

### 阶段 6：次月生产主干对齐与新周期循环（Master 执行）

> **场景**：12 月 1 号到来，站在最新生产主干上拉开新月份大幕。

```bash
#!/bin/bash
# 1. 切换回本地主干
git checkout main

# 2. 拉取远程刚刚由 PR 合入的最新生产版本
git pull origin main

# 3. 打上正式发布 Tag (根据版本号定义)
git tag -a v2.1.0 -m "release v2.1.0: fullstack refactor with spring boot auth"
git push origin v2.1.0

# 4. 从最新的 main 检出 12 月新专属分支，开启新循环
git checkout -b dev_202612_A
git push -u origin dev_202612_A
```

---

## 三、避坑铁律与命令防错速查

1. **绝对不要在 `main` 上执行 `git commit` 或直接代码修改**；
2. **绝对不要把带 `tmp/` 的分支执行 `git push`**；
3. **针对核心大分支（`dev_*` 和 `main`）的写操作，必须在用户明确授权后执行**；
4. **测试脚本退出码（Exit Code）非 0 时，严禁执行 `git commit` 或 `git push`**。
