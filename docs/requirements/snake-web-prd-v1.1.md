# 需求规格说明书（PRD）· 贪吃蛇网站（纯前端单机版 v1.1）

**版本**：v1.1（背景音乐与炫酷 UI 视觉重构版）  
**状态**：待评审（Ready for G1 Review）  
**文档编号**：`REQ-SNAKE-20261127-002`  
**编写人**：需求分析师（诸葛亮）  
**主责阶段**：S1 需求分析（v1.1 迭代）  
**目标项目**：`test2`（贪吃蛇网站）  
**项目工作区绝对路径**：`/Users/zwl/Desktop/test2`  

---

## 1. 迭代背景与目标

### 1.1 迭代背景
在 v1.0 版本中，贪吃蛇网站已完整实现了纯前端单机经典玩法、基础音效、难度调节、3 套静态主题及本地 Top 10 排行榜。然而，用户与业务方最新反馈指出：
1. **沉浸感不足**：仅有进食与死亡短促点缀音效，缺乏贯穿游玩过程的节奏律动背景音乐（BGM）；
2. **视觉表现过于素朴**：当前页面视觉质感普通、特效单一，要求将整体视觉体系重构成极具冲击力、赛博霓虹/高质感玻璃拟态的**炫酷现代化街机风**。

### 1.2 核心目标
1. **零外部网络资源的原生算法 BGM 系统**：
   - 严格延续**纯前端单机、零网络依赖、零外链 mp3** 的铁律约束；
   - 基于 HTML5 原生 `Web Audio API`，采用程序化合成算法（Chiptune / 8-bit FM 调频合成器），内置轻快且富有节奏感的电子音轨循环；
   - 具备独立 BGM 静音与音量调节，并与游戏生命周期（开始、暂停、死亡减速降调）深度联动。
2. **全方位炫酷视效与界面重构（Visuals & FX）**：
   - **赛博霓虹与深空流光质感**：采用多层发光阴影（Glow Filter）、微动态呼吸网格背景、高质感毛玻璃（Glassmorphism）与霓虹切角装甲边框；
   - **蛇身与食物流光渲染**：蛇头方向指示/灵动双眼，蛇身渐变荧光流光与拖尾光晕，食物脉冲呼吸与光芒外溢；
   - **粒子爆发系统（Canvas Particle Engine）**：进食触发高亮碎屑粒子飞散（15~25 颗带重力/阻尼衰减），死亡触发蛇身逐节碎裂爆破光爆震撼视效；
   - **动感屏幕反馈**：在吃到特定奖励或发生死亡撞击瞬间，引入微妙的屏幕轻震（Screen Shake）动效。
3. **数据资产向前兼容**：
   - 保持与 v1.0 的本地存储（`localStorage`）向下兼容，平滑升级配置 Schema 至 v1.1，保留既有历史最高分与 Top 10 排行榜记录。

---

## 2. 用户角色与核心场景（v1.1 增补）

### 2.1 用户角色
| 角色名称 | 角色定位 | 核心诉求 |
|---------|---------|---------|
| 视听沉浸型玩家 | 追求炫目视效与强节奏感的街机用户 | 打开游戏即被流光机甲 UI 吸引，伴随带感 Chiptune 节奏抖腿畅玩，吃食物粒子爆破极具解压爽感 |
| 静音/摸鱼玩家 | 在办公室或安静环境下游玩的用户 | 能独立关闭 BGM 但保留微弱触控音效，或一键全局静音，界面不刺眼 |
| 移动端潮酷玩家 | 手机端触屏用户 | 虚拟手柄与按钮同样具备霓虹呼吸光效与按压震感反馈，界面充满未来科技感 |

### 2.2 核心使用场景
1. **带感律动沉浸游玩**：玩家进入页面点击开始，背景音乐如复古街机般流畅升起，节奏适中（约 128 BPM）；操纵贪吃蛇蛇身带有荧光残影，每咬下一颗脉冲光果，空中瞬间炸裂出绚丽的彩色荧光粒子，分数翻滚跳跃，视听反馈极强。
2. **状态联动平滑降调**：玩家按下 P 键暂停，BGM 自动挂起低通滤波（Low-pass Filter）变为闷音/低音回荡；若撞墙身亡，蛇身逐节炸开成星辉粒子，BGM 瞬间变慢并坠入滑音（Pitch Drop），戏剧性拉满。
3. **独立音轨灵活调节**：玩家只想听纯音效而不想要背景音乐时，可单独在设置栏点击“BGM 开关”仅静音背景乐，互不干扰。

