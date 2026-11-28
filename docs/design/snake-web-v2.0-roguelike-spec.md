# 需求与系统设计说明书 · 贪吃蛇网站 v2.0（Roguelike 肉鸽随机技能构筑体系）

**版本**：v2.0（重大里程碑架构迭代 · Roguelike Minor Release）  
**模式**：🟢 轻量迭代档 (Minor) · 需求与架构一体化输出（免冗余门禁，直通关羽开发与赵云验收）  
**文档编号**：`SPEC-SNAKE-20261128-026`  
**编写人**：方案架构师（周瑜）  
**主责阶段**：S1/S2 轻量需求与系统架构一体化  
**目标项目**：`test2`（贪吃蛇单机网页版 · Snake Web）  
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`  
**基线版本**：v1.3（`SPEC-SNAKE-20261128-023`，含穿墙、连击、多皮肤、成就系统）  

---

## 1. 迭代背景与核心目标

### 1.1 迭代背景
在 v1.0 至 v1.3 的稳步迭代中，贪吃蛇网站已经完备具备经典与穿墙模式、原生 Web Audio BGM、Canvas 粒子管线、昼夜双主题、5种特殊道具、连击 Combo、4款个性皮肤及成就勋章。  
为将单机耐玩性与策略构筑深度推向全新的高度，业务方（老板指令）决定开启 **v2.0 Roguelike 肉鸽随机技能构筑模式**：
- 蛇在游戏中吞食食物获取 **经验值（EXP）** 并升级（Level Up）；
- 升级时触发即时暂停，弹出极富赛博机甲质感的 **“技能 3 选 1” 卡牌选择弹窗**；
- 玩家可自由组合搭配磁力、护盾、相位折跃虚化、点石成金与超频充能等被动/主动技能，形成个性化流派（Build），彻底颠覆传统贪吃蛇单调重复的体验。

### 1.2 核心设计铁律与硬性约束
1. **纯前端单机离线铁律（Zero External Dependency）**：零外部网络请求、零第三方库，必须确保 `build.js` 构建产出的 `snake-standalone.html` 为 100% 纯单文件（全内嵌 JS/CSS），本地无需网络、双击即秒开秒玩。
2. **DDD+OOP 充血模型与状态机自保**：
   - 经验系统、技能池与 Buff 修正器高度内聚于领域层（`RoguelikeSystem`, `SkillRegistry`, `GameSession`）；
   - 升级抽卡事件（`LEVEL_UP_CHOICE`）与暂停/恢复生命周期严格联动，杜绝并发竞态。
3. **向后兼容与存储无缝升级**：
   - 配置 Schema 升至 `2.0`，向下无损兼容 `1.0 / 1.1 / 1.2 / 1.3` 所有旧版数据，历史最高分、排行榜及已解锁成就 100% 保全。
4. **全绿单测保障**：
   - 保证既有 163 项测试断言继续 100% PASS，新增至少 25 项肉鸽领域单测（EXP累积、卡牌随机抽取、护盾抵挡致死、磁力吸附计算、相位冲刺）。

---

## 2. 核心架构与领域模型演进

### 2.1 系统四层分层架构演化

```
┌────────────────────────────────────────────────────────────────────────┐
│ 1. 用户接口层 (Presentation Layer)                                     │
│    ├── UI: RoguelikeModalView (技能 3 选 1 赛博机甲卡牌弹窗，按键1/2/3)  │
│    ├── HUD: ExpBarView (顶部/底部 EXP 动态经验流光长条与当前等级徽章)    │
│    ├── HUD: SkillStatusView (已装备技能图标栏、护盾状态、相位CD指示器)   │
│    ├── View: CanvasRenderer (护盾发光气泡、磁力光环波纹、相位虚化特效)   │
│    └── FX: ParticleSystem & ScreenShaker (碎盾冲击波、升级金色礼花)    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 2. 应用层 (Application Layer)                                          │
│    ├── GameCoordinator (接入 LEVEL_UP_CHOICE 暂停挂起与技能应用编排)   │
│    ├── RoguelikeApplicationService (负责技能抽取、技能强化叠加用例)     │
│    ├── LeaderboardService & PreferenceService (Schema 2.0 自动升级)    │
│    └── AchievementService (增补肉鸽相关成就判定)                       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 3. 领域层 (Domain Layer - 纯净领域核心)                                │
│    ├── Aggregates: GameSession (注入 Roguelike 经验值与主动技能状态机)   │
│    ├── Entities: Snake (接入相位折跃虚化穿身状态)                       │
│    ├── Value Objects: SkillCard, ExpState, ShieldState                 │
│    ├── Domain Services: RoguelikeSystem (经验公式与升级裁决)            │
│    ├── Domain Services: SkillRegistry (5大技能效果修正器与词条库)       │
│    └── Domain Services: FoodMagnetCalculator (曼哈顿/欧氏距离磁力判定) │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 4. 基础设施层 (Infrastructure Layer)                                   │
│    ├── Storage: LocalStorageAdapter (升级 Schema 2.0 迁移通道)          │
│    ├── Audio: WebAudioEngine (增补升级号角、碎盾重音、相位折跃音效)      │
│    └── Common: EventBus (广播 EXP_GAINED, LEVEL_UP, SHIELD_BROKEN)     │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. 特性一：升级经验系统设计 (ExpSystem / Progression)

