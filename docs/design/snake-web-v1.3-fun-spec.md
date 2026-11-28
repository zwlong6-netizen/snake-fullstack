# 需求与系统设计说明书 · 贪吃蛇网站 v1.3（趣味特性体系）

**版本**：v1.3（趣味特性增强档 · Fun & Engagement Minor Release）  
**模式**：🟢 轻量迭代档 (Minor) · 需求与架构一体化输出（免冗余门禁，直通关羽开发与赵云验收）  
**文档编号**：`SPEC-SNAKE-20261128-023`  
**编写人**：方案架构师（周瑜）  
**主责阶段**：S1/S2 轻量需求与系统架构一体化  
**目标项目**：`test2`（贪吃蛇单机网页版 · Snake Web）  
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`  
**基线版本**：v1.2（`SPEC-SNAKE-20261127-019`）  

---

## 1. 迭代背景与设计目标

### 1.1 迭代背景
在 v1.2 成功上线昼夜双主题与 5 种特殊道具玩法后，贪吃蛇单机网站的视听与操控表现深受好评。为进一步增强游戏爽感、操作上限与长期黏性，业务方（老板指令）决定在 v1.3 引入 4 项标志性趣味扩展特性：
1. 🌀 **穿墙/环形空间模式开关（Portal/Wrap-around Mode）**：打破撞墙必死的传统束缚，支持经典环形拓扑世界，给休闲玩家与手速狂人自由选择权；
2. 🔥 **连击 Combo 与狂热连吃计分奖励系统（Combo Streak System）**：短时间内连续进食触发 Combo 连击与狂热乘数（1x -> 1.5x -> 2x -> 3x），配以屏幕连击飘字微动效，激发连续追逐道具的极致刺激感；
3. 🌈 **个性化蛇身皮肤系统（Skin Registry）**：除整体 UI 主题外，赋予蛇身独立的皮肤外观选择：`Neon` 赛博霓虹、`Rainbow` 七彩流光、`Mecha` 机甲硬核、`Ghost` 幽灵半透明呼吸；
4. 🏆 **本地离线成就勋章系统（Milestone Achievements）**：达成里程碑目标（首杀、连击达人、穿墙旅行者、千分王者等）即时弹窗解锁，离线持久化于 `localStorage`。

### 1.2 核心设计目标与硬性铁律
- **纯前端离线单机铁律**：零外部依赖、零网络请求，保证 `snake-standalone.html` 为 100% 真正的纯内联单文件（HTML/CSS/JS 全内嵌），双击即可在无网环境下畅玩。
- **DDD+OOP 领域模型平滑演进**：核心业务规则内聚在领域实体与服务（`GameSession`, `CollisionDetector`, `AchievementService`）中，确保封装性与可测试性。
- **向后兼容与存储无缝迁移**：Schema 升至 `1.3`，新增 `portalMode`、`skin`、`achievements` 字段，旧版 `1.0/1.1/1.2` 偏好数据自动平滑迁移回写，历史最高分与 Top 10 排行榜绝对保全。
- **单测用例覆盖**：保持原有 126 项断言继续 100% PASS，新增不少于 20 项断言（穿墙回绕、连击衰退、皮肤合法性、成就触发判定等）。

---

## 2. 特性一：穿墙 / 环形空间模式（Portal / Wrap-around Mode）

### 2.1 业务规则与模式定义
- **普通撞墙模式（Classic Wall）**：`portalMode = false`。蛇头超出坐标 `[0, 19]` 立即触发 `COLLISION: WALL`，游戏结束。
- **穿墙环形模式（Portal Mode）**：`portalMode = true`。蛇头超出网格边界时，无缝穿梭至对侧边界：
  - `x < 0` $\rightarrow$ `x = 19`；
  - `x >= 20` $\rightarrow$ `x = 0`；
  - `y < 0` $\rightarrow$ `y = 19`；
  - `y >= 20` $\rightarrow$ `y = 0`；
  - **自咬判定依然严格有效**：穿墙并不意味着无敌，蛇头若撞上自身躯干，依然判定死亡！

### 2.2 领域层实现契约
在 `CollisionDetector.js` 与 `GameSession.js` 扩展支持穿墙模式：

```javascript
// CollisionDetector.js 扩展
export class CollisionDetector {
  constructor(gridWidth = 20, gridHeight = 20) {
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;
  }

  isOutOfBounds(targetCoord) {
    if (!targetCoord) return true;
    return (
      targetCoord.x < 0 ||
      targetCoord.x >= this.gridWidth ||
      targetCoord.y < 0 ||
      targetCoord.y >= this.gridHeight
    );
  }