---

## 3. 轻量 DDD 领域建模（v1.1 演进）

### 3.1 限界上下文演进说明
在 v1.0 基础上，`GameSessionContext` 引入瞬时粒子实体管理；`PreferenceContext` 扩展 BGM 独立音量与音乐开关控制；上下文间协作更紧密：

```mermaid
graph TD
    subgraph PreferenceContext["用户偏好上下文 (PreferenceContext)"]
        direction TB
        UP["聚合根: UserPreferences"]
        AC["值对象: AudioConfig<br/>(sfxEnabled, bgmEnabled, bgmVolume)"]
        TC["值对象: ThemeConfig (增强霓虹/特效参数)"]
    end

    subgraph GameSessionContext["游戏会话上下文 (GameSessionContext)"]
        direction TB
        GS["聚合根: GameSession"]
        S["实体: Snake (流光节点/朝向)"]
        F["值对象: Food (脉冲辉光)"]
        PE["瞬时实体: ParticleEngine (爆炸粒子簇)"]
    end

    subgraph ScoreboardContext["计分与排行上下文 (ScoreboardContext)"]
        direction TB
        LB["聚合根: Leaderboard (Top 10)"]
    end

    PreferenceContext -->|U -> D (输出音量/视效开关)| GameSessionContext
    GameSessionContext -->|U -> D (输出死亡/得分事件)| ScoreboardContext
```

### 3.2 统一语言表增补（Ubiquitous Language v1.1）

| 上下文 | 术语（中文） | 英文术语 | 业务精确定义 | 约束说明 / 歧义消除 |
|--------|------------|---------|------------|-------------------|
| GameSessionContext | 爆炸粒子 | Particle | 进食或死亡瞬间在网格画布生成的带有初速度、颜色、半衰期的瞬时视觉火花实体 | 纯视觉呈现，不参与蛇身碰撞与坐标计算 |
| GameSessionContext | 屏幕震颤 | Screen Shake | 死亡或高分时画布发生微小像素级高频位移（±3px，持续 150ms）的震动反馈 | 震颤结束后必须无缝归位原点 |
| PreferenceContext | 背景音乐 | BGM (Background Music) | 纯前端 Web Audio 算法生成的无缝循环 8-bit 复古电子配乐旋律 | 严格禁止引用任何外链音频文件 |
| PreferenceContext | 声音音效 | SFX (Sound Effects) | 进食、按键、撞墙瞬时短促音效事件 | 与 BGM 独立通道控制，各自拥有静音开关 |
| PreferenceContext | 霓虹发光强度 | Glow Intensity | 界面容器及蛇身主体的 CSS / Canvas `box-shadow` / `shadowBlur` 漫反射参数 | 须兼顾移动端低功耗表现 |

### 3.3 游戏生命周期与音效视效联动状态机

```mermaid
stateDiagram-v2
    [*] --> READY: 初始加载完成 (静止待机, 霓虹呼吸灯)

    READY --> PLAYING: 按下开始 / 空格 / 触控
    note right of PLAYING
      - 启动 BGM 循环主音轨 (128 BPM 律动)
      - 激活 ParticleEngine 渲染管线
      - 蛇身拖尾流光开启
    end note

    state PLAYING {
        [*] --> Moving
        Moving --> FoodHit: 蛇头与食物重合
        FoodHit --> Moving: 触发进食 SFX + 粒子爆炸簇(20粒) + 屏幕轻微弹动
    }

    PLAYING --> PAUSED: 按下暂停 / P 键 / 页面失焦
    note right of PAUSED
      - BGM 挂起低通滤波或平滑渐弱静音
      - 画布覆盖微透高光毛玻璃层
    end note

    PAUSED --> PLAYING: 继续游戏 (BGM 恢复主频段)

    PLAYING --> GAME_OVER: 碰撞死亡
    note right of GAME_OVER
      - BGM 骤降滑音 (Pitch Drop) 并停止
      - 触发死亡重音 SFX
      - 蛇身逐节光爆解体 (大量烟花状粒子)
      - 屏幕剧烈微震 (Screen Shake)
    end note

    GAME_OVER --> READY: 重置开局 (清理残存粒子)
```

---

## 4. 功能需求规格说明（v1.1 增补与重构）

### 4.1 核心增补：背景音乐（BGM）系统

#### FR-012：原生程序化合成背景音乐与生命周期联动
- **需求描述**：
  为满足单机自闭环与沉浸体验，系统必须内置基于原生 `Web Audio API` 的程序化电子合成器，无须下载任何音频文件，在代码内由振荡器序列（OscillatorNodes）自动生成一段富有节奏感、复古 8-bit 街机风格的循环配乐。
