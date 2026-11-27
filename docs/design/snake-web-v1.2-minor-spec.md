# 需求与系统设计说明书 · 贪吃蛇网站 v1.2（昼夜双主题与特殊道具玩法）

**版本**：v1.2（轻量迭代档 · Minor Release）  
**模式**：🟢 轻量一体化输出（免冗余门禁，直通关羽开发与赵云验收）  
**文档编号**：`SPEC-SNAKE-20261127-019`  
**编写人**：方案架构师（周瑜）  
**主责阶段**：S1/S2 轻量需求与系统架构一体化  
**目标项目**：`test2`（贪吃蛇单机网页版 · Snake Web）  
**目标工作区绝对路径**：`/Users/zwl/Desktop/test2`  
**基线版本**：v1.1（`ARCH-SNAKE-20261127-002` / `REQ-SNAKE-20261127-002`）  

---

## 1. 迭代背景与设计目标

### 1.1 迭代背景
在 v1.1 成功上线原生 Web Audio 程序化 BGM 引擎与赛博霓虹粒子管线后，用户与业务方（老板指令）提出了进一步提升耐玩度与沉浸感的核心诉求：
1. **视觉偏好分化**：部分玩家在白天明亮环境或移动端户外游玩时，反馈暗黑霓虹界面反光严重；希望支持清爽明亮的**白天模式（Day/Light）**，并保留原有科技感**黑夜模式（Night/Dark）**，可一键自由切换与持久化存储。
2. **玩法深度与策略性**：当前只有单一苹果食物，玩法单一。要求引入**特殊食物/道具机制**（限时高分金苹果、加速果、减速果、修剪缩短蛇身剪刀果等），让玩家在走位反应与资源权衡之间产生丰富的博弈趣味。

### 1.2 核心设计目标与硬性约束
- **纯前端离线单机铁律**：零外部依赖、零网络请求，百分之百支持本地 `file:///` 协议双击直接启动与单文件 `snake-standalone.html` 同步构建交付。
- **DDD+OOP 领域模型平滑演进**：核心业务规则内聚在领域实体与值对象（`Food`, `Snake`, `GameSession`）中，保持面向对象封装与状态机自保，UI 与音频解耦。
- **向后兼容与平滑迁移**：Schema 升级至 `1.2`，自动向下兼容旧版 `1.0` 与 `1.1` 的配置数据，历史最高分与 Top 10 名人堂记录 100% 完整保留。
- **全绿单测保障**：规划新增单元测试，确保原有 111 项断言与新增用例 100% PASS。

---

## 2. 特性一：昼夜双主题体系设计

### 2.1 昼夜主题色彩与视觉规范

系统在原有的主题体系上进行升级，明确**白天模式（Day/Light）**与**黑夜模式（Night/Dark）**的双核心映射：

| 维度 / 变量 | 白天模式 (Day / Light) | 黑夜模式 (Night / Dark) |
|-------------|------------------------|-------------------------|
| **HTML 属性** | `data-theme="day"` | `data-theme="night"`（亦兼容 `neon`） |
| **整体色调风格** | 清新明亮、极简轻拟态、高可读性 | 赛博深空、未来机甲、深色暗黑 HUD |
| **页面主背景** | `--page-bg: #f4f6fa;` | `--page-bg: #07090e;` |
| **文字排版主色** | `--text-color: #1a202c;`（高对比暗灰蓝） | `--text-color: #e0f8ff;`（发光青白） |
| **辅助说明文字** | `--text-muted: #718096;` | `--text-muted: #648299;` |
| **悬浮面板与看板** | `--panel-bg: rgba(255, 255, 255, 0.88);` | `--panel-bg: rgba(13, 18, 31, 0.82);` |
| **面板边框与投影** | `--panel-border: rgba(0, 114, 255, 0.25);`<br>`box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);` | `--panel-border: rgba(0, 243, 255, 0.4);`<br>`box-shadow: 0 0 15px rgba(0, 243, 255, 0.3);` |
| **高亮主色调** | `--accent-color: #0066cc;`（蔚蓝活力） | `--accent-color: #00f3ff;`（荧光青） |
| **按钮背景与悬停** | `--btn-bg: #e8ecf4;` / 悬停 `#dbe2ee;` | `--btn-bg: #141b2e;` / 悬停 `#1c2642;` |
| **游戏网格背景** | `--canvas-bg: #ffffff;` | `--canvas-bg: #0a0b12;` |
| **网格线微弱分割** | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.04)` |
| **蛇头 / 蛇身渲染** | 头部深海蓝 `#0052cc`，身体蔚蓝至翠绿渐变，纯黑眼睛 | 头部荧光青 `#00f3ff`，身躯青蓝至紫粉渐变，发光眼睛 |