  /**
   * 环形空间坐标折跃映射
   * @param {CellCoordinate} coord 
   * @returns {CellCoordinate} 折跃后合法坐标
   */
  wrapCoordinate(coord) {
    let x = (coord.x % this.gridWidth + this.gridWidth) % this.gridWidth;
    let y = (coord.y % this.gridHeight + this.gridHeight) % this.gridHeight;
    return new CellCoordinate(x, y);
  }

  isSelfBite(targetCoord, snake) {
    if (!targetCoord || !snake) return false;
    return snake.occupiesBody(targetCoord);
  }
}
```

在 `GameSession.js` 的 `step()` 中：
```javascript
let nextHead = this.snake.peekNextHead();

if (this.portalMode) {
  const wrapped = this.collisionDetector.wrapCoordinate(nextHead);
  const didWrap = !wrapped.equals(nextHead);
  nextHead = wrapped;
  if (didWrap) {
    this.teleportCount = (this.teleportCount || 0) + 1;
    // 输出折跃事件，触发折跃视听特效
    this.lastTeleport = { from: this.snake.head, to: nextHead };
  }
} else {
  if (this.collisionDetector.isOutOfBounds(nextHead)) {
    this.state = SessionState.GAME_OVER;
    return { type: 'COLLISION', reason: 'WALL', score: this.score };
  }
}

// 自咬检测
if (this.collisionDetector.isSelfBite(nextHead, this.snake)) {
  this.state = SessionState.GAME_OVER;
  return { type: 'COLLISION', reason: 'SELF', score: this.score };
}
```

### 2.3 穿墙视听特效
- **声音合成**：Web Audio 合成高频太空折跃滑音（正弦波 440Hz -> 880Hz 跃升，时长 0.08s）；
- **粒子反馈**：在穿越点喷射 8 颗带有青蓝/紫粉光芒的“折跃火花”。

---

## 3. 特性二：连击 Combo 与狂热连吃计分奖励系统

### 3.1 连击机制与倍率阶梯
- **连击时间窗（Combo Window）**：进食后开启持续 **3.5 秒**（即 3500ms，在 120ms/Tick 下相当于约 30 个 Tick）的连击窗口；
- **连击累加与倍率递增**：
  - 第 1 次进食：Combo = 1，得分倍率 $\times 1.0$；
  - 窗口内第 2 次进食：Combo = 2，得分倍率 $\times 1.5$；
  - 窗口内第 3 次进食：Combo = 3，得分倍率 $\times 2.0$；
  - 窗口内第 4 次及以上进食：Combo $\ge 4$（**FEVER 狂热模式**），得分倍率 $\times 3.0$！
- **衰退机制**：若超过 3.5 秒未吃到任何食物，连击计数器清零，倍率重置回 1.0x。

### 3.2 计分公式与聚合根集成
在 `GameSession` 维护连击状态：
```javascript
this.comboCount = 0;
this.comboRemainingMs = 0; // 连击倒计时剩余毫秒
this.maxComboInSession = 0;
```
每帧或每个 Tick 递减 `comboRemainingMs`；当发生进食时：
```javascript
if (this.comboRemainingMs > 0) {
  this.comboCount += 1;
} else {
  this.comboCount = 1;
}
this.comboRemainingMs = 3500; // 重置 3.5 秒
if (this.comboCount > this.maxComboInSession) {
  this.maxComboInSession = this.comboCount;
}

// 计算倍率
let multiplier = 1.0;
if (this.comboCount === 2) multiplier = 1.5;
else if (this.comboCount === 3) multiplier = 2.0;
else if (this.comboCount >= 4) multiplier = 3.0;

