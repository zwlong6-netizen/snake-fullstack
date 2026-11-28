# CodeBuddy 主从 Agent 协同配置包（刘备 + 四大专岗）

本目录是专为 **Tencent CodeBuddy (IDE / CLI)** 打造的“主从 Agent + Harness 工程规约”开箱即用配置包。

## 目录结构

```text
codebuddy/
├── AGENTS.md                        # 主指挥官（刘备）调度总纲
├── README.md                        # 本使用说明
└── .codebuddy/
    ├── rules/                       # 分层工程规约
    │   ├── 01-git-workflow.md       # [Always] 月度分支 dev_YYYYMM_A 与 Git 变动人类确认铁律
    │   ├── 02-quality-gates.md      # [Always] 质量门禁、SSOT 与 Exit Code 0 凭证要求
    │   └── 03-repo-memory.md        # [Agent Requested] 仓库级单一真源记忆规范
    └── agents/                      # 四大专岗独立 Subagent (mode: agentic)
        ├── zhouyu-architect.md      # 🏛️ 周瑜：需求与架构设计
        ├── guanyu-developer.md      # ⚔️ 关羽：战术编码与自测
        ├── luxun-reviewer.md        # 🔍 陆逊：只读权限隔离、反放水代码审查
        └── zhaoyun-tester.md        # 🛡️ 赵云：红队破坏性测试与全栈验收
```

---

## 快速启用方式

### 方式一：仅在当前项目启用
将 `codebuddy/` 下的 `.codebuddy/` 和 `AGENTS.md` 复制到目标项目根目录即可：
```bash
cp -r codebuddy/.codebuddy /你的项目路径/
cp codebuddy/AGENTS.md /你的项目路径/
```

### 方式二：全局启用（推荐，以后所有项目通用）
将专岗 Subagent 与通用规则复制到用户全局 `~/.codebuddy/` 目录：
```bash
mkdir -p ~/.codebuddy/agents ~/.codebuddy/rules
cp codebuddy/.codebuddy/agents/*.md ~/.codebuddy/agents/
cp codebuddy/.codebuddy/rules/*.md ~/.codebuddy/rules/
```
然后在具体新项目中只需放一份 `AGENTS.md` 即可。

> **注意**：配置完成或修改后，请在 CodeBuddy 中**新建一个对话会话**使其生效。