### 3.1 经验获取规则与升级曲线
- **经验产出机制**：
  - 吞食普通食物（`apple`）：获得 **10 EXP**；
  - 吞食特殊道具食物（`golden` / `speed_up` / `slow_down` / `shrink`）：获得 **20 EXP**；
  - 连击加成：Combo 处于狂热状态（$\ge 4$）时，额外获得 $+5 \text{ EXP}$。
- **升级阈值阶梯公式**：
  - 初始等级：`Level 1`（当前 EXP = 0）；
  - 升至 Level 2：需要累计 **30 EXP**（约吃 3 颗普通食物）；
  - 升至 Level 3：需要累计 **60 EXP**（差额 30 EXP）；
  - 升至 Level 4：需要累计 **100 EXP**（差额 40 EXP）；
  - 升至 Level 5+：每级所需差额按公式 $NextDiff = 40 + (Lv - 3) \times 15$ 平滑递增；
  - 等级上限设定：最高 **Level 10**（封顶后继续吃食物依然得经验但不再弹窗，转换为每 100 EXP 奖励 200 分）。

### 3.2 领域值对象：`RoguelikeExpState`
```javascript
export class RoguelikeExpState {
  constructor(level = 1, currentExp = 0) {
    this.level = level;
    this.currentExp = currentExp;
    this.maxLevel = 10;
  }

  getRequiredExpForNextLevel() {
    if (this.level >= this.maxLevel) return Infinity;
    // 阶梯需求经验: Lv1->30, Lv2->60, Lv3->100, Lv4->150, Lv5->210...
    const thresholds = [0, 30, 60, 100, 150, 210, 280, 360, 450, 550];
    return thresholds[this.level] || (550 + (this.level - 9) * 120);
  }

  addExp(amount) {
    if (this.level >= this.maxLevel) {
      return { leveledUp: false, exp: this.currentExp, level: this.level };
    }
    this.currentExp += amount;
    const req = this.getRequiredExpForNextLevel();
    if (this.currentExp >= req) {
      this.level += 1;
      return { leveledUp: true, exp: this.currentExp, level: this.level };
    }
    return { leveledUp: false, exp: this.currentExp, level: this.level };
  }
}
```

---

## 4. 特性二：战术技能池设计 (Skill Registry & Modifiers)

系统内建 5 款风格迥异的战术技能，支持叠加强化（最高升至 3 级/强化态）：