const basePoints = this.scoreMap[this.difficulty] || 20;
const finalPoints = Math.round(basePoints * multiplier * (isGolden ? 3 : 1));
this.score += finalPoints;
```

### 3.3 UI 连击飘字动效（Combo Float Text）
- 当 `comboCount >= 2` 时，在 Canvas 蛇头上方或 HUD 看板弹出动态飘字：
  - `Combo x2! (+30)`
  - `Combo x3! (+40)`
  - `🔥 FEVER x3.0! (+60)`（火焰红橙色跳动缩放）；
- 飘字伴随向上漂移 20px 与 0.6 秒淡出（CSS / Canvas 绘制）。

---

## 4. 特性三：个性化蛇身皮肤系统（Skin Registry）

### 4.1 4 款专属皮肤风格定义

系统提供独立的蛇身皮肤切换，且与整体 UI 昼夜主题解耦，可任意搭配：

| 皮肤标识 (`skinId`) | 皮肤名称 | 视觉风格描述 | 头部绘制 | 身体绘制 | 眼睛与辉光 |
|---------------------|----------|--------------|----------|----------|------------|
| `neon` | **赛博霓虹 (Cyber Neon)** | 默认流光科技感 | 荧光青 `#00f3ff`，强漫反射 Glow 12px | 头部青蓝至尾部紫粉渐变，圆角矩形 | 白色高亮眼白，深黑瞳孔 |
| `rainbow` | **七彩彩虹 (Chroma Rainbow)** | 炫彩七色光谱滚动 | 纯金黄色 `#ffd700`，彩虹拖尾光芒 | 依据节点在蛇身长度比例动态呈现红橙黄绿青蓝紫 HSL 滚动环状色彩 | 晶莹白眼，七彩闪烁 |
| `mecha` | **机甲重炮 (Steel Mecha)** | 硬派工业合金 | 碳素黑钛金 `#2b2d42`，硬朗切角描边 | 双色交替装甲板块（深灰 `#3d405b` 与亮金 `#f4a261` 斑纹），内部刻线 | 机械发光红眼，战术瞄准风格 |
| `ghost` | **幽灵幻影 (Ghost Phantom)** | 虚空半透幽灵 | 幽灵冰青 `#80ffea`，透明度 0.75 | 整体应用 `ctx.globalAlpha = 0.65`，半透明虚化，带正弦波呼吸脉冲 | 发光浅蓝空洞之眼 |

### 4.2 皮肤渲染器策略模式（`SkinRegistry`）
在 `CanvasRenderer.js` 中抽象皮肤渲染策略接口：
```javascript
export const SKINS = Object.freeze({
  NEON: 'neon',
  RAINBOW: 'rainbow',
  MECHA: 'mecha',
  GHOST: 'ghost'
});

export class SkinRegistry {
  static getRenderer(skinName) {
    switch (skinName) {
      case SKINS.RAINBOW:
        return this.drawRainbowSnake;
      case SKINS.MECHA:
        return this.drawMechaSnake;
      case SKINS.GHOST:
        return this.drawGhostSnake;
      case SKINS.NEON:
      default:
        return this.drawNeonSnake;
    }
  }

  // 渲染具体实现见第 7 节与实施代码
}
```

---

## 5. 特性四：本地离线成就勋章系统（Milestone Achievements）

### 5.1 成就清单与解锁判定准则

系统内建 6 项具有挑战性与趣味性的成就勋章，纯前端本地计算并持久化：

| 成就 ID (`id`) | 徽章名称 | 图标 | 解锁条件 (Condition) | 奖励文案 / 描述 |
|---------------|----------|:----:|----------------------|-----------------|
| `first_blood` | **初露锋芒** | 🍎 | 单局成功吃下第 1 颗食物 | 踏出成为贪食蛇的第一步！ |
| `combo_master` | **连击达人** | 🔥 | 单局达成 $\ge 5$ 连击 (Combo $\ge 5$) | 手速惊人，食物停不下来！ |
| `portal_traveler`| **时空穿梭者** | 🌀 | 在穿墙模式下单局穿墙累计达到 10 次 | 空间折跃，墙壁不过是虚妄！ |
| `golden_hunter` | **黄金猎手** | 👑 | 成功吃下限时金苹果 3 次（累计） | 敏锐嗅觉，财富尽在囊中！ |
| `centipede` | **百尺巨蟒** | 🐉 | 蛇身长度达到 25 节 | 庞然大物，霸占整个棋盘！ |
| `legendary_score`| **传奇王者** | 🏆 | 单局得分突破 500 分 | 登峰造极，荣登殿堂传说！ |

### 5.2 成就服务类契约 (`AchievementService`)
```javascript
/**
 * @file: /js/application/AchievementService.js
 * @description: 本地离线成就勋章服务
 */
export class AchievementService {
  constructor(storageAdapter, eventBus = null) {
    this.storage = storageAdapter;
    this.eventBus = eventBus;
    this.achievements = this.loadAchievements();
  }

  loadAchievements() {
    return this.storage.getAchievements(); // 返回已解锁 id 数组，如 ['first_blood']
  }

  isUnlocked(id) {
    return this.achievements.includes(id);
  }

  /**
   * 触发检测并尝试解锁
   * @param {string} id 
   * @param {Object} [context] 
   * @returns {boolean} 是否为初次解锁
   */
  checkAndUnlock(id, context = {}) {
    if (this.isUnlocked(id)) return false;

    // 达成解锁
    this.achievements.push(id);
    this.storage.saveAchievements(this.achievements);

    // 广播成就解锁事件（触发 UI Toast 与成就音效）
    if (this.eventBus) {
      this.eventBus.emit('ACHIEVEMENT_UNLOCKED', { id, definition: ACHIEVEMENTS_DEF[id] });
    }
    return true;
  }
}
```

