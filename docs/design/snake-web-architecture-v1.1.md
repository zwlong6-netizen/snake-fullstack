# 技术架构与视听引擎设计说明书 · 贪吃蛇网站（纯前端单机版 v1.1）

**版本**：v1.1（背景音乐与炫酷视效重构迭代）  
**状态**：定稿待审（Ready for G2 Review）  
**文档编号**：`ARCH-SNAKE-20261127-002`  
**编写人**：方案架构师（周瑜）  
**主责阶段**：S2 技术架构与系统设计（v1.1）  
**目标项目**：`test2`（贪吃蛇网站 · 纯前端单机版）  
**关联需求（PRD）**：[docs/requirements/snake-web-prd-v1.1.md](file:///Users/zwl/Desktop/test2/docs/requirements/snake-web-prd-v1.1.md) (v1.1 / `REQ-SNAKE-20261127-002`)  
**门禁输入**：[docs/reviews/gate/G1-snake-prd-v1.1-2026-11-27.md](file:///Users/zwl/Desktop/test2/docs/reviews/gate/G1-snake-prd-v1.1-2026-11-27.md) (G1 100% Pass)  
**基线架构**：[docs/design/snake-web-architecture-v1.0.md](file:///Users/zwl/Desktop/test2/docs/design/snake-web-architecture-v1.0.md) (v1.0 架构基线)  

---

## 1. 架构目标、技术演进与设计约束

### 1.1 迭代架构目标
1. **纯前端单机零外部依赖（Zero-Dependency Hard Constraint）**：坚决捍卫纯单机运行基线，严禁引入任何外链 mp3/wav、网络 CDN 或打包编译工具链，代码支持 `file:///` 本地双击与任意静态托管无缝运行。
2. **纯算法程序化合成 BGM 引擎（Chiptune / FM Synthesis）**：基于现代浏览器原生 `Web Audio API`，采用精确时钟驱动的 Lookahead 预调度算法，合成富有节奏感的 8-bit 复古电子音乐（128 BPM 律动），与游戏开始、暂停（低通滤波）、死亡（降调滑音）生命周期深度联动。
3. **Canvas 炫酷流光与粒子对象池管线（High-Performance FX Pipeline）**：
   - 粒子系统接入对象池（Object Pool）预分配复用机制，彻底避免粒子瞬时高频创建引发垃圾回收（GC）微卡顿；
   - 蛇头灵动方向眼、蛇身渐变拖尾发光（Linear Gradient & Shadow Glow）、食物正弦呼吸脉冲（Sine Wave Breathing）与碰撞屏幕微震（Screen Shake ±3px 150ms），确保即便在高负载爆破下依然稳定输出 60 FPS。
4. **赛博机甲与毛玻璃拟态 UI（Glassmorphism & Cyber Aesthetics）**：深度重构 CSS 视觉层级，采用深空微呼吸网格背景、多层发光阴影、霓虹切角边框及 `backdrop-filter: blur(12px)` 高级毛玻璃面板。
5. **本地存储平滑向下兼容升级**：Schema 平滑升级至 `1.1`（引入 `bgmEnabled`），自动升级迁移旧版 `1.0` 用户配置，百分之百保护玩家既有历史最高分与 Top 10 排行榜数据资产。

---

## 2. 总体逻辑架构演进与模块拓扑

### 2.1 系统四层分层架构演进

在 v1.0 架构基线基础上，基础设施层（Infrastructure）与表现层（Presentation）重点扩充了视听与粒子管线，核心领域层（Domain）保持纯净：

```
┌────────────────────────────────────────────────────────────────────────┐
│ 1. 用户接口层 (User Interface Layer / Presentation)                    │
│    ├── View: CanvasRenderer (流光渐变/双缓冲/蛇头朝向眼/食物脉冲呼吸)   │
│    ├── FX: ParticleSystem (粒子对象池/进食爆裂火花/死亡连锁解体)        │
│    ├── FX: ScreenShaker (屏幕微震动反馈控制器 ±3px)                     │
│    ├── UI: UIController / ScoreboardView / ModalView (磨砂玻璃与机甲)   │
│    └── Input: KeyboardHandler (增补 M 键 BGM 快捷切换) / TouchHandler   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 2. 应用层 (Application Layer)                                          │
│    ├── GameCoordinator (游戏循环驱动、生命周期总协调、视听事件总线派发) │
│    ├── LeaderboardService (本地 Top 10 排行榜用例服务)                  │
│    └── PreferenceService (偏好设置加载、v1.0->v1.1 Schema 自动迁移)     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 3. 领域层 (Domain Layer - 纯净领域核心，零依赖)                        │
│    ├── Aggregates: GameSession, Leaderboard, UserPreferences           │
│    ├── Entities: Snake (节点几何与方向)                                │
│    ├── Value Objects: CellCoordinate, Food, Direction, ScoreEntry      │
│    └── Domain Services: CollisionDetector, FoodSpawner                 │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 4. 基础设施层 (Infrastructure Layer - 视听与存储实现)                  │
│    ├── Audio: WebAudioEngine (统一外观门面 Facade)                     │
│    │    ├── BgmSynthesizer (Lookahead 调度器 / 8-bit FM 调频音乐合成)   │
│    │    └── SfxSynthesizer (进食/死亡/点击短促音效振荡器)               │
│    ├── Storage: LocalStorageAdapter (含 Schema 1.1 升级拦截器)          │
│    └── Common: EventBus (广播 FOOD_EATEN, GAME_OVER, BGM_TOGGLE 等信标) │
└────────────────────────────────────────────────────────────────────────┘
```

### 2.2 目录拓扑结构演进

```
/Users/zwl/Desktop/test2/
├── index.html                     # 单机主入口页面（升级机甲视口骨架与 BGM 控件挂载）
├── css/
│   ├── style.css                  # 深空微呼吸渐变背景与全局布局
│   ├── components.css             # 霓虹机甲切角边框、毛玻璃面板、赛博发光按钮
│   └── themes.css                 # 3 套视觉主题变量（增强霓虹流光与发光阴影调色板）
├── js/
│   ├── app.js                     # 引导入口（组装 BgmSynthesizer、ParticleSystem 等）
│   ├── common/
│   │   ├── Constants.js           # 常量（升级 SCHEMA_VERSION: '1.1', AUDIO_CONFIG 等）
│   │   ├── EventBus.js            # 模块间解耦事件通信
│   │   └── Types.js               # JSDoc 类型契约
│   ├── domain/                    # 纯净领域模型（v1.0 稳定基线不变）
│   │   ├── model/
│   │   │   ├── CellCoordinate.js
│   │   │   ├── Direction.js
│   │   │   ├── Food.js
│   │   │   ├── ScoreEntry.js
│   │   │   ├── Snake.js
│   │   │   └── GameSession.js
│   │   └── service/
│   │       ├── CollisionDetector.js
│   │       └── FoodSpawner.js
│   ├── application/               # 应用编排层
│   │   ├── GameCoordinator.js     # 注入音频与粒子生命周期联动
│   │   ├── LeaderboardService.js
│   │   └── PreferenceService.js   # 扩展 BGM 开关状态与向下兼容迁移逻辑
│   ├── infrastructure/            # 基础设施层
│   │   ├── storage/
│   │   │   ├── StorageInterface.js
│   │   │   ├── LocalStorageAdapter.js # 实现 Schema 1.0->1.1 自动迁移
│   │   │   └── MemoryStorageAdapter.js
│   │   └── audio/
│   │       ├── WebAudioEngine.js  # 顶层统一音频管理 Facade
│   │       ├── BgmSynthesizer.js  # [新增] 8-bit 程序化 BGM 编排与 Lookahead 调度器
│   │       └── SfxSynthesizer.js  # 瞬时音效合成器
│   └── presentation/              # 展示渲染层
│       ├── renderer/
│       │   ├── CanvasRenderer.js  # [重构] 蛇头眼睛朝向、蛇身渐变拖尾、食物呼吸脉冲
│       │   ├── ThemePalette.js
│       │   └── ScreenShaker.js    # [新增] 画布微震颤反馈控制器
│       ├── fx/
│       │   ├── Particle.js        # [新增] 粒子轻量数据结构与物理衰减
│       │   └── ParticleSystem.js  # [新增] 粒子对象池与爆破发射器
│       ├── input/
│       │   ├── KeyboardHandler.js # [更新] 监听 M 键快捷静音 BGM
│       │   └── TouchHandler.js
│       └── ui/
│           ├── ScoreboardView.js  # [重构] 赛博霓虹机甲看板与 BGM 状态图标
│           ├── ModalView.js       # [重构] 磨砂玻璃拟态弹窗
│           └── NotificationView.js
└── docs/                          # 规范工程文档单一真源
```

---

## 3. Web Audio 原生程序化 BGM 合成引擎设计（FR-012 落地）

### 3.1 Lookahead Audio Scheduler 架构（G1 评审建议 1 落地）

**痛点规避**：若直接采用 JavaScript 的 `setInterval` 或 `setTimeout` 来触发每个音符的播放，主线程由于垃圾回收或 UI 渲染的耗时波动，会导致音符节拍产生微小的时间抖动（Jitter），破坏音乐节奏感。  
**解决方案**：采用 W3C 标准推荐的 **Lookahead 调度器架构**（时间提前量预调度）：
1. 依赖底层的 `AudioContext.currentTime` 硬件硬件音频时钟作为唯一基准（精度微秒级）；
2. 调度器主循环通过高频定时器（`setInterval` 每 25ms 唤醒一次），向前查找检查未来 `100ms`（Lookahead 时间窗）内需要播放的所有音符；
3. 将符合时间窗的音符提前使用精确的硬件时间戳 `osc.start(scheduleTime)` 注入音频流水线；
4. 调度完成后递增逻辑音符节拍计数，即便主线程偶有 50ms 以内的微小卡顿，底层声卡依然能够按照预定时间微秒级精确鸣响，杜绝任何节拍抖动。

```mermaid
flowchart LR
    Clock[硬件音频时钟 AudioContext.currentTime] --> Loop[高频唤醒循环 Interval 25ms]
    Loop --> Window[计算预调度时间窗: now ~ now + 0.1s]
    Window --> ScanNotes{是否有未排程音符落在此时间窗?}
    ScanNotes -- 是 --> Schedule[以精确时间戳调用 osc.start/stop 预排程]
    Schedule --> Advance[节拍游标指针步进]
    Advance --> ScanNotes
    ScanNotes -- 否 --> Wait[休眠等待下一次 Interval 唤醒]
```

### 3.2 音乐编曲与音轨合成架构

- **节奏规格**：4/4 拍，速度锁定为 **128 BPM**（每个四分音符时长约为 `60 / 128 = 0.46875` 秒，十六分音符时长约为 `0.1171875` 秒）。
- **乐段结构**：以经典的 A 小调五声音阶（A, C, D, E, G）为基底，编排 8 小节无缝循环乐段（64 个 16 分音符拍）。
- **双通道架构（Dual Track）**：
  1. **Bassline 音轨（低音走带）**：使用 `triangle`（三角波），负责稳定低频推进；
  2. **Melody 音轨（主旋律琶音）**：使用 `square`（方波），辅以轻微的 `GainNode` 衰减，展现明快空灵的 8-bit 复古街机色彩。
- **动态状态滤波器（BiquadFilterNode）与降调滑音**：
  - **PLAYING 状态**：滤波器截止频率设为 `4000Hz`（全频清脆透亮）；
  - **PAUSED 状态**：滤波器截止频率平滑渐变到 `350Hz`（低通滤波，营造水下/门外沉闷定格感）；
  - **GAME OVER 状态**：振荡器频率在 `400ms` 内指数骤降滑音至 `40Hz`（`exponentialRampToValueAtTime`），随后挂起。

### 3.3 `BgmSynthesizer` 核心实现契约

```javascript
/**
 * @file: /js/infrastructure/audio/BgmSynthesizer.js
 * @description: 原生 Web Audio 8-bit 复古程序化 BGM 合成器 (Lookahead 调度)
 */
export class BgmSynthesizer {
  /**
   * @param {AudioContext} audioCtx 
   */
  constructor(audioCtx) {
    this.ctx = audioCtx;
    this.isPlaying = false;
    this.isMuted = false;
    this.volume = 0.3; // 默认适中音量

    // 节拍与调度参数
    this.bpm = 128;
    this.noteDuration = 60 / this.bpm / 4; // 16分音符单位时长 ~0.117s
    this.lookaheadMs = 25.0; // 调度器触发间隔
    this.scheduleAheadTime = 0.1; // 预排程时间窗 100ms
    this.currentNoteIndex = 0;
    this.nextNoteTime = 0.0;
    this.timerId = null;

    // 音频总线与低通滤波器节点
    this.masterGain = this.ctx.createGain();
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 4000;

    this.masterGain.connect(this.filter);
    this.filter.connect(this.ctx.destination);

    // 8 小节 16 分音符旋律频率序列 (A 小调街机风格五声循环，0 代表休止符)
    this.melodyPattern = [
      440.00, 0, 523.25, 0, 587.33, 0, 659.25, 587.33,
      523.25, 0, 440.00, 0, 392.00, 0, 440.00, 0,
      440.00, 0, 523.25, 0, 659.25, 0, 783.99, 659.25,
      587.33, 0, 523.25, 0, 587.33, 0, 659.25, 0,
      659.25, 0, 587.33, 0, 523.25, 0, 440.00, 392.00,
      440.00, 0, 523.25, 0, 587.33, 0, 523.25, 0,
      392.00, 0, 440.00, 0, 523.25, 0, 440.00, 392.00,
      329.63, 0, 392.00, 0, 440.00, 0, 0, 0
    ];

    // Bass 低音走向
    this.bassPattern = [
      110.00, 0, 110.00, 0, 130.81, 0, 130.81, 0,
      146.83, 0, 146.83, 0, 110.00, 0, 110.00, 0,
      110.00, 0, 110.00, 0, 130.81, 0, 130.81, 0,
      146.83, 0, 146.83, 0, 164.81, 0, 164.81, 0,
      164.81, 0, 164.81, 0, 146.83, 0, 146.83, 0,
      130.81, 0, 130.81, 0, 110.00, 0, 110.00, 0,
      98.00,  0, 98.00,  0, 110.00, 0, 110.00, 0,
      82.41,  0, 82.41,  0, 110.00, 0, 0, 0
    ];
  }

  setMuted(muted) {
    this.isMuted = !!muted;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0.0 : this.volume, now);
  }

  start() {
    if (this.isPlaying) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.isPlaying = true;
    this.currentNoteIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.filter.frequency.setValueAtTime(4000, this.ctx.currentTime);
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0.0 : this.volume, this.ctx.currentTime);

    this.timerId = setInterval(() => this._scheduler(), this.lookaheadMs);
  }

  pause() {
    if (!this.isPlaying) return;
    // 暂停：低通滤波转闷音 (400Hz)，音量微降
    const now = this.ctx.currentTime;
    this.filter.frequency.exponentialRampToValueAtTime(350, now + 0.15);
  }

  resume() {
    if (!this.isPlaying) {
      this.start();
      return;
    }
    const now = this.ctx.currentTime;
    this.filter.frequency.exponentialRampToValueAtTime(4000, now + 0.15);
  }

  stop() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    clearInterval(this.timerId);
    this.timerId = null;
  }

  /**
   * 触发游戏结束降调滑音音效
   */
  triggerGameOverDrop() {
    if (!this.isPlaying) return;
    this.stop(); // 停止后续循环
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.4);

    gain.gain.setValueAtTime(this.isMuted ? 0 : this.volume * 0.8, now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gain);
    gain.connect(this.filter);

    osc.start(now);
    osc.stop(now + 0.4);
  }

  _scheduler() {
    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
      this._scheduleNote(this.currentNoteIndex, this.nextNoteTime);
      this._advanceNote();
    }
  }

  _scheduleNote(index, time) {
    const melodyFreq = this.melodyPattern[index];
    const bassFreq = this.bassPattern[index];

    // 1. 旋律音符 (方波)
    if (melodyFreq > 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(melodyFreq, time);

      gain.gain.setValueAtTime(0.18, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + this.noteDuration * 0.85);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + this.noteDuration);
    }

    // 2. 低音音符 (三角波)
    if (bassFreq > 0) {
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(bassFreq, time);

      bassGain.gain.setValueAtTime(0.25, time);
      bassGain.gain.exponentialRampToValueAtTime(0.01, time + this.noteDuration * 0.95);

      bassOsc.connect(bassGain);
      bassGain.connect(this.masterGain);
      bassOsc.start(time);
      bassOsc.stop(time + this.noteDuration);
    }
  }

  _advanceNote() {
    this.nextNoteTime += this.noteDuration;
    this.currentNoteIndex = (this.currentNoteIndex + 1) % this.melodyPattern.length;
  }
}
```

---

## 4. Canvas 炫酷粒子系统与流光渲染管线设计（FR-014 / FR-015 落地）

### 4.1 粒子对象池架构设计（G1 评审建议 2 落地）

**性能痛点**：若在每次蛇进食时通过 `new Particle()` 动态创建 24 个粒子对象，在密集进食及死亡连锁爆破（百级粒子）场景下，V8 引擎会高频分配和回收短命对象，触发垃圾回收卡顿（GC Pause），导致 60 FPS 掉帧。  
**解决方案**：采用经典的**粒子对象池（Particle Object Pool）**设计模式：
1. **预分配定长对象池**：初始化时在内存预先实例化 200 颗休眠粒子（`active = false`），构成连续内存池；
2. **复用激活（Spawn from Pool）**：
   - 当需要发射进食或死亡粒子时，从对象池中遍历取出非活跃粒子对象；
   - 重新重置其位置 `(x, y)`、速度 `(vx, vy)`、颜色 `color`、大小 `radius`、寿命 `life` 与 `maxLife`，将 `active` 置为 `true`；
   - 若对象池饱和，直接丢弃溢出粒子，绝不动态分配新堆内存；
3. **原地归还（In-place Recycle）**：每帧 `update()` 步进衰减时，当粒子寿命耗尽（`life <= 0`），仅将其 `active` 标记置为 `false`，原地归还对象池。实现**零 GC 压力**的平滑 60 FPS 粒子渲染。

```mermaid
flowchart TD
    Init[初始化: 预创建 200 颗休眠 Particle] --> Pool[(Particle Object Pool)]
    Event[进食/死亡爆破事件] --> Fetch[从 Pool 获取 active=false 的空闲粒子]
    Fetch --> Reset[重置位置、速度矢量、颜色与寿命]
    Reset --> Activate[标记 active=true 参与主循环更新与绘制]
    Activate --> FrameLoop[主渲染帧: update & draw]
    FrameLoop --> LifeCheck{粒子寿命 life <= 0 ?}
    LifeCheck -- 是 --> Recycle[标记 active=false 原地休眠归还 Pool]
    LifeCheck -- 否 --> FrameLoop
```

### 4.2 粒子物理引擎与数据结构

```javascript
/**
 * @file: /js/presentation/fx/Particle.js
 * @description: 粒子对象池复用实体 (纯值状态)
 */
export class Particle {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.radius = 0;
    this.color = '#00f3ff';
    this.life = 0;
    this.maxLife = 30;
    this.gravity = 0.05;
    this.drag = 0.96; // 空气阻尼
    this.active = false;
  }

  reset(x, y, vx, vy, radius, color, maxLife = 30) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.color = color;
    this.maxLife = maxLife;
    this.life = maxLife;
    this.active = true;
  }

  update() {
    if (!this.active) return;
    this.vx *= this.drag;
    this.vy = this.vy * this.drag + this.gravity;
    this.x += this.vx;
    this.y += this.vy;
    this.life--;
    if (this.life <= 0) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active) return;
    const progress = this.life / this.maxLife; // 1.0 -> 0.0
    const alpha = Math.max(0, progress);
    const size = Math.max(0.5, this.radius * progress);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 8;
    ctx.shadowColor = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
```

### 4.3 粒子系统管理器（`ParticleSystem`）

```javascript
/**
 * @file: /js/presentation/fx/ParticleSystem.js
 * @description: 粒子对象池管理与发射器
 */
export class ParticleSystem {
  constructor(maxParticles = 200) {
    this.pool = Array.from({ length: maxParticles }, () => new Particle());
  }

  /**
   * 触发进食爆破 (16~24 颗粒子喷射)
   * @param {number} x 画布物理坐标 X
   * @param {number} y 画布物理坐标 Y
   * @param {string} color 
   */
  spawnEatBurst(x, y, color = '#ff0055') {
    const count = 18 + Math.floor(Math.random() * 7); // 18~24
    for (let i = 0; i < count; i++) {
      const p = this._acquire();
      if (!p) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 3.5;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const radius = 2.5 + Math.random() * 2.0;
      const maxLife = 25 + Math.floor(Math.random() * 15);
      p.reset(x, y, vx, vy, radius, color, maxLife);
    }
  }

  /**
   * 触发死亡蛇身逐节解体连锁光爆
   * @param {Array<{x: number, y: number}>} segmentPixelCoords 蛇各节像素坐标
   * @param {string} headColor 
   * @param {string} bodyColor 
   */
  spawnDeathShatter(segmentPixelCoords, headColor = '#00f3ff', bodyColor = '#b026ff') {
    segmentPixelCoords.forEach((seg, index) => {
      const color = index === 0 ? headColor : bodyColor;
      const count = 8; // 每节 8 颗火花
      for (let i = 0; i < count; i++) {
        const p = this._acquire();
        if (!p) break;
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 4.0;
        p.reset(
          seg.x,
          seg.y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          2.0 + Math.random() * 2.5,
          color,
          30 + Math.floor(Math.random() * 20)
        );
      }
    });
  }

  update() {
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].active) {
        this.pool[i].update();
      }
    }
  }

  draw(ctx) {
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].active) {
        this.pool[i].draw(ctx);
      }
    }
  }

  clear() {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
    }
  }

  _acquire() {
    return this.pool.find(p => !p.active) || null;
  }
}
```

### 4.4 蛇身渐变、蛇头朝向眼与食物脉冲流光渲染

在 `CanvasRenderer.js` 扩展以下高级图形渲染能力：

1. **蛇头朝向眼（Direction-Aware Eyes）**：
   - 依据当前 `Direction` 矢量，在蛇头网格边缘对称绘制一对发光青白眼睛与黑色瞳孔；
   - 赋予蛇灵动的生命力与清晰的转向意图指示。
2. **蛇身线性渐变色彩（Gradient Snake Body）**：
   - 遍历蛇身节点时，计算当前节点在总长度中的比例 `t = index / (totalLength - 1)`；
   - 动态采用两端色彩插值（如从头部 `#00f3ff` 霓虹青渐变至尾部 `#b026ff` 霓虹紫）；
   - 每个单元格绘制圆角矩形（`roundRect` 半径 4px），并在移动方向展现拖尾光晕（`shadowBlur = 10`）。
3. **食物正弦呼吸脉冲（Sine Wave Breathing Food）**：
   - 利用当前时间戳 `const scale = 1.0 + 0.15 * Math.sin(now * 0.006)`（约 1.5Hz 呼吸周期）；
   - 在网格单元格中心按比例缩放绘制外溢光环与发光核心，充满诱惑力。
4. **屏幕微震动反馈（`ScreenShaker`）**：
   - 在发生撞墙或死亡瞬间，向宿主容器赋予 `±3px` 的随机高频位移（持续 150ms），增强击打冲击感；震动完毕后自动平滑归位（`translate(0, 0)`）。

---

## 5. CSS 赛博机甲与毛玻璃拟态界面重构（FR-013 落地）

### 5.1 色彩体系与 CSS 自定义属性

```css
:root {
  /* 赛博深空背景 */
  --bg-deep-space: #0a0b10;
  --bg-canvas-panel: #0d0f18;

  /* 核心霓虹主题流光色彩 */
  --neon-cyan: #00f3ff;
  --neon-magenta: #ff0055;
  --neon-purple: #b026ff;
  --neon-amber: #ffaa00;

  /* 毛玻璃拟态参数 */
  --glass-bg: rgba(13, 16, 28, 0.72);
  --glass-border: rgba(0, 243, 255, 0.28);
  --glass-blur: blur(12px);

  /* 机甲发光阴影层级 */
  --glow-subtle: 0 0 10px rgba(0, 243, 255, 0.35);
  --glow-strong: 0 0 20px rgba(0, 243, 255, 0.65), 0 0 40px rgba(0, 243, 255, 0.25);
  --glow-danger: 0 0 20px rgba(255, 0, 85, 0.75);
}
```

### 5.2 机甲切角边框与磨砂玻璃看板

- **机甲外框切角（Clip-path Mech Border）**：
  采用 `clip-path: polygon(0 12px, 12px 0, calc(100% - 12px) 0, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 12px));` 打造未来机甲舱外壳质感。
- **动态悬浮发光按钮**：
  鼠标悬停或按压时，通过 CSS 动画触发流光扫掠阴影，带有机械微回弹反馈。

---

## 6. 本地存储 Schema 1.1 升级与向前兼容机制

### 6.1 Schema 1.1 结构规范

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "SnakeUserPreferences_v1_1",
  "type": "object",
  "required": ["version", "theme", "difficulty", "soundEnabled", "bgmEnabled", "lastPlayerName"],
  "properties": {
    "version": { "type": "string", "enum": ["1.1"] },
    "theme": { "type": "string", "enum": ["classic", "neon", "retro"], "default": "neon" },
    "difficulty": { "type": "string", "enum": ["easy", "normal", "hard"], "default": "normal" },
    "soundEnabled": { "type": "boolean", "default": true },
    "bgmEnabled": { "type": "boolean", "default": true },
    "lastPlayerName": { "type": "string", "maxLength": 12, "default": "Player 1" }
  }
}
```

### 6.2 迁移适配器拦截实现

在 `LocalStorageAdapter.js` 的 `getPreferences()` 中植入平滑升级通道：

```javascript
// 读取并自动无损升级
getPreferences() {
  const raw = this._readRaw(STORAGE_KEYS.PREFERENCES);
  if (!raw) return this.getDefaultPreferences();

  try {
    const data = JSON.parse(raw);
    let upgraded = false;

    // 针对旧版 1.0 或缺失 bgmEnabled 的平滑注入
    if (data.version !== '1.1' || typeof data.bgmEnabled === 'undefined') {
      data.version = '1.1';
      data.bgmEnabled = true; // 默认开启
      upgraded = true;
    }

    // 防御性合并，防止其他字段缺失
    const merged = Object.assign(this.getDefaultPreferences(), data);
    if (upgraded) {
      this.savePreferences(merged); // 回写持久化
    }
    return merged;
  } catch (err) {
    console.warn('[Storage] Preferences corrupted, resetting to defaults.', err);
    return this.getDefaultPreferences();
  }
}
```

---

## 7. 详细时序图与视听联动流程

### 7.1 开始、游玩、暂停与死亡音画联动时序图

```mermaid
sequenceDiagram
    autonumber
    actor Player as 玩家
    participant UI as UIController (界面)
    participant Coord as GameCoordinator (应用总编排)
    participant Session as GameSession (聚合根)
    participant BGM as BgmSynthesizer (背景音乐)
    participant SFX as SfxSynthesizer (音效)
    participant FX as ParticleSystem (粒子对象池)
    participant Shake as ScreenShaker (屏幕微震)
    participant View as CanvasRenderer (流光渲染)

    Player->>UI: 点击开始 / 按空格键
    UI->>Coord: startGame()
    Coord->>Session: start()
    Coord->>BGM: start() (128 BPM 律动升起)
    Coord->>SFX: playClickSound()

    loop 60 FPS 游戏循环
        Coord->>View: render(session) (流光渐变蛇身/呼吸食物)
        Coord->>FX: update() & draw(ctx) (粒子运动与渲染)

        alt 触发进食 (FOOD_EATEN)
            Session-->>Coord: FOOD_EATEN (score, foodCoord)
            Coord->>SFX: playEatSound()
            Coord->>FX: spawnEatBurst(px, py, color) (喷射20颗微粒子)
            Coord->>UI: updateScore看板微弹动跳跃
        else 玩家按下 P 键暂停 (PAUSE)
            Player->>UI: 按 P 键
            UI->>Coord: togglePause()
            Coord->>Session: pause()
            Coord->>BGM: pause() (低通滤波闷音 350Hz)
            Coord->>UI: 覆盖磨砂玻璃暂停面板
        else 碰撞撞墙/自咬 (GAME_OVER)
            Session-->>Coord: COLLISION (reason)
            Coord->>BGM: triggerGameOverDrop() (降调滑音)
            Coord->>SFX: playGameOverSound()
            Coord->>FX: spawnDeathShatter(segments) (蛇身逐节解体光爆)
            Coord->>Shake: shake(150ms, ±3px) (画布微震动)
            Coord->>UI: showGameOverModal()
        end
    end
```

---

## 8. 需求可追溯性矩阵（v1.1 RTM）

| 需求编号 | 需求项名称 | 优先级 | 架构承接类 / 模块 | 关键技术保障与验收标准 |
|---------|-----------|:------:|-------------------|------------------------|
| **FR-012** | 原生 Web Audio BGM 系统 | P0 | `BgmSynthesizer.js`, `WebAudioEngine.js` | 128 BPM 8-bit 复古编曲，Lookahead 100ms 调度防抖，暂停低通滤波，死亡降调滑音，M 键独立切换 |
| **FR-013** | 赛博机甲/霓虹流光界面 | P0 | `style.css`, `components.css`, `themes.css` | 深空微呼吸网格，磨砂玻璃拟态 `blur(12px)`，外溢霓虹阴影，机甲切角边框 |
| **FR-014** | 蛇身流光与食物脉冲 | P0 | `CanvasRenderer.js`, `ThemePalette.js` | 蛇头灵动朝向双眼，蛇身线性渐变流光，食物 1.5Hz 正弦呼吸脉冲外溢光晕 |
| **FR-015** | Canvas 粒子爆破系统 | P0 | `ParticleSystem.js`, `Particle.js`, `ScreenShaker.js` | 200 颗预分配对象池零 GC 压力，进食火花喷射，死亡逐节解体光爆，±3px 150ms 屏幕微震 |
| **SCHEMA** | v1.1 配置平滑升级兼容 | P0 | `LocalStorageAdapter.js`, `Constants.js` | 自动检测升级至 v1.1 并注入 `bgmEnabled`，旧版最高分与排行榜记录 100% 完整保留 |

---

## 9. S3 编码拆解与实施路线图（给开发工程师关羽）

```mermaid
flowchart TD
    Step1["Step 1: 基础设施与存储升级<br/>Constants.js (v1.1) + LocalStorageAdapter 平滑升级拦截器"] --> Step2["Step 2: 原生 Web Audio BGM 引擎构建<br/>BgmSynthesizer (Lookahead 调度器 + 8-bit 双音轨合成)"]
    Step2 --> Step3["Step 3: Canvas 粒子系统与物理对象池<br/>Particle.js + ParticleSystem.js (对象池与爆破发射) + ScreenShaker.js"]
    Step3 --> Step4["Step 4: Canvas 流光渲染升级<br/>CanvasRenderer.js (朝向眼、身体渐变色、食物脉冲呼吸)"]
    Step4 --> Step5["Step 5: 赛博机甲与毛玻璃 UI 重构<br/>style.css / components.css 深度重构 + ScoreboardView BGM 开关按钮挂载"]
    Step5 --> Step6["Step 6: 应用层生命周期总装与键盘快捷键<br/>GameCoordinator 编排音画联动 + KeyboardHandler (M 键静音)"]
```