### 2.2 界面交互与快捷键切换
1. **顶部控制栏入口**：在 `<header id="top-header">` 增添显式的主题切换图标按钮：
   - 白天模式下展示太阳图标 `☀️`；
   - 黑夜模式下展示月亮图标 `🌙`；
   - 具备清晰的 Tooltip 与 `aria-label="切换昼夜主题"`。
2. **键盘全局快捷键**：映射快捷键 `KeyT`，按键即在 Day / Night 之间实时平滑切换。
3. **平滑过渡效果**：在 `body`, `#app-container`, `.modal-content`, `.score-box` 上设置 `transition: background 0.3s ease, color 0.3s ease, border-color 0.3s ease;`，切换无刺眼突变。

---

## 3. 特性二：特殊食物与道具玩法体系设计

### 3.1 食物种类枚举、权重与概率模型

当当前食物被蛇吃掉或因超时消失后，`FoodSpawner` 根据以下概率权重在空闲单元格中动态生成新食物：

| 食物类型 (`FoodType`) | 枚举值 | 生成权重 | 出现概率 | 视觉外观与图标 | 基础营养 / 尺寸 | 核心效果说明 |
|----------------------|--------|:--------:|:--------:|----------------|:---------------:|--------------|
| **普通红苹果 (Normal)** | `apple` | 80 | **80%** | 经典红色苹果 `#ff334b`，带嫩绿叶片 | 长度+1，标准得分 | 经典规则，永久常驻直到被吃 |
| **金苹果 (Golden Apple)** | `golden` | 10 | **10%** | 闪烁流光金黄色 `#ffd700`，带金色发光脉冲光环 | 长度+1，**3倍暴击得分**（Easy:30 / Normal:60 / Hard:90） | **限时道具（80 个 Tick，约 9~10 秒）**，倒计时最后 20 Tick 加速频闪，超时未吃自动蜕变回普通苹果 |
| **烈火加速果 (Speed Up)** | `speed_up` | 5 | **5%** | 炽焰橙色 `#ff6600`，内嵌闪电符文 `⚡` | 长度+1，标准得分 | 吞食后触发**临时加速（移速提升 35%，步长缩减）**，持续 40 个 Tick 后平滑恢复标准速度 |
| **寒冰减速果 (Slow Down)** | `slow_down` | 3 | **3%** | 极地冰蓝 `#00ccff`，内嵌雪花符文 `❄️` | 长度+1，标准得分 | 吞食后触发**临时减速（移速放缓 35%，步长拉长）**，持续 40 个 Tick，极其适合长蛇精准微操穿针引线 |
| **缩身剪刀果 (Shrink)** | `shrink` | 2 | **2%** | 翡翠翠绿 `#00ff88`，内嵌修剪剪刀 `✂️` | **长度减半**（身长减 3 节，最少保留初始 3 节），标准得分 | **救命神仙果**！修剪冗长蛇尾，大幅释放棋盘活动空间，绝境逢生 |

### 3.2 领域模型深度扩展（DDD + OOP）

#### 3.2.1 `Food` 值对象增强
```javascript
/**
 * @file: /js/domain/models/Food.js
 * @description: 增强版食物值对象，携带道具类型与倒计时属性
 */
export const FoodType = Object.freeze({
  APPLE: 'apple',
  GOLDEN: 'golden',
  SPEED_UP: 'speed_up',
  SLOW_DOWN: 'slow_down',
  SHRINK: 'shrink'
});

export class Food {
  /**
   * @param {CellCoordinate} coordinate 
   * @param {string} [type=FoodType.APPLE]
   * @param {number} [ttl=0] - 存活时间 (Tick数)，0 为永久常驻
   */
  constructor(coordinate, type = FoodType.APPLE, ttl = 0) {
    if (!coordinate) {
      throw new TypeError('coordinate is required');
    }
    this.coordinate = coordinate;
    this.type = type;
    this.ttl = ttl;
    this.initialTtl = ttl;
    Object.freeze(this);
  }

  get x() { return this.coordinate.x; }
  get y() { return this.coordinate.y; }

  get isTemporary() {
    return this.initialTtl > 0;
  }

  /**
   * 创建下一个生命周期状态的 Food（不可变对象推演）
   * @returns {Food|null} ttl 耗尽返回 null
   */
  decay() {
    if (!this.isTemporary) return this;
    if (this.ttl <= 1) return null;
    return new Food(this.coordinate, this.type, this.ttl - 1);
  }

  occupies(coord) {
    return this.coordinate.equals(coord);
  }
}
```