### 5.3 视听反馈与弹窗展示
- **解锁反馈**：屏幕右上方弹出磨砂玻璃金色成就勋章卡片（持续 3 秒，平滑滑入滑出），伴随 Web Audio 经典胜利三连音琶音（C5 -> E5 -> G5 -> C6）；
- **成就看板**：在设置或排行榜旁增设【成就勋章】弹窗面板，展示全部 6 项成就的达成状态与达成时间。

---

## 6. 本地存储 Schema 1.3 升级与向下兼容

### 6.1 Schema 1.3 结构规范
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "SnakeUserPreferences_v1_3",
  "type": "object",
  "required": [
    "version", "theme", "difficulty", "soundEnabled", "bgmEnabled",
    "lastPlayerName", "portalMode", "skin"
  ],
  "properties": {
    "version": { "type": "string", "enum": ["1.3"] },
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

### 6.2 存储键扩展
新增独立键：`snake_game_v1_achievements`（数组，存储已解锁的成就 ID）。

### 6.3 适配器平滑迁移
在 `LocalStorageAdapter.js` 中：
- 读取到旧版数据（`version < "1.3"`）时：
  - 自动补齐 `portalMode: false` 与 `skin: 'neon'`；
  - 保持旧版 `theme`、`difficulty`、`soundEnabled`、`bgmEnabled` 与昵称不变；
  - 版本号提升为 `1.3` 并物理持久化回写；
  - 原有最高分与排行榜无损保留。

---

## 7. 单元测试规划（新增用例清单）

在 `tests/run-tests.js` 套件中扩充测试，确保原有 126 项断言继续 100% 通过的前提下，新增不少于 20 项断言：

1. **穿墙逻辑单测 (`domain.test.js`)**：
   - 验证 `portalMode = true` 时，蛇头出边界 `(-1, 5)` 回绕至 `(19, 5)`；
   - 验证出边界 `(20, 10)` 回绕至 `(0, 10)`；
   - 验证穿墙模式下蛇头撞击身体仍然正确判定死亡（自咬判定不失效）。
2. **连击 Combo 衰减单测 (`domain.test.js`)**：
   - 验证时间窗内第 2 次进食 `combo = 2, multiplier = 1.5`；
   - 验证连击达 4 次及以上进入狂热状态 `multiplier = 3.0`；
   - 验证超时后连击重置为 1。
3. **皮肤与成就单测 (`storage.test.js`)**：
   - 验证 Schema 1.0/1.1/1.2 自动无损迁移至 1.3，补齐 `portalMode`、`skin`；
   - 验证 `AchievementService` 初次触发返回 true，重复触发幂等返回 false；
   - 验证已解锁成就持久化与清空。

---

## 8. 下游开发工程师（关羽）实施拆解

为开发工程师（关羽）实施 S3 编码提供清晰实施路径：
1. **步骤 1：常量与存储契约更新**
   - 更新 `Constants.js`（`SCHEMA_VERSION = '1.3'`，增补 `SKINS`、`ACHIEVEMENTS_DEF` 常量）；
   - 更新 `LocalStorageAdapter.js`（实现 Schema 1.3 自动迁移与 `getAchievements/saveAchievements`）。
2. **步骤 2：领域核心穿墙与连击升级**
   - `CollisionDetector.js`：增补 `wrapCoordinate(coord)`；
   - `GameSession.js`：构造函数接收 `portalMode`，`step()` 集成环形折跃与连击计算。
3. **步骤 3：成就服务与音效扩展**
   - 创建 `js/application/AchievementService.js`；
   - `WebAudioEngine.js` 扩展穿墙折跃音效与成就解锁欢呼音效。
4. **步骤 4：多皮肤 Canvas 渲染与 UI 动效**
   - `CanvasRenderer.js` 实现 Rainbow、Mecha、Ghost 专属渲染分支；
   - `index.html` 增补穿墙模式开关 Toggle、皮肤选择下拉框/按钮组、成就弹窗；
   - 实现 Combo 连击漂浮文字与成就解锁 Toast。
5. **步骤 5：构建与自动化单测**
   - 补充 `tests/` 用例，运行测试确保全绿；
   - 运行 `node build.js` 重新生成 100% 纯内联单文件 `snake-standalone.html`。
