/**
 * @file: /Users/zwl/Desktop/test2/tests/roguelike.test.js
 * @description: Roguelike 肉鸽经验系统、技能池与作战机制单元测试 (v2.0)
 */
import { RoguelikeExpState } from '../js/domain/models/RoguelikeExpState.js';
import { SkillRegistry } from '../js/domain/services/SkillRegistry.js';
import { GameSession, SessionState } from '../js/domain/models/GameSession.js';
import { CollisionDetector } from '../js/domain/services/CollisionDetector.js';
import { FoodSpawner } from '../js/domain/services/FoodSpawner.js';
import { Snake } from '../js/domain/models/Snake.js';
import { Food, FoodType } from '../js/domain/models/Food.js';
import { CellCoordinate } from '../js/domain/models/CellCoordinate.js';
import { Direction } from '../js/domain/models/Direction.js';
import { ROGUELIKE_SKILLS, LEVEL_EXP_TABLE } from '../js/common/Constants.js';

export async function runRoguelikeTests(assert) {
  // 1. RoguelikeExpState 经验值与等级阈值测试
  {
    const exp = new RoguelikeExpState(1, 0);
    assert.strictEqual(exp.level, 1, '初始等级为 Lv.1');
    assert.strictEqual(exp.currentExp, 0, '初始经验为 0');
    assert.strictEqual(exp.targetExp, 30, '升至 Lv.2 需要 30 EXP');
    assert.strictEqual(exp.progressRatio, 0, '初始进度比为 0.0');

    // 吞食普通食物 (+10 EXP)
    const res1 = exp.addExp(10);
    assert.strictEqual(res1.leveledUp, false, '10 EXP 未升级');
    assert.strictEqual(exp.currentExp, 10, '当前经验累计为 10');
    assert.ok(Math.abs(exp.progressRatio - (10 / 30)) < 0.001, '进度比准确反映三分之一');

    // 再加 20 EXP 达到 30 EXP，触发升级！
    const res2 = exp.addExp(20);
    assert.strictEqual(res2.leveledUp, true, '达成 30 EXP 成功触发升级');
    assert.strictEqual(res2.newLevel, 2, '等级跃升为 Lv.2');
    assert.strictEqual(exp.targetExp, 70, 'Lv.2 升级下一阶目标为 70 EXP');

    // 连续大额经验注入，跨级测试
    const res3 = exp.addExp(100); // 30 + 100 = 130 EXP (超过 Lv.3 的 70，达到 Lv.4 的 120)
    assert.strictEqual(res3.leveledUp, true, '大额经验连升两级');
    assert.strictEqual(res3.newLevel, 4, '直接跨级提升至 Lv.4');

    // 满级封顶测试 (Lv.10)
    const maxExp = new RoguelikeExpState(10, 1000);
    assert.strictEqual(maxExp.level, 10, '满级为 Lv.10');
    const resMax = maxExp.addExp(50);
    assert.strictEqual(resMax.leveledUp, false, '满级后不再升级');
    assert.strictEqual(maxExp.progressRatio, 1.0, '满级进度锁定 1.0');
  }

  // 2. SkillRegistry 技能注册表与抽卡测试
  {
    const registry = new SkillRegistry();
    const all = registry.getAllSkills();
    assert.strictEqual(all.length, 5, '注册 5 款战术技能');

    // 抽卡验证：3 张互不相同
    const cards = registry.drawThreeCards([]);
    assert.strictEqual(cards.length, 3, '每次抽卡准确返回 3 张技能');
    const idSet = new Set(cards.map(c => c.id));
    assert.strictEqual(idSet.size, 3, '抽取的 3 张卡牌各不相同');

    // 验证技能字段完整性
    for (const card of cards) {
      assert.ok(typeof card.id === 'string' && card.id.length > 0, '卡牌具备合法 id');
      assert.ok(typeof card.name === 'string' && card.name.length > 0, '卡牌具备名称');
      assert.ok(typeof card.icon === 'string' && card.icon.length > 0, '卡牌具备图标');
      assert.ok(typeof card.desc === 'string' && card.desc.length > 0, '卡牌具备描述');
    }

    // 过滤已选技能池验证
    const cards2 = registry.drawThreeCards(['magnet_aura', 'energy_shield']);
    assert.strictEqual(cards2.length, 3, '即便已有 2 项技能，依然能够提供 3 张卡牌');
  }

  // 3. GameSession 护盾能量与免死机制测试
  {
    const collisionDetector = new CollisionDetector(20, 20);
    const foodSpawner = new FoodSpawner(20, 20);
    const session = new GameSession({
      difficulty: 'normal',
      portalMode: false,
      collisionDetector,
      foodSpawner
    });
    session.start();

    // 装备能量护盾
    session.acquireSkill('energy_shield');
    assert.strictEqual(session.hasShield, true, '能量护盾成功装配');

    // 构造致命撞墙场景：头部在 (19, 10)，朝向向右，下一步撞墙 (20, 10)
    session.snake = new Snake([
      new CellCoordinate(19, 10),
      new CellCoordinate(18, 10),
      new CellCoordinate(17, 10)
    ], Direction.RIGHT);
    session.food = new Food(new CellCoordinate(5, 5), FoodType.APPLE);

    // 执行单步：护盾应抵挡致死，游戏不应 GAME_OVER！
    const stepRes = session.step(120);
    assert.notStrictEqual(session.state, SessionState.GAME_OVER, '护盾生效，免于致死暴毙！');
    assert.strictEqual(session.hasShield, false, '护盾已消耗破碎');
    assert.ok(session.invincibleTicks > 0, '碎盾后获得紧急无敌保护时间');
    assert.strictEqual(session.shieldSavedCount, 1, '免死救命计数累计为 1');

    // 在无敌期间模拟自咬
    session.snake = new Snake([
      new CellCoordinate(5, 5),
      new CellCoordinate(4, 5),
      new CellCoordinate(4, 6),
      new CellCoordinate(5, 6)
    ], Direction.RIGHT);
    const biteStep = session.step(120);
    assert.notStrictEqual(session.state, SessionState.GAME_OVER, '无敌期间自咬不死亡');
  }

  // 4. GameSession 相位折跃 (Phase Shift) 虚化穿身测试
  {
    const collisionDetector = new CollisionDetector(20, 20);
    const foodSpawner = new FoodSpawner(20, 20);
    const session = new GameSession({
      difficulty: 'normal',
      portalMode: false,
      collisionDetector,
      foodSpawner
    });
    session.start();

    session.acquireSkill('phase_shift');
    assert.ok(session.acquiredSkills.has('phase_shift'), '已习得相位折跃');

    // 激活相位
    const activated = session.activatePhaseShift();
    assert.strictEqual(activated, true, '成功激活相位折跃');
    assert.ok(session.phaseActiveTicks > 0, '相位虚化倒计时激活');
    assert.ok(session.phaseCooldownTicks > 0, '进入冷却 CD');

    // 冷却中再次激活应被拒绝
    assert.strictEqual(session.activatePhaseShift(), false, 'CD 期间无法重复激活');

    // 模拟蛇自咬，但处于相位虚化状态
    session.snake = new Snake([
      new CellCoordinate(5, 5),
      new CellCoordinate(4, 5),
      new CellCoordinate(4, 6),
      new CellCoordinate(5, 6)
    ], Direction.RIGHT);
    session.food = new Food(new CellCoordinate(10, 10), FoodType.APPLE);

    const stepRes = session.step(120);
    assert.notStrictEqual(session.state, SessionState.GAME_OVER, '相位虚化期间穿身免死');
    assert.ok(stepRes.isPhasing, '步进结果标记处于虚化状态');
  }

  // 5. GameSession 磁力领域 (Magnet) 与超频充能 (Overclock) 测试
  {
    const collisionDetector = new CollisionDetector(20, 20);
    const foodSpawner = new FoodSpawner(20, 20);
    const session = new GameSession({
      difficulty: 'normal',
      portalMode: false,
      collisionDetector,
      foodSpawner
    });
    session.start();

    // 装备磁力与超频
    session.acquireSkill('magnet_aura');
    session.acquireSkill('overclock');
    assert.strictEqual(session.hasMagnet, true, '磁力已激活');
    assert.ok(session.acquiredSkills.has('overclock'), '超频已激活');

    // 放置食物在 2 格切比雪夫距离范围内 (如蛇头预测下一步是 (10, 10)，食物在 (11, 11))
    session.food = new Food(new CellCoordinate(11, 11), FoodType.APPLE);
    const stepRes = session.step(120);

    assert.strictEqual(stepRes.type, 'EAT', '磁力领域成功吸附 2 格内食物并吞食！');
    assert.strictEqual(stepRes.magnetPulled, true, '标记为磁力吸附拉扯成功');

    // 验证超频得分加成 (+50%)
    // normal 基础 20 * 1.5 = 30 分
    assert.strictEqual(stepRes.gainedScore, 30, '超频状态获得额外 50% 得分');
    assert.ok(session.overclockTicks > 0, '激活超频 5 步倒计时');
  }
}