- **用户故事**：
  作为玩家，我希望在游戏中有带感而不刺耳的复古背景音乐陪伴，在暂停或死亡时音乐有自然的过渡响应，且能单独控制音乐音量。
- **优先级**：P0
- **验收标准（AC）**：
  - **AC-012-1 零外链自闭环生成**：禁止通过 `<audio src="...">` 引用任何外链或本地外部音频文件；所有音符与节拍均通过纯 JavaScript 调用 `AudioContext` 创建 `OscillatorNode`（方波/三角波）、`GainNode`（包络控制）及 `BiquadFilterNode` 实时动态合成。
  - **AC-012-2 音乐编曲与循环节拍**：
    - 主乐句（Main Loop）采用 4/4 拍、120~130 BPM 经典复古 8-bit 旋律（包含低音 Bassline 走带与轻快的主旋律琶音，如 C小调/A小调五声音阶循环）；
    - 单个 Loop 周期控制在 8~16 小节，循环首尾相接平滑无缝隙，听感不刺耳、不单调。
  - **AC-012-3 生命周期状态联动响应**：
    - **开始游戏（START/RESUME）**：BGM 音量平滑淡入（Fade-in 200ms）并启动主律动；
    - **暂停游戏（PAUSE）**：BGM 不中断断流，而是通过低通滤波器（Low-pass Filter 降至 400Hz）转为沉闷背景低音，或音量降低 70%，给玩家明确的“时间定格”感；
    - **游戏结束（GAME OVER）**：BGM 触发音调骤降下滑（Pitch Bend / Slide Down 400ms）后优雅停止，紧接着播放死亡音效。
  - **AC-012-4 独立控制与持久化**：
    - 控制栏中设置独立的【音乐开关（BGM）】按钮（与现有的【音效开关（SFX）】并列清晰区分，图标直观）；
    - 允许快捷键 `KeyM` 快速切换 BGM 静音/开启；
    - BGM 开启状态存储于 `localStorage`，默认开启（受浏览器 Autoplay Policy 约束，首次需用户交互后播放）。

---

### 4.2 核心重构：炫酷视效与界面重构（Visuals & FX）

#### FR-013：赛博机甲/霓虹流光整体视觉与毛玻璃面板
- **需求描述**：
  全面重构当前页面 UI 样式，淘汰普通单调边框，换用深空暗色系、未来科技感霓虹渐变、切角机甲线框与高质感磨砂玻璃（Backdrop Filter）视觉体系。
- **用户故事**：
  作为玩家，我希望一打开网页就能看到科技感拉满、极富质感与发光呼吸灯的游戏机舱界面，视觉享受极佳。
- **优先级**：P0
- **验收标准（AC）**：
  - **AC-013-1 背景深空呼吸网格**：
    - 主背景采用深空虚化渐变（`#0a0b10` ~ `#121526`），叠加细微的 3D 透视点阵或动态微光流动网格线（Canvas/CSS 呼吸渐隐效果）。
  - **AC-013-2 游戏机框体与看板重构**：
    - 游戏核心主容器采用赛博科技切角边框设计，带有外溢霓虹流光阴影（Cyan `#00f3ff` 与 Magenta `#ff0055` 撞色或单色流光）；
    - 计分板、控制条、排行榜等浮层全面升级为**高质感磨砂玻璃拟态（Glassmorphism）**（`backdrop-filter: blur(12px)`，微弱白光透亮描边 `rgba(255, 255, 255, 0.1)`），极富层次感。
  - **AC-013-3 交互按钮霓虹微动效**：
    - 按钮拥有流光边框动画，鼠标悬停时发光辉度加倍并有轻微上浮（`translateY(-2px)`），点击时具备液压按压回弹感。

#### FR-014：蛇身流光渲染与食物脉冲动态光效
- **需求描述**：
  升级 Canvas 内部游戏元素渲染。蛇身具备渐变色与发光光晕（Glow），蛇头拥有明亮双眼指示当前方向；食物具备脉冲呼吸动效。
- **用户故事**：
  作为玩家，我希望操控的贪吃蛇像一条发光的赛博光龙，食物闪烁发光极其醒目诱人。