#### 3.2.2 `FoodSpawner` 随机权重生成算法
```javascript
export class FoodSpawner {
  constructor(gridWidth = 20, gridHeight = 20) {
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;
    this.weights = [
      { type: FoodType.APPLE, weight: 80, ttl: 0 },
      { type: FoodType.GOLDEN, weight: 10, ttl: 80 },    // 约 9.6s (120ms tick)
      { type: FoodType.SPEED_UP, weight: 5, ttl: 0 },
      { type: FoodType.SLOW_DOWN, weight: 3, ttl: 0 },
      { type: FoodType.SHRINK, weight: 2, ttl: 0 }
    ];
  }

  spawn(snake) {
    // 1. 获取剩余空闲网格（复用既有安全避开蛇身算法）
    const freeCells = this._getAvailableCells(snake);
    if (freeCells.length === 0) return null;

    const chosenCoord = freeCells[Math.floor(Math.random() * freeCells.length)];

    // 2. 权重轮盘赌抽奖
    const totalWeight = this.weights.reduce((sum, item) => sum + item.weight, 0);
    let rand = Math.random() * totalWeight;
    let chosenItem = this.weights[0];

    for (const item of this.weights) {
      if (rand < item.weight) {
        chosenItem = item;
        break;
      }
      rand -= item.weight;
    }

    return new Food(chosenCoord, chosenItem.type, chosenItem.ttl);
  }
}
```

#### 3.2.3 `Snake` 实体扩展：身躯修剪能力 (`shrink`)
```javascript
// 在 Snake.js 增补安全修剪方法
shrink(reduceCount = 3, minLength = 3) {
  const targetLength = Math.max(minLength, this._segments.length - reduceCount);
  if (this._segments.length > targetLength) {
    this._segments = this._segments.slice(0, targetLength);
    return true;
  }
  return false;
}
```

#### 3.2.4 `GameSession` 状态机与道具增益（Buff）调度
在 `GameSession` 聚合根中管理道具生效与衰退状态：
- `activeBuff`: `{ type: 'speed_up' | 'slow_down' | null, remainingTicks: 0 }`
- 每个 `step()` 执行时：
  1. 检查食物生命期：若 `food.isTemporary`，调用 `food = food.decay()`；若超时消失，触发 `FOOD_EXPIRED` 事件并立即重新生成一颗普通苹果保底；
  2. 发生进食时，依据 `food.type` 执行特定领域逻辑：
     - `APPLE`：长度+1，普通得分；
     - `GOLDEN`：长度+1，**3倍得分**；
     - `SPEED_UP`：长度+1，普通得分，激活加速 Buff 40 Ticks；
     - `SLOW_DOWN`：长度+1，普通得分，激活减速 Buff 40 Ticks；
     - `SHRINK`：执行 `snake.shrink(3, 3)`，普通得分；
  3. 若存在生效中的 Buff，递减 `remainingTicks`，归零时重置为 `null`；
  4. 步进结果包输出 `buff: this.activeBuff`，驱动外层时钟协调器动态调整 Tick 间隔。

### 3.3 视听反馈引擎升级（Web Audio & Canvas FX）

| 道具事件 | Web Audio 声音反馈参数 | Canvas 粒子爆破色彩与视效 |
|----------|------------------------|--------------------------|
| **吃金苹果** | 明亮双琶音（方波 880Hz -> 1174Hz(D6)，清脆高亢） | 24 颗炫目金色火花（`#ffd700`），外带金色环形扩散射线 |
| **吃加速果** | 向上音阶滑音（锯齿波 400Hz -> 800Hz，充满推背感） | 20 颗烈焰橙色火花（`#ff6600`） |
| **吃减速果** | 向下圆润音阶（正弦波 600Hz -> 300Hz，柔和降速） | 20 颗冰蓝晶莹雪花火花（`#00ccff`） |
| **吃修剪果** | 剪刀短促音（方波连续两声 520Hz 短咔哒声） | 20 颗翡翠绿火花（`#00ff88`），蛇尾截断处喷射脱落碎屑 |
| **金苹果将尽** | 倒计时最后 20 Tick，每 5 Tick 轻微蜂鸣提醒 | 金苹果正弦脉冲频率翻倍，光芒明灭闪烁 |

