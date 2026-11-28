# 架构与核心领域模型备忘

## 1. DDD 分层体系
- **领域层 (`js/domain/`)**：
  - `models/`：`Snake.js`（蛇身双向队列与移动）、`Food.js`（食物状态衰减与限时金苹果）、`GameSession.js`（连击衰减、得分倍率、Roguelike升级经验与护盾免死判定）、`RoguelikeSystem.js`（5款技能卡牌池与抽卡逻辑）。
  - `services/`：`CollisionDetector.js`（边界检测与穿墙折跃映射）。
- **应用层 (`js/application/`)**：
  - `GameCoordinator.js`：调度主循环、按键事件入队、状态机流转。
  - `ScoreboardService.js` / `PreferenceService.js`：业务编排。
- **表现层 (`js/presentation/`)**：
  - `CanvasRenderer.js`：Canvas 分层渲染、4款皮肤策略（Neon、Rainbow、Mecha、Ghost）。
  - `ParticleSystem.js`：200颗定长对象池与屏幕震颤。
- **基础设施层 (`js/infrastructure/`)**：
  - `audio/WebAudioEngine.js` & `BgmSynthesizer.js`：128 BPM 8小节滑音合成。
  - `storage/LocalStorageAdapter.js`：Schema 2.0 持久化与自愈。