| 技能 ID (`id`) | 技能名称 | 图标 | 类型 | 效果规格与数值配置 |
|---------------|----------|:----:|:----:|--------------------|
| `magnet_aura` | **磁力领域** | 🧲 | 被动 | **范围吸附**：以蛇头为中心，曼哈顿距离 $\le 2$ 格（Lv2 为 $\le 3$ 格）内的食物在每次步进时自动向蛇头方向平移吸附 1 格，并在进入临格时自动拾取，走位容错率倍增！ |
| `energy_shield` | **能量护盾** | 🛡️ | 被动防护 | **免死金牌**：提供 1 层能量护盾抵挡 1 次致命碰撞（撞墙或自咬致死）。碎盾瞬间触发全屏冲击波粒子与屏幕微震（±4px 200ms），并赋予 **1.2 秒无敌金身**（此期间穿墙/穿身免疫碰撞）！ |
| `phase_shift` | **相位折跃** | 👻 | 主动技能 | **虚化穿透**：冷却时间 15 秒。按 `空格键` 或点击 HUD 技能按键激活：蛇身进入半透明相位虚化状态持续 **1.8 秒**，期间可以任意穿透自身身体而不发生自咬碰撞！ |
| `midas_touch` | **点石成金** | 💎 | 被动概率 | **财运亨通**：特殊道具与金苹果的基础生成概率提升 **2.0 倍**（金苹果概率由 10% 提升至 20%，剪刀果由 2% 提升至 4%），收益爆发增长！ |
| `overclock` | **超频充能** | ⚡ | 被动连击 | **狂暴增伤**：每次成功进食后，触发 5 步（5 Ticks）超频增幅态，期间任何得分额外享受 **+50% 独立乘区提升**，与 Combo 倍率乘算叠加！ |

### 4.1 技能卡牌值对象：`SkillCard`
```javascript
export class SkillCard {
  /**
   * @param {Object} def
   * @param {string} def.id
   * @param {string} def.name
   * @param {string} def.icon
   * @param {string} def.desc
   * @param {string} def.type - 'passive' | 'active'
   */
  constructor({ id, name, icon, desc, type = 'passive' }) {
    this.id = id;
    this.name = name;
    this.icon = icon;
    this.desc = desc;
    this.type = type;
    Object.freeze(this);
  }
}
```

### 4.2 技能抽取算法（不重复随机 3 选 1）
在 `SkillRegistry` 中维护卡池，升级时执行无放回加权采样：
```javascript
export class SkillRegistry {
  static getAllSkills() {
    return [
      new SkillCard({
        id: 'magnet_aura',
        name: '磁力领域',
        icon: '🧲',
        desc: '蛇头周围 2 格内的食物与道具被自动吸附捕获',
        type: 'passive'
      }),
      new SkillCard({
        id: 'energy_shield',
        name: '能量护盾',
        icon: '🛡️',
        desc: '抵挡 1 次撞墙或自咬致死，碎盾后提供 1.2 秒无敌冲击波',
        type: 'passive'
      }),
      new SkillCard({
        id: 'phase_shift',
        name: '相位折跃',
        icon: '👻',
        desc: '按空格激活 1.8 秒幽灵虚化冲刺，可穿透自身身躯 (CD 15s)',
        type: 'active'
      }),
      new SkillCard({
        id: 'midas_touch',
        name: '点石成金',
        icon: '💎',
        desc: '特殊高分道具与金苹果刷新概率翻倍 (2.0x)',
        type: 'passive'
      }),
      new SkillCard({
        id: 'overclock',
        name: '超频充能',
        icon: '⚡',
        desc: '进食后 5 步内得分获得 +50% 额外独立增幅',
        type: 'passive'
      })
    ];
  }

  /**
   * 抽取 3 张互不相同的技能卡
   * @param {Set<string>} [ownedSkills] 已拥有的技能集合
   * @returns {SkillCard[]}
   */
  static drawThreeCards(ownedSkills = new Set()) {
    const all = this.getAllSkills();
    // 随机乱序洗牌
    const shuffled = [...all].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }
}
```

### 4.3 技能在 `GameSession` 中的运行时拦截与应用
1. **磁力领域运行机制**：
   - 在 `step()` 执行前，检测 `this.hasSkill('magnet_aura')`；
   - 若食物坐标与蛇头曼哈顿距离 $|x_1 - x_2| + |y_1 - y_2| \le 2$：
     - 若距离为 1（相邻临格），判定为直接被磁力吸入进食；
     - 若距离为 2，将食物坐标向蛇头逼近 1 格，产生肉眼可见的吸附动效。
