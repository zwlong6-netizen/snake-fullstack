# 任务书 · S3 贪吃蛇网站 v1.1 功能开发与单元测试

**Task ID**：`TASK-20261127-013`
**派发时间**：2026-11-27 08:53
**派发人**：项目经理（刘备）
**接单人（Bot）**：开发工程师（关羽）
**任务阶段**：S3（功能开发与单元测试 v1.1）
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`

---

## 1. 输入契约（E1）

| 类型 | 路径 / 来源 | 版本 | 说明 |
|------|-------------|------|------|
| v1.1 架构设计说明书 | `/Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.1.md` | v1.1 | 架构单一真源（周瑜交付） |
| ADR-0003 决策记录 | `/Users/zwl/Desktop/test2/docs/design/registry/adr/0003-web-audio-bgm-synthesizer-and-lookahead.md` | v1.0 | Lookahead 硬件时钟调度 BGM 架构实现约定 |
| ADR-0004 决策记录 | `/Users/zwl/Desktop/test2/docs/design/registry/adr/0004-canvas-particles-and-neon-visual-pipeline.md` | v1.0 | 200 颗粒子定长对象池与零 GC 优化约定 |
| 设计对齐纪要 | `/Users/zwl/Desktop/test2/docs/design/handoff/snake-web-v1.1-design-handoff-2026-11-27.md` | v1.1 | 周瑜与关羽签署的 6 项实现约定 |
| v1.1 PRD 说明书 | `/Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.1.md` | v1.1 | 验收标准基准 |
| v1.1 G2 门禁报告 | `/Users/zwl/Desktop/test2/docs/reviews/gate/G2-snake-architecture-v1.1-2026-11-27.md` | Pass | 门禁满分通过结论 |
| 进度台账 | `/Users/zwl/Desktop/test2/docs/status/progress.md` | - | 当前阶段 `S3 (v1.1)` |

**开发落地强制规约**：
1. **纯单机零网络依赖铁律**：严禁外链任何音频或图像文件，所有音效与 BGM 均为 Web Audio 纯代码振荡器与滤波器算法合成；
2. **保持单机离线开箱即玩**：代码支持在本地双击打开（同步更新打包或兼容本地静态直开）；
3. **粒子性能零 GC 压力**：严格按 ADR-0004 落地定长 200 粒子对象池，进食飞散与死亡解体就地复用实例，不进行高频 `new` 分配；
4. **屏幕微震安全阈值**：屏幕震颤位移锁定在 `±3px`，持续时长 `150ms`，禁止频闪；
5. **Schema 1.1 兼容性**：支持旧版配置无损继承与自动升版回写。

---

## 2. 预期产出（E2）

请完整实现以下功能模块与测试并落盘：
1. **音频引擎升级**：
   - 实现 `js/infrastructure/audio/BgmSynthesizer.js`（Lookahead 调度器，合成 8-bit 复古电子律动循环，支持开始淡入、暂停低通滤波沉闷回响、死亡降调滑音）；
   - 在 `WebAudioEngine.js` 中集成 BGM 控制与独立静音；
2. **粒子与动效系统**：
   - 实现 `js/presentation/ParticleSystem.js`（200 对象池，进食彩色粒子喷涌、死亡蛇身逐节碎裂光爆）；
   - 实现 `js/presentation/ScreenShaker.js`（受控 ±3px 微震）；
3. **Canvas 渲染引擎升级**：
   - 更新 `js/presentation/CanvasRenderer.js`（灵动双眼蛇头、蛇身流光渐变霓虹外发光、呼吸脉冲发光食物、粒子每帧更新与重绘）；
4. **CSS 赛博霓虹机甲重构**：
   - 全面升级 `css/main.css`、`css/themes.css` 与 `css/responsive.css`，实现赛博霓虹机甲深空视效、流动网格、毛玻璃面板与发光按钮；
5. **UI 管理与控制联动**：
   - 更新 `index.html` 与 `UIManager.js`，增加 BGM 独立切换按钮（🎵）与设置项，增加震屏与粒子挂接；
6. **存储升级与自测套件**：
   - 更新 `LocalStorageAdapter.js` 处理 Schema 1.1 自动注入升级；
   - 更新 `tests/` 测试套件，确保 `node tests/run-tests.js` 100% 全部通过。

---

## 3. 验收标准（E3）

**MUST 满足**：
- [ ] 所有代码文件均落盘至 `/Users/zwl/Desktop/test2/` 指定目录
- [ ] 零服务端与外部依赖，双击 `index.html` 即可流畅体验带 BGM 与粒子光效的炫酷游戏
- [ ] BGM 播放平稳节奏稳定，暂停/死亡音效过渡自然，具备独立静音切换
- [ ] 进食与死亡粒子特效绚丽且持续稳定 60 FPS，无内存泄露与卡顿
- [ ] 自动化测试全部通过：`node tests/run-tests.js` 必须 100% PASS

**MUST NOT**：
- [ ] 不得引入任何外部网络音频文件或 CDN 依赖
- [ ] 不得将代码写到 `~/.orca/bots/pm` 或 Bot 自身 home 目录

---

## 4. 截止时点（E4）

| 里程碑 | 截止时间 | 产出 |
|--------|----------|------|
| 最终交付 | 2026-11-27 18:00 (Asia/Shanghai) | 全量代码与单测落盘，单测 100% 通过，并通知 PM |

---

## 5. 升级路径与回传方式（E5）

编码与自测完成后，请通过以下命令回传 PM，以便 PM 立即启动 **S5 独立代码评审（陆逊）**：
```bash
orca orchestration send --to bot:"项目经理（刘备）" --type handoff --subject "[S3完成] 贪吃蛇网站 v1.1 功能开发与单测已交付" --body "代码已全量落盘至 /Users/zwl/Desktop/test2，自动化测试 100% 通过，请安排 S5 代码审查。"
```
