# 任务书：[S6轻量验收] 贪吃蛇网站 v1.2 昼夜双主题与特殊道具玩法验收 (TASK-20261127-021)

## 任务背景
- 项目名称：贪吃蛇单机网页版 (Snake Web)
- 当前版本：v1.2 轻量迭代档 (Minor)
- 输入依据：
  - 周瑜设计说明书：`docs/design/snake-web-v1.2-minor-spec.md`
  - 关羽单测与交付报告：`docs/testing/snake-v1.2-unit-test-report.md`
  - 当前源码与构建产物：`snake-standalone.html` (已同步打包完成)
- 运行机制：🟢 轻量迭代档 (Minor)。赵云执行全覆盖系统测试与离线双击验证，输出测试报告，PM 双签后直接交付。

## 核心测试项与验收标准
1. **工作区绝对路径**：`/Users/zwl/Desktop/test2`
2. **昼夜双主题验证**：
   - 白天（Day）明亮清爽白底与高对比度蛇身/食物显示；
   - 黑夜（Night）暗黑赛博霓虹机甲显示；
   - 顶部快捷按钮与快捷键（T键）切换平滑；
   - 刷新页面后偏好记忆保持正常（Schema 1.2 自动兼容与迁移）。
3. **特殊食物与道具玩法验证**：
   - 金苹果（⭐ Golden Apple）：限时 8 秒闪烁倒计时，吃下 +50 高分并爆发金光粒子；
   - 加速果（⚡ Speed Up）：吃下后移速明显加快 40 ticks 冲分；
   - 减速果（🐢 Slow Down）：吃下后降速便于长身穿梭；
   - 修剪果（✂️ Shrink）：安全修剪 2 节身体，保底 3 节不暴毙；
   - 各特殊食物对应独立 Web Audio 音效与粒子色彩。
4. **纯单机离线开箱即玩验证**：
   - 验证单文件 `snake-standalone.html` 在浏览器以 `file:///` 直接双击打开体验；
   - 自动化单测 `node tests/run-tests.js` 执行验证 126/126 断言 100% 全绿。

## 目标产出
- 测试总结报告：`docs/testing/snake-web-v1.2-test-summary.md`
- 结论评定（Pass / Fail）

