# 任务书：[G3] 贪吃蛇网站 v1.1 代码门禁评审 (TASK-20261127-015)

## 任务背景
- 项目名称：贪吃蛇单机网页版 (Snake Web)
- 当前版本：v1.1 迭代（视听引擎与炫酷机甲重构）
- 前序节点：
  - S3/S4 开发完成并通过全部 111 项单元测试断言（100% Pass）。
  - S5 独立代码评审由代码评审员（陆逊）完成，结论为 `Conditional Pass`（0 Blocker, 1 Major, 1 Minor, 2 Suggestion），建议 G3 风险档位为 **Medium**。
- 当前阶段：G3 代码准入门禁裁决

## 评审输入
1. **项目绝对路径**：`/Users/zwl/Desktop/test2`
2. **S5 独立代码审查报告**：`docs/reviews/code/S5-snake-code-review-v1.1-2026-11-27.md`
3. **S4 单元测试执行报告**：`docs/testing/snake-v1.1-unit-test-report-2026-11-27.md`
4. **S2 架构设计文档**：`docs/design/snake-web-architecture-v1.1.md`
5. **项目研发台账**：`docs/status/progress.md`

## 核心关注点与仲裁要求
1. **风险档位判定与定级**：依据陆逊建议之 Medium 档位进行独立评估；
2. **Major 缺陷（M-1 本地 file:/// 双击运行可能受 CORS 拦截）裁决**：
   - 是否必须在进入 S6/发布前由开发工程师（关羽）实施单文件打包（如提供 `bundle.js` / 自动兼容加载方案）或提供轻量本地静态服务方案；
   - 裁决该缺陷是否阻断 G3，或作为“条件通过 + 派发整改任务”处理。
3. **单元测试与架构契约准出核验**：核验 111/111 单测完备性与 0 GC 粒子池、Lookahead BGM 合成器架构遵从度。

## 目标产出
- 门禁评审报告路径：`docs/reviews/gate/G3-snake-code-gate-v1.1-2026-11-27.md`
- 格式规范：标准 Orca 质量门禁评审报告（包含风险定级、核验清单、Major/Minor 处置意见、裁决结论 Pass / Conditional Pass / Reject 及后续行动指导）。