2. **能量护盾抵挡致死机制**：
   - 当 `step()` 检测到碰撞（越界撞墙且未开穿墙，或自咬）：
   - 检查 `this.shieldActive === true`：
     - **是**：拦截死亡！`this.shieldActive = false`；
     - 激活 `this.invincibleTicks = 10`（约 1.2 秒免死期）；
     - 返回事件 `{ type: 'SHIELD_BREAK', reason, invincibility: true }`；
     - 触发碎盾重音与冲击波粒子微震，游戏继续！
3. **相位折跃主动虚化机制**：
   - 玩家触发技能后，`this.phaseShiftActive = true`，持续 15 个 Ticks；
   - 期间 `collisionDetector.isSelfBite(nextHead, this.snake)` 直接返回 `false`（穿体无伤）；
   - 蛇身半透明透明度降为 `0.35`，辅以浅蓝电弧粒子。
4. **超频充能机制**：
   - 拥有 `overclock` 时，每次进食将 `this.overclockTicks = 5`；
   - 在 `overclockTicks > 0` 期间结算的任何加分乘以 `1.5`。

---

## 5. 特性三：HUD 界面与技能交互规范

### 5.1 EXP 动态经验长条
- **位置**：游戏画布下方，紧贴控制栏上部；
- **视觉样式**：
  - 高度 8px，圆角胶囊长条，深黑半透明底槽；
  - 内部渐变流光填充：从青蓝 `#00f3ff` 渐变至金黄 `#ffd700`；
  - 配以当前经验数值微字：`Lv.2 [45 / 60 EXP]`；
  - 经验增加时带有柔和的充能光扫掠动效。

### 5.2 技能状态栏 (Skill Deck HUD)
- 顶部看板右侧展示已获得的技能小图标徽章（带微发光光环）；
- **护盾状态**：显示 `🛡️` 图标，若护盾破裂则图标变为半透暗灰 `[破损]`；
- **主动技能 CD**：显示 `👻 相位折跃 [空格触发]`，CD 期间呈环形扇区倒计时暗化遮罩。

### 5.3 技能 3 选 1 赛博机甲卡牌弹窗 (`RoguelikeModalView`)
- **触发时机**：经验填满升级瞬间，游戏引擎自动挂起（`session.pause()`）；
- **UI 呈现**：
  - 全屏微暗高斯模糊（`backdrop-filter: blur(16px)`）；
  - 顶部发光机甲大标题：`LEVEL UP! 选择一项作战技能`；
  - 居中水平平铺 3 张赛博机甲切角卡牌（Card 1 / Card 2 / Card 3）；
  - 每张卡牌展示：
    1. 编号标签：`[ 1 ]` / `[ 2 ]` / `[ 3 ]`；
    2. 动态发光技能大图标；
    3. 技能名称与类型标签（`被动增强` / `主动战术`）；
    4. 详尽效果描述文案；
- **操作支持**：
  - 键盘快捷键：直接按下数字键 `1` / `2` / `3` 秒选；
  - 鼠标/触屏：点击对应卡牌；
  - 选定后播放卡牌装备能量注入音效，关闭弹窗，游戏平滑自动恢复运行（`session.resume()`）。

---

## 6. 本地存储 Schema 2.0 升级与向下兼容

