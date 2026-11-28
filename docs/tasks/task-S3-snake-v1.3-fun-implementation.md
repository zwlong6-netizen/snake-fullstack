# 任务书：[S3/S4开发单测] 贪吃蛇网站 v1.3 趣味特性落地与纯内联单文件构建 (TASK-20261128-024)

## 任务背景
- 项目名称：贪吃蛇单机网页版 (Snake Web)
- 当前版本：v1.3 趣味特性迭代
- 输入依据：方案架构师（周瑜）交付之《需求与系统设计说明书 (v1.3)》`docs/design/snake-web-v1.3-fun-spec.md`
- 执行模式：**🟢 轻量迭代档 (Minor)**。关羽完成编码与单测，同步构建 100% 纯内联单文件 `snake-standalone.html` 并输出单测报告，直接交付赵云验收。

## 目标与实现规范
1. **工作区绝对路径**：`/Users/zwl/Desktop/test2`
2. **纯前端单机铁律**：零外部依赖、零网络请求，保证 `snake-standalone.html` 是 **100% 真正纯内联单文件**（所有 JS 与 CSS 完整内嵌在 `<style>` 和 `<script>` 标签内，绝对无外链 `bundle.js`），在无网环境下直接双击 `file:///` 秒开即玩。
3. **功能落地要求**：
   - **特性一：穿墙/环形空间模式 (Portal Mode)**
     - 在设置面板中增加“穿墙模式开关”；
     - 开启时蛇头跨越网格边缘平滑回绕对侧，伴随粒子穿梭与 Web Audio 量子折跃音效；撞自身依然暴毙判定。
   - **特性二：连击 Combo 奖励系统**
     - 3.5 秒内连续吃食物累加 Combo 计数；
     - 分数加成系数动态放大（1x -> 1.5x -> 2x -> 3x）；
     - Canvas/HUD 呈现 Combo 连击数字动效；
     - 达到 5 连击触发短暂 Fever 狂热光效。
   - **特性三：个性化皮肤系统 (Neon / Rainbow / Mecha / Ghost)**
     - 在设置中提供 4 套皮肤选项；
     - `CanvasRenderer` 依据皮肤配置渲染不同风格蛇身（高光霓虹、彩虹色谱节节渐变、硬核机甲金属方块、幽灵半透明呼吸）。
   - **特性四：本地离线成就系统**
     - 实现 `AchievementService`，定义 4~6 项里程碑成就（初出茅庐、连击大师、量子行者、千分王者等）；
     - 解锁时触发游戏内浮层弹窗通知并播放喜庆音效；
     - 设置面板中增加“我的成就”查看列表。
   - **特性五：存储与 Schema 1.3 迁移**
     - `LocalStorageAdapter` 自动向下兼容升版至 1.3，保留历史所有记录与偏好。
4. **单测与构建**：
   - 补充新增单元测试（穿墙回绕、Combo 判定衰减、皮肤配置合法性、成就触发与存储）；确保原有 126 项断言继续 100% 通过；
   - 运行 `node build.js` 重新生成 `snake-standalone.html`（务必验证内部无任何外部 script 引用）；
   - 运行 `node tests/run-tests.js` 确保全部自动化测试断言 100% PASS。
5. **交付产物**：
   - 源码变更：`js/**`, `css/**`, `index.html`, `snake-standalone.html`, `tests/**`
   - 单测交付报告：`docs/testing/snake-v1.3-unit-test-report.md`