---

## 4. 本地存储 Schema 1.2 升级与向下兼容规范

### 4.1 Schema 1.2 结构定义
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "SnakeUserPreferences_v1_2",
  "type": "object",
  "required": ["version", "theme", "difficulty", "soundEnabled", "bgmEnabled", "lastPlayerName"],
  "properties": {
    "version": { "type": "string", "enum": ["1.2"] },
    "theme": {
      "type": "string",
      "enum": ["day", "night", "neon", "classic", "retro"],
      "default": "day"
    },
    "difficulty": { "type": "string", "enum": ["easy", "normal", "hard"], "default": "normal" },
    "soundEnabled": { "type": "boolean", "default": true },
    "bgmEnabled": { "type": "boolean", "default": true },
    "lastPlayerName": { "type": "string", "maxLength": 12, "default": "Player 1" }
  }
}
```

### 4.2 自动无损升级逻辑（`LocalStorageAdapter`）
- 当读取到已有存储：
  - 若 `version === "1.0"`：注入 `bgmEnabled: true`，并将 `theme` 映射（保留已有或迁移），提升为 `1.2`；
  - 若 `version === "1.1"`：版本号直接提升为 `1.2`，若原本为 `neon` 则自动无缝对应夜间风格；若用户主动选过 `day` 则记忆；
  - 自动回写物理存储，**历史最高分（`snake_game_v1_highscore`）与名人堂排行榜（`snake_game_v1_leaderboard`）绝对保持只读与无损追加**。

---

## 5. 单测用例规划与验收门禁

在 `tests/` 套件中扩充测试矩阵，保持原 111 项测试断言 100% 稳定的同时，增补不少于 25 项 v1.2 专属断言：

1. **`domain.test.js` 扩展（增测 15 项）**：
   - 验证 `FoodType` 枚举定义完备；
   - 验证 `Food` 临时道具 `decay()` 倒计时扣减，归零时返回 `null`；
   - 验证 `FoodSpawner` 在蛇身较长时依然 100% 安全避开蛇身；
   - 验证 `FoodSpawner` 权重抽奖分布正常；
   - 验证 `Snake.shrink()` 能够正确截断身段且绝不低于保底 3 节；
   - 验证吃金苹果得分计算翻 3 倍；
   - 验证加速/减速/修剪道具的吞食与 Buff 状态跃迁及过期恢复。
2. **`storage.test.js` 扩展（增测 10 项）**：
   - 验证旧版 `1.0` 与 `1.1` 配置平滑自动跃迁至 `1.2`；
   - 验证新支持的 `day` 与 `night` 主题持久化与防篡改兜底；
   - 验证历史排行榜记录在 v1.2 下 100% 完好无损。

---

## 6. 下游实施建议与关羽（开发）任务拆解

为开发工程师（关羽）实施 S3 编码提供模块依赖拆解：
1. **模块 1（数据与基础设施）**：
   - `Constants.js`：升级 `SCHEMA_VERSION = '1.2'`，增补 `FoodType` 常量与道具音效参数；
   - `LocalStorageAdapter.js`：升级迁移拦截器支持 `1.2` 及 `day` / `night` 主题。
2. **模块 2（领域核心升级）**：
   - `Food.js`：实现 `type`, `ttl`, `decay()`；
   - `Snake.js`：实现 `shrink()`；
   - `FoodSpawner.js`：实现道具权重轮盘生成；
   - `GameSession.js`：接管道具效果计算、金苹果时钟衰退与 Buff 状态管理。
3. **模块 3（应用编排与渲染）**：
   - `GameCoordinator.js`：根据 `session.activeBuff` 动态换算当前 Tick 时钟间隔；
   - `CanvasRenderer.js`：绘制不同道具食物的特色材质（金色流光苹果、闪电橙、冰蓝雪花、绿剪刀）；
   - `WebAudioEngine.js`：新增道具吞食专用音效合成方法。
4. **模块 4（UI 与昼夜样式）**：
   - `themes.css`：完善 `[data-theme="day"]` 与 `[data-theme="night"]` 变量组；
   - `index.html`：在 Header 挂载昼夜切换按钮与快捷键 `T` 提示；
   - `build.js`：运行单文件编译，生成最新 `snake-standalone.html`。
5. **模块 5（自测验证）**：
   - 运行 `node tests/run-tests.js` 确认全部通过，移交赵云验收。
