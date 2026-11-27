# 任务书：[G4] 贪吃蛇网站 v1.1 发布门禁终审 (TASK-20261127-018)

## 任务背景
- 项目名称：贪吃蛇单机网页版 (Snake Web)
- 当前版本：v1.1 迭代（视听引擎与机甲炫酷重构）
- 前序节点：
  - S1 需求分析与 G1 门禁通过（諸葛亮、司马懿）。
  - S2 架构设计与 G2 门禁通过（周瑜、司马懿）。
  - S3/S4 开发与单测全部 111 项测试 100% 通过（关羽）。
  - S5 独立代码审查出具 Conditional Pass，指出 M-1（陆逊）。
  - G3 代码门禁裁决 Conditional Pass 并要求闭环 M-1（司马懿）。
  - M-1 独立单文件打包整改完成，构建出 standalone 版本（关羽）。
  - S6 系统测试完成，111 项单测全绿，离线双击验证 100% 通过，测试结论 Pass，遗留 Blocker=0, Major=0（赵云）。
- 当前阶段：G4 发布准入门禁终审

## 评审输入
1. **工作区绝对路径**：`/Users/zwl/Desktop/test2`
2. **S6 系统测试总结报告**：`docs/testing/snake-web-v1.1-test-summary-2026-11-27.md`
3. **M-1 整改验收报告**：`docs/testing/M1-remediation-report.md`
4. **S4 单元测试执行报告**：`docs/testing/snake-v1.1-unit-test-report-2026-11-27.md`
5. **S5 独立代码审查报告**：`docs/reviews/code/S5-snake-code-review-v1.1-2026-11-27.md`
6. **PRD 文档**：`docs/requirements/snake-web-prd-v1.1.md`
7. **架构文档**：`docs/design/snake-web-architecture-v1.1.md`
8. **项目台账**：`docs/status/progress.md`

## 核心核验清单
1. **遗留缺陷清零核验**：Blocker=0, Major=0，M-1 验证彻底闭环；
2. **自动化测试 100% 通过**：111/111 单元测试断言全部通过；
3. **离线与单机发布就绪性核验**：纯前端无后端、零外部网络资源，支持免安装本地双击 `file:///` 即开即玩；
4. **视听新特性闭环**：Web Audio 8-bit BGM、粒子系统 0 GC 约束、微震动与赛博机甲 UI 均满足 PRD 验收标准；
5. **终审裁决与 PM 双签栏**：给出明确裁决结论（Pass / Reject），并预留 PM 终审双签栏位。

## 目标产出
- 终审报告路径：`docs/reviews/gate/G4-snake-release-v1.1-2026-11-27.md`