### 6.1 Schema 2.0 规范定义
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "SnakeUserPreferences_v2_0",
  "type": "object",
  "required": [
    "version", "theme", "difficulty", "soundEnabled", "bgmEnabled",
    "lastPlayerName", "portalMode", "skin"
  ],
  "properties": {
    "version": { "type": "string", "enum": ["2.0"] },
    "theme": { "type": "string", "enum": ["day", "night", "neon", "classic", "retro"], "default": "day" },
    "difficulty": { "type": "string", "enum": ["easy", "normal", "hard"], "default": "normal" },
    "soundEnabled": { "type": "boolean", "default": true },
    "bgmEnabled": { "type": "boolean", "default": true },
    "lastPlayerName": { "type": "string", "maxLength": 12, "default": "Player 1" },
    "portalMode": { "type": "boolean", "default": false },
    "skin": { "type": "string", "enum": ["neon", "rainbow", "mecha", "ghost"], "default": "neon" }
  }
}
```

### 6.2 迁移拦截实现（`LocalStorageAdapter`）
- 当 `LocalStorageAdapter.getPreferences()` 读取到既有存储时：
  - 若 `version !== '2.0'`（如旧版 `1.0 / 1.1 / 1.2 / 1.3`）：
    - 版本号无损提升为 `2.0`；
    - 完整继承已有的 `portalMode`、`skin`、`theme`、`bgmEnabled` 及玩家昵称；
    - 自动持久化回写至物理介质；
  - 既有最高分（`HIGHSCORE`）、Top 10 排行榜（`LEADERBOARD`）及已解锁成就徽章（`ACHIEVEMENTS`）**100% 只读保全，绝不破坏**。

---

## 7. 单元测试规划（新增用例清单）

在现有 `tests/` 测试套件（163 项断言）基础上，扩展设计以下 25 项 Roguelike 核心单测，确保总断言数达到 **188+ 项且 100% PASS**：

1. **`RoguelikeExpState` 经验与升级阈值测试 (6项)**：
   - 验证初始 Lv.1 经验为 0；
   - 验证吞食普通食物 +10 EXP，吞食特殊食物 +20 EXP；
   - 验证达到 30 EXP 准确触发 `leveledUp = true` 且等级跃迁至 2；
   - 验证跨级或连续溢出经验正确继承；
   - 验证等级达到 Lv.10 封顶不再升级。
2. **`SkillRegistry` 技能抽取与词条测试 (5项)**：
   - 验证 5 大基础技能定义完备且图标文案齐全；
   - 验证 `drawThreeCards()` 抽取出的 3 张卡牌互不相同；
   - 验证抽取结果均属于合法技能池。
3. **`GameSession` 技能作战效果运行拦截测试 (10项)**：
   - 验证装备 `energy_shield` 护盾时，模拟撞墙不死亡，护盾消耗并触发 `SHIELD_BREAK` 事件；
   - 验证碎盾后获得的无敌帧（`invincibleTicks`）期间自咬不触发 Game Over；
   - 验证装备 `phase_shift` 激活期间，蛇头穿过自身身体不触发自咬死亡；
   - 验证装备 `overclock` 期间获得的步进得分增加 50%；
   - 验证 `magnet_aura` 范围内食物坐标吸附判定生效。
4. **`LocalStorageAdapter` Schema 2.0 升级无损兼容测试 (4项)**：
   - 验证从 v1.3 数据加载自动升级至 v2.0；
   - 验证旧版成就与排行榜数据不受任何影响。

---

## 8. 下游开发工程师（关羽）实施拆解

为开发工程师（关羽）实施 S3 编码落地提供清晰的 5 步施工次序：

```mermaid
flowchart TD
    Step1["Step 1: 常量与存储升级 (Constants & LocalStorageAdapter)<br/>SCHEMA_VERSION = '2.0', 增补技能池配置与 Schema 2.0 自动迁移"] --> Step2["Step 2: 领域层 Roguelike 核心逻辑 (Domain Models & Services)<br/>实现 RoguelikeExpState, SkillRegistry, 扩充 GameSession 护盾/磁力/虚化"]
    Step2 --> Step3["Step 3: 视听与特效管线升级 (WebAudio & Canvas FX)<br/>WebAudioEngine 增补升级号角与碎盾音效，CanvasRenderer 绘制护盾气泡/磁力圈"]
    Step3 --> Step4["Step 4: HUD 与 3 选 1 卡牌选择弹窗 (Presentation UI)<br/>实现 EXP 进度条组件、技能图标栏、Roguelike 3 选 1 弹窗与按键 1/2/3 监听"]
    Step4 --> Step5["Step 5: 自动化单测补齐与纯内联单文件构建 (Tests & Build)<br/>补齐 25+ 项单测全绿 (188+ PASS)，运行 build.js 生成纯单文件 snake-standalone.html"]
```
