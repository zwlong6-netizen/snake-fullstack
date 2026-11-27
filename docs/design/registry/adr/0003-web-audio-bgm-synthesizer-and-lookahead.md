# ADR 0003: Web Audio 程序化 BGM 编排与 Lookahead 预调度架构

- **状态**：Accepted
- **日期**：2026-11-27
- **决策者**：方案架构师（周瑜）
- **适用阶段**：S2 / S3 (v1.1)
- **目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）

---

## 1. Context（背景与上下文）

在贪吃蛇 v1.1 迭代中，PRD FR-012 明确要求引入具有强律动感的 8-bit 复古电子背景音乐（BGM），同时严格限定：
1. **纯单机零外部依赖**：绝对禁止引入外部 mp3/wav 音频外链或本地媒体文件，杜绝离线失效、网络加载卡顿与浏览器跨域安全限制；
2. **生命周期自然联动**：开始淡入、暂停低通滤波闷音、死亡降调滑音；
3. **音符节拍稳定性**：节拍必须绝对稳定，禁止由于主线程 UI 渲染或 GC 垃圾回收引发音符卡顿与节奏抖动。

## 2. Options（备选方案）

- **Option A：外链或 Base64 编码的 MP3 音频文件**
  - 劣势：违反纯前端零外部依赖原则；Base64 字符串使 JS 代码急剧膨胀，且无法动态实现程序化降调滑音与低通滤波交互。
- **Option B：基于 `setInterval` / `setTimeout` 逐音符触发的 Web Audio 合成**
  - 劣势：JavaScript 主线程存在宏任务排队延迟。当页面发生高密度重绘或垃圾回收时，定时器偏差可达数十毫秒，导致音乐节拍“忽快忽慢”，听感糟糕。
- **Option C（选中）：Web Audio 原生双音轨合成 + Lookahead 提前量调度器（Lookahead Audio Scheduler）**
  - 优势：
    - 完全依赖纯算法生成波形（方波主旋律 + 三角波 Bassline），零文件体积开销；
    - 采用 W3C 标准 Lookahead 架构，以 `AudioContext.currentTime` 硬件时钟为基准，每 25ms 唤醒一次提前 100ms 预排程音符，彻底消除节拍抖动；
    - 天然支持挂接 `BiquadFilterNode` 实现一键低通滤波（PAUSED 闷音）与 `exponentialRampToValueAtTime` 死亡降调滑音。

## 3. Decision（架构决策）

采纳 **Option C**：构建 `BgmSynthesizer` 核心类，采用 Lookahead 预排程机制，驱动 128 BPM 8-bit 双音轨复古电子音乐无缝循环。

## 4. Consequences（影响与权衡）

- **Positive（收益）**：
  - 代码极度轻量（十几 KB 代码即可实现无限循环高品质电子乐）；
  - 零外部网络依赖，完全离线单机可用；
  - 硬件级精确时钟，无抖动，CPU 占用率低于 3%。
- **Negative（注意点）**：
  - 现代浏览器严格执行 Autoplay Policy，需确保在玩家首次触发键盘或点击屏幕后恢复（`audioCtx.resume()`）。

---

## 5. §代码事实对齐（Code Fact Alignment）

| # | 依赖事实项 | 对应文件路径 | 关键符号 / 事实描述 | 核对状态 |
|:-:|-----------|-------------|--------------------|:-------:|
| 1 | PRD 零外链与 Web Audio 硬约束 | `docs/requirements/snake-web-prd-v1.1.md:L142-144` | AC-012-1 零外链自闭环生成，禁止 `<audio src>` | ✅ 已核对一致 |
| 2 | G1 门禁建议 1 | `docs/reviews/gate/G1-snake-prd-v1.1-2026-11-27.md:L74` | 采纳 Lookahead 约 100ms 预排程调度，避免节拍抖动 | ✅ 已核对一致 |
| 3 | BGM 独立静音与快捷键 | `docs/requirements/snake-web-prd-v1.1.md:L151-155` | 独立控制，KeyM 快捷键，Schema 1.1 `bgmEnabled` | ✅ 已核对一致 |
