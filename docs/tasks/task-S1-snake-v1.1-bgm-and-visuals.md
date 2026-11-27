# 任务书 · S1 贪吃蛇网站 v1.1 迭代（背景音乐与炫酷 UI 升级）

**Task ID**：`TASK-20261127-009`
**派发时间**：2026-11-27 08:42
**派发人**：项目经理（刘备）
**接单人（Bot）**：需求分析师（诸葛亮）
**任务阶段**：S1（需求增补与视觉重构规划）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 说明 |
|------|-------------|------|
| 老板诉求 | 用户最新输入 | 1. **新增背景音乐（BGM）**；2. **页面太丑，要求整体视觉重构成更炫酷的风格** |
| 基线 PRD | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.0.md` | v1.0 锁定基线（11 项已有核心功能） |
| 基线源码 | `/Users/zwl/Desktop/test2/` | 已实现的纯前端单机版工程 |
| 边界铁律 | 项目固有约束 | **纯前端单机版、零外部后端依赖、零外部网络资源加载、开箱即用支持本地直开** |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | 当前阶段 `S1 (v1.1)` |

---

## 2. 预期产出（E2）

| 路径 | 性质 | 核心内容 |
|------|------|----------|
| `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.1.md` | 新建 | v1.1 迭代需求规格说明书：<br>1. **FR-012 背景音乐（BGM）系统**：基于原生 Web Audio API 算法合成 8-bit 复古律动/旋律循环（彻底杜绝外链 mp3 保证单机自闭环）、播放/暂停状态流转联动、独立 BGM 音量/静音开关、游戏死亡/暂停时的音乐降调或静音；<br>2. **FR-013 炫酷视效与界面重构（Visuals & FX）**：赛博机甲/霓虹流光质感、Canvas 蛇身发光渐变光晕、进食爆炸粒子粒子特效（Particle System）、网格动态呼吸背景、高质感玻璃拟态与金属发光边框看板；<br>3. 轻量 DDD 领域模型更新与 Schema 兼容升级；<br>4. 明确的验收标准（AC）与优先级（P0/P1）。 |

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] PRD 落盘至 `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.1.md` 且结构严谨
- [ ] 严格遵守**纯前端单机、零网络资源依赖**约束：BGM 方案必须定义为 Web Audio API 原生程序合成或内联自闭环方案，不依赖外部静态音频下载
- [ ] 包含详细的 UI 炫酷化设计要求与动效验收标准（粒子数量、颜色光晕、响应式适配）
- [ ] 兼容并承接已有 v1.0 核心玩法与本地排行榜数据

**MUST NOT**：
- [ ] 不得将文档写入 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 12:00 (Asia/Shanghai) | `snake-web-prd-v1.1.md` 落盘并通知 PM |

---

## 5. 升级路径与回传方式（E5）

编写完成后，请通过以下命令回传 PM，以便立即安排 **G1 需求门禁评审**：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[S1完成] 贪吃蛇网站 v1.1 PRD 已交付" --body "产出路径：/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.1.md，请安排 G1 门禁评审。"
```