- **优先级**：P0
- **验收标准（AC）**：
  - **AC-014-1 蛇头特征化渲染**：
    - 蛇头圆角微弧形呈现，并在朝向边缘绘制一对晶莹的发光像素眼睛（根据当前前进方向 `UP/DOWN/LEFT/RIGHT` 动态转向对应朝向）；
    - 蛇头带有最强的高亮辉光光晕（`ctx.shadowBlur = 12`）。
  - **AC-014-2 蛇身流光拖尾渐变**：
    - 蛇身节点沿从头至尾的方向计算线性渐变色彩（例如从头部青蓝 `#00f3ff` 渐变过渡至尾部紫粉 `#b026ff`）；
    - 节点间采用微倒角（Border Radius）连接，移动时展现流光溢彩的流畅身段。
  - **AC-014-3 食物脉冲呼吸动效**：
    - 食物不再是死板方块，而是带有正弦波呼吸脉冲（缩放比例随时间在 `0.85 ~ 1.15` 之间平滑变幻，频率约 1.5Hz）；
    - 伴随外溢脉冲光环（Outer Glow），散发高能诱人质感。

#### FR-015：进食与死亡 Canvas 粒子系统（Particle Engine）
- **需求描述**：
  在主渲染循环内接入高性能轻量粒子引擎。进食时在食物坐标爆破溅射彩色光斑；死亡时蛇身解体光爆。
- **用户故事**：
  作为玩家，我希望在吃到食物时能看到爽快的爆破火花粒子，在死亡时能看到震撼的解体光芒。
- **优先级**：P0
- **验收标准（AC）**：
  - **AC-015-1 进食粒子爆裂（Food Eat Burst）**：
    - 蛇头触碰食物瞬间，在食物中心点立即喷射 `16 ~ 24` 颗高亮微型粒子；
    - 每颗粒子携带随机向外的径向散射角度、初始初速度（`2.0 ~ 5.0 px/frame`）、重力加速度与空气阻尼系数；
    - 粒子颜色与食物主题色相符，并伴随生命周期（`30 ~ 45` 帧，约 0.5 秒）尺寸收缩与透明度线性淡出（Fade Out）；
    - 粒子数量受控，并在生命周期耗尽后即刻从内存数组中剔除回收，严防 GC 停顿与内存泄漏。
  - **AC-015-2 死亡解体连锁爆破（Death Shatter）**：
    - 发生撞墙或自咬时，蛇身各节点不再瞬时消失，而是从蛇头开始沿身段逐节炸裂，每节化为 `6 ~ 10` 颗迸发的火花碎片，向外飞溅扩散；
    - 画布同步触发**屏幕微震动效（Screen Shake）**：画布元素在 `150ms` 内产生 `±3px` 的随机高频偏移，强化碰撞打击感。

---

## 5. 本地存储（localStorage）Schema 升级兼容

为了支持 BGM 独立开关及未来音频控制，将配置存储 Schema 版本升级为 `1.1`，同时向下完全兼容已有的 `1.0` 存储结构。

### 5.1 存储键与变更一览
| 存储键名 (Key) | 变更类型 | 说明 |
|---------------|---------|------|
| `snake_game_v1_preferences` | 更新字段 | `version` 升级为 `"1.1"`，新增 `bgmEnabled` 字段 |
| `snake_game_v1_leaderboard` | 保持不变 | 继续沿用 v1.0 格式（Top 10），平滑无缝承接原有玩家排行 |
| `snake_game_v1_highscore` | 保持不变 | 继续沿用，玩家既有最高记录不丢失 |

