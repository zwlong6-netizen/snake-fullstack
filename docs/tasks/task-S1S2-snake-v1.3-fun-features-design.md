# 任务书：[S1/S2轻量设计] 贪吃蛇网站 v1.3 趣味特性体系设计说明书 (TASK-20261128-023)

## 任务背景
- 项目名称：贪吃蛇单机网页版 (Snake Web)
- 当前版本：v1.3 趣味扩展迭代
- 客户（老板指令）：实施 4 项趣味增强特性：
  1. 🌀 穿墙/环形空间模式开关（Portal/Wrap-around Mode）；
  2. 🔥 连击 Combo 与狂热连吃计分奖励系统（Combo Streak）；
  3. 🌈 个性化蛇身皮肤系统（Neon 霓虹、Rainbow 彩虹、Mecha 机甲、Ghost 幽灵）；
  4. 🏆 本地离线成就勋章系统（Milestone Achievements）。
- 执行模式：**🟢 轻量迭代档 (Minor)**。需求与架构一体化输出，免冗余门禁，直通关羽开发与赵云验收。

## 目标与规范要求
1. **工作区绝对路径**：`/Users/zwl/Desktop/test2`
2. **纯前端离线单机铁律**：零外部依赖、零网络请求，保证 `snake-standalone.html` 为 100% 真正纯内联单文件，双击即玩。
3. **架构与领域模型规划**：
   - **穿墙模式 (Portal Mode)**：在 `CollisionDetector` 或 `GameSession` 中支持边界回绕（x < 0 -> x = width-1，反之亦然），提供折跃音效与折跃粒子提示；
   - **连击系统 (Combo Streak)**：连续吃食物时间间隔（如 <= 3.5 秒），comboCount 累加，计分系数放大（1x -> 1.5x -> 2x -> 3x），HUD 显示 Combo 飘字动画；
   - **多皮肤系统 (Skin Registry)**：`CanvasRenderer` 渲染蛇身时依据当前皮肤策略（霓虹高光、彩虹渐变轮替、机甲方形描边、幽灵半透明呼吸）进行绘制；
   - **成就系统 (AchievementService)**：定义 4~6 项经典成就，检测触发后弹窗提示，持久化存储于 `localStorage`（Schema 1.3 自动迁移）；
   - 规定单测规划（新增用例，确保原有 126 项断言继续 100% 通过）。

## 目标产出
- 设计说明书：`docs/design/snake-web-v1.3-fun-spec.md`