### 5.2 用户偏好配置 Schema (v1.1)
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "SnakeUserPreferences_v1_1",
  "type": "object",
  "required": ["version", "theme", "difficulty", "soundEnabled", "bgmEnabled", "lastPlayerName"],
  "properties": {
    "version": {
      "type": "string",
      "description": "配置结构版本号",
      "enum": ["1.1"]
    },
    "theme": {
      "type": "string",
      "description": "视觉主题",
      "enum": ["classic", "neon", "retro"],
      "default": "neon"
    },
    "difficulty": {
      "type": "string",
      "description": "游戏难度级别",
      "enum": ["easy", "normal", "hard"],
      "default": "normal"
    },
    "soundEnabled": {
      "type": "boolean",
      "description": "音效(SFX)开关",
      "default": true
    },
    "bgmEnabled": {
      "type": "boolean",
      "description": "背景音乐(BGM)独立开关",
      "default": true
    },
    "lastPlayerName": {
      "type": "string",
      "description": "上次提交排行榜所用的玩家昵称",
      "maxLength": 12,
      "default": "Player 1"
    }
  }
}
```

### 5.3 向下兼容平滑迁移规范
1. **自动升级迁移逻辑**：读取 `localStorage.getItem('snake_game_v1_preferences')` 时：
   - 若检测到 `version === "1.0"` 或缺少 `bgmEnabled` 字段，系统保留用户既有的 `theme`、`difficulty`、`soundEnabled` 与 `lastPlayerName`，自动注入 `bgmEnabled: true`，并将 `version` 无损提升为 `"1.1"` 回写存储。
   - 用户已有的历史最高分与排行榜列表绝对不受任何影响。

---

## 6. 非功能需求（NFR 增补）

### 6.1 性能与渲染帧率控制
- **NFR-101 粒子特效满帧运行**：即使在进食产生 25 颗粒子且蛇身长达 50 节的复杂场景下，Canvas 双缓冲/即时绘制需维持在稳定 `60 FPS`，单帧 JS 渲染计算耗时小于 `10ms`。
- **NFR-102 Web Audio 零延迟与低 CPU 占用**：BGM 合成调度算法采用 `AudioContext.currentTime` 精确时钟驱动调度器（Lookahead Scheduler），主线程音频计算 CPU 占用率小于 `3%`，无杂音、破音或音频卡顿。
- **NFR-103 内存严格管控**：粒子死亡即时置空回收，禁止闭包持有死粒子对象；单页连续游玩 1 小时内存增长平稳无泄漏。

### 6.2 视觉舒适与无障碍（Visual Comfort & Accessibility）
- **NFR-104 光污染与频闪保护**：
  - 屏幕微震（Screen Shake）位移幅度限制在 `±3px` 且持续时长不长于 `150ms`，禁止剧烈晃动引起眩晕；
  - 避免任何高于 3Hz 的全局白光暴闪，保障光敏敏感玩家的游玩舒适度。
- **NFR-105 移动端性能温控**：
  - 针对触屏移动端（检测设备像素比与移动端 UA），适度优化发光滤镜阴影半径（如移动端 `shadowBlur` 设为 6，PC 端设为 12），保障千元机与老旧机型流畅不发热。

---

## 7. 需求追踪与验收矩阵（v1.1 增补部分）

| 需求编号 | 需求项名称 | 优先级 | 关联模块 / 契约 | 核心验收点 |
|---------|-----------|-------|----------------|-----------|
| **FR-012** | 原生 Web Audio BGM 系统 | P0 | 音频合成引擎 | 纯程序算法合成 8-bit 复古律动；零外链依赖；与开始/暂停/死亡无缝联动；独立 BGM 开关与 M 快捷键 |
| **FR-013** | 赛博机甲/霓虹流光界面 | P0 | UI 视觉与样式重构 | 深空网格微呼吸；霓虹光晕切角机框；磨砂玻璃拟态看板；交互流光微动效 |
| **FR-014** | 蛇身流光与食物脉冲 | P0 | Canvas 渲染管线 | 蛇头灵动朝向双眼；蛇身平滑色彩渐变与辉光；食物正弦波呼吸脉冲与外溢光环 |
| **FR-015** | Canvas 粒子爆破系统 | P0 | Particle Engine | 进食喷射 16~24 颗阻尼火花粒子；死亡蛇身连锁解体光爆；碰撞 150ms 屏幕微震 |
| **SCHEMA** | v1.1 配置平滑兼容升级 | P0 | 本地存储管理 | 向下兼容 v1.0 配置并注入 `bgmEnabled`；完整保留旧版最高分与排行榜数据 |

---

## 8. 实施路径建议与下游契约

1. **对方案架构师（周瑜）的输入建议**：
   - 音频模块建议划分为独立的 `BgmSynthesizer` 与 `SfxSynthesizer`，统一挂接在 `AudioManager` 之下，对外暴露纯净的 `play()`, `pause()`, `gameOverTone()`, `toggleBgm()` 接口；
   - 粒子系统可设计为自包含的 `ParticleSystem` 类，提供 `spawnEat(x, y, color)` 与 `spawnDeath(snakeSegments)` 统一入口，由主 Game Loop 每帧执行 `update(dt)` 与 `draw(ctx)`。
2. **对测试工程师（赵云）的验收建议**：
   - 重点验证 Chrome/Safari/Firefox 浏览器针对 AudioContext 的首次手势解锁播放行为；
   - 验证连续高速进食时粒子系统的垃圾回收与帧率平稳度（FPS >= 55）；
   - 验证既有 `localStorage` 从 v1.0 升级到 v1.1 后的配置与历史记录完整性。
