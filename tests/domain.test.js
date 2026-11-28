/**
 * @file: /Users/zwl/Desktop/test2/tests/domain.test.js
 * @description: 领域层单元测试：坐标、方向、蛇身运动/修剪、碰撞检测、特殊食物衰退/权重、穿墙折跃与连击Combo (v1.3 增补)
 */
import { CellCoordinate } from '../js/domain/models/CellCoordinate.js';
import { Direction } from '../js/domain/models/Direction.js';
import { Snake } from '../js/domain/models/Snake.js';
import { Food, FoodType } from '../js/domain/models/Food.js';
import { CollisionDetector } from '../js/domain/services/CollisionDetector.js';
import { FoodSpawner } from '../js/domain/services/FoodSpawner.js';
import { GameSession, SessionState } from '../js/domain/models/GameSession.js';
import { InputBuffer } from '../js/application/GameCoordinator.js';

export async function runDomainTests(assert) {
  // 1. CellCoordinate 测试
  {
    const c1 = new CellCoordinate(5, 8);
    const c2 = new CellCoordinate(5, 8);
    const c3 = new CellCoordinate(5, 9);
    assert.strictEqual(c1.x, 5, 'CellCoordinate.x 应正确保存');
    assert.strictEqual(c1.y, 8, 'CellCoordinate.y 应正确保存');
    assert.ok(c1.equals(c2), '相同坐标 equals 应返回 true');
    assert.ok(!c1.equals(c3), '不同坐标 equals 应返回 false');

    const translated = c1.translate(2, -3);
    assert.strictEqual(translated.x, 7, 'translate x 偏移计算正确');
    assert.strictEqual(translated.y, 5, 'translate y 偏移计算正确');
  }

  // 2. Direction 测试
  {
    assert.ok(Direction.isOpposite(Direction.LEFT, Direction.RIGHT), 'LEFT 与 RIGHT 互为反向');
    assert.ok(Direction.isOpposite(Direction.UP, Direction.DOWN), 'UP 与 DOWN 互为反向');
    assert.ok(!Direction.isOpposite(Direction.UP, Direction.LEFT), 'UP 与 LEFT 不互为反向');
    assert.ok(!Direction.isOpposite(Direction.DOWN, Direction.RIGHT), 'DOWN 与 RIGHT 不互为反向');
  }

  // 3. Snake 实体与修剪 (shrink) 测试
  {
    const h = new CellCoordinate(9, 10);
    const b1 = new CellCoordinate(8, 10);
    const b2 = new CellCoordinate(7, 10);
    const snake = new Snake([h, b1, b2], Direction.RIGHT);

    assert.strictEqual(snake.length, 3, '初始长度为 3');
    assert.ok(snake.head.equals(h), 'head 为首位节点');
    assert.strictEqual(snake.body.length, 2, 'body 包含后续 2 节');

    // 正常前移一步预测
    const peeked = snake.peekNextHead();
    assert.strictEqual(peeked.x, 10, '向右下一步 x+1');
    assert.strictEqual(peeked.y, 10, '向右下一步 y 不变');

    // 反向转向被拒
    assert.ok(!snake.turn(Direction.LEFT), '当前向右时向左转向应被拒绝');
    assert.strictEqual(snake.direction, Direction.RIGHT, '方向保持不变');

    // 合法垂直转向
    assert.ok(snake.turn(Direction.UP), '向上转向应成功');
    assert.strictEqual(snake.direction, Direction.UP, '当前方向更新为 UP');

    // 移动并不成长
    snake.move(new CellCoordinate(9, 9), false);
    assert.strictEqual(snake.length, 3, '移动后身长依然为 3');
    assert.strictEqual(snake.head.x, 9, '向上移动后 head x 保持 9');
    assert.strictEqual(snake.head.y, 9, '向上移动后 head y 变为 9');

    // 移动并成长
    snake.move(new CellCoordinate(9, 8), true);
    assert.strictEqual(snake.length, 4, '进食移动后身长增至 4');

    // 占位检查
    assert.ok(snake.occupies(new CellCoordinate(9, 8)), 'occupies 整条蛇应返回 true');
    assert.ok(snake.occupiesBody(new CellCoordinate(9, 9)), 'occupiesBody 应正确识别前头身体位置');

    // 连续成长到 8 节
    for (let i = 0; i < 4; i++) {
      snake.move(new CellCoordinate(9, 7 - i), true);
    }
    assert.strictEqual(snake.length, 8, '成长至 8 节');

    // 触发修剪剪刀：修剪 3 节
    const didShrink = snake.shrink(3);
    assert.ok(didShrink, '成功修剪身长');
    assert.strictEqual(snake.length, 5, '身长修剪为 5 节');

    // 再次修剪：保底限制（最少 3 节）
    snake.shrink(4);
    assert.strictEqual(snake.length, 3, '保底限制生效，不得低于 3 节');
  }

  // 4. CollisionDetector 碰撞检测服务 (基础与穿墙折跃)
  {
    const detector = new CollisionDetector(20, 20);

    // 4.1 传统边界测试
    assert.ok(detector.isOutOfBounds(new CellCoordinate(-1, 5)), 'x < 0 越界');
    assert.ok(detector.isOutOfBounds(new CellCoordinate(20, 5)), 'x >= 20 越界');
    assert.ok(detector.isOutOfBounds(new CellCoordinate(5, -1)), 'y < 0 越界');
    assert.ok(detector.isOutOfBounds(new CellCoordinate(5, 20)), 'y >= 20 越界');
    assert.ok(!detector.isOutOfBounds(new CellCoordinate(0, 0)), '(0,0) 合法未越界');
    assert.ok(!detector.isOutOfBounds(new CellCoordinate(19, 19)), '(19,19) 合法未越界');

    // 4.2 v1.3: 穿墙模式坐标折跃 (wrapCoordinate) 测试
    const wrapL = detector.wrapCoordinate(new CellCoordinate(-1, 8));
    assert.strictEqual(wrapL.x, 19, 'x=-1 穿墙折跃回右边界 19');
    assert.strictEqual(wrapL.y, 8, 'y 坐标保持不变');

    const wrapR = detector.wrapCoordinate(new CellCoordinate(20, 12));
    assert.strictEqual(wrapR.x, 0, 'x=20 穿墙折跃回左边界 0');
    assert.strictEqual(wrapR.y, 12, 'y 坐标保持不变');

    const wrapU = detector.wrapCoordinate(new CellCoordinate(15, -1));
    assert.strictEqual(wrapU.y, 19, 'y=-1 穿墙折跃回下边界 19');
    assert.strictEqual(wrapU.x, 15, 'x 坐标保持不变');

    const wrapD = detector.wrapCoordinate(new CellCoordinate(6, 20));
    assert.strictEqual(wrapD.y, 0, 'y=20 穿墙折跃回上边界 0');
    assert.strictEqual(wrapD.x, 6, 'x 坐标保持不变');

    // 4.3 自咬检测
    const snake = new Snake([
      new CellCoordinate(5, 5),
      new CellCoordinate(4, 5),
      new CellCoordinate(4, 6),
      new CellCoordinate(5, 6)
    ], Direction.RIGHT);

    assert.ok(detector.isSelfBite(new CellCoordinate(4, 6), snake), '移动到身体节点判定为自咬');
    assert.ok(!detector.isSelfBite(new CellCoordinate(5, 4), snake), '移动到空白位置不是自咬');
  }

  // 5. FoodSpawner 与 Food 食物实体测试 (包含普通/特殊与衰减)
  {
    const detector = new CollisionDetector(20, 20);
    const spawner = new FoodSpawner(20, 20);
    const snake = new Snake([
      new CellCoordinate(0, 0),
      new CellCoordinate(1, 0),
      new CellCoordinate(2, 0)
    ], Direction.LEFT);

    const food = spawner.spawn(snake, FoodType.APPLE);
    assert.ok(food instanceof Food, '生成的应是 Food 实例');
    assert.ok(!snake.occupies(food.coordinate), '生成的食物坐标绝不能在蛇身上');
    assert.ok(food.coordinate.x >= 0 && food.coordinate.x < 20, '食物 x 在合法网格内');
    assert.ok(food.coordinate.y >= 0 && food.coordinate.y < 20, '食物 y 在合法网格内');

    // 特殊食物金苹果时钟衰退测试
    const goldenFood = spawner.spawn(snake, FoodType.GOLDEN);
    assert.strictEqual(goldenFood.type, FoodType.GOLDEN, '生成金苹果类型正确');
    assert.ok(goldenFood.isTemporary, '金苹果为限时食物');
    assert.strictEqual(goldenFood.ttl, 80, '初始 ttl 为 80');

    const decayed = goldenFood.decay();
    assert.strictEqual(decayed.ttl, 79, 'decay 一次 ttl 变为 79');

    // 模拟 ttl 耗尽 (Food 为不可变对象，构造 ttl=1 的 Food 测试 decay)
    const expiringFood = new Food(goldenFood.coordinate, FoodType.GOLDEN, 1);
    assert.strictEqual(expiringFood.decay(), null, 'ttl 耗尽返回 null');

    // 普通食物不会衰退
    const normalFood = spawner.spawn(snake, FoodType.APPLE);
    assert.ok(!normalFood.isTemporary, '普通苹果非限时');
    assert.strictEqual(normalFood.decay(), normalFood, '普通食物 decay 返回自身引用');
  }

  // 6. GameSession 会话状态跃迁、Buff调度与连击Combo系统
  {
    const collisionDetector = new CollisionDetector(20, 20);
    const foodSpawner = new FoodSpawner(20, 20);
    const session = new GameSession({
      difficulty: 'normal',
      portalMode: false,
      collisionDetector,
      foodSpawner
    });

    assert.strictEqual(session.state, SessionState.READY, '初始状态为 READY');
    assert.strictEqual(session.score, 0, '初始得分为 0');
    assert.ok(session.start(), 'READY 状态可启动');

    // 6.1 进食普通食物与连击 Combo 初始累加
    session.food = new Food(new CellCoordinate(10, 10), FoodType.APPLE);
    const eatResult1 = session.step(120);
    assert.strictEqual(eatResult1.type, 'EAT', '触发进食');
    assert.strictEqual(eatResult1.comboCount, 1, '第 1 次进食 Combo 为 1');
    assert.strictEqual(eatResult1.multiplier, 1.0, '倍率为 1.0');
    assert.strictEqual(eatResult1.gainedScore, 20, 'Normal 难度得 20 分');

    // 6.2 3.5秒窗口内第 2 次进食，Combo 升至 2，倍率 1.5x
    session.food = new Food(new CellCoordinate(11, 10), FoodType.GOLDEN);
    const eatResult2 = session.step(120);
    assert.strictEqual(eatResult2.type, 'EAT', '再次进食金苹果');
    assert.strictEqual(eatResult2.comboCount, 2, '窗口内连吃 Combo 为 2');
    assert.strictEqual(eatResult2.multiplier, 1.5, '第 2 次进食倍率为 1.5x');
    // 金苹果 base 20 * 1.5 * 3 = 90 分
    assert.strictEqual(eatResult2.gainedScore, 90, '金苹果叠加 Combo x1.5 得 90 分');

    // 6.3 第 3 次进食，Combo 为 3，倍率 2.0x
    session.food = new Food(new CellCoordinate(12, 10), FoodType.SPEED_UP);
    const eatResult3 = session.step(120);
    assert.strictEqual(eatResult3.comboCount, 3, 'Combo 为 3');
    assert.strictEqual(eatResult3.multiplier, 2.0, '第 3 次进食倍率为 2.0x');
    assert.strictEqual(eatResult3.gainedScore, 40, 'Normal 难度 20 * 2.0 = 40 分');
    assert.ok(session.activeBuff !== null, '吃到加速果激活 Buff');

    // 6.4 第 4 次进食，进入 FEVER 狂热模式，倍率 3.0x
    session.food = new Food(new CellCoordinate(13, 10), FoodType.APPLE);
    const eatResult4 = session.step(120);
    assert.strictEqual(eatResult4.comboCount, 4, '连击达到 4 次');
    assert.strictEqual(eatResult4.multiplier, 3.0, 'FEVER 狂热倍率锁定 3.0x');
    assert.strictEqual(eatResult4.gainedScore, 60, 'Normal 难度 20 * 3.0 = 60 分');

    // 6.5 连击超时衰退测试
    // 模拟等待 3600ms 未进食
    session.updateComboTime(3600);
    assert.strictEqual(session.comboCount, 0, '超时后连击清零');

    // 超时后再次进食重新从 Combo 1 开始
    session.food = new Food(new CellCoordinate(14, 10), FoodType.APPLE);
    const eatResult5 = session.step(120);
    assert.strictEqual(eatResult5.comboCount, 1, '超时后重置为 Combo 1');
    assert.strictEqual(eatResult5.multiplier, 1.0, '倍率重置回 1.0');
  }

  // 7. 穿墙模式 (Portal Mode) 状态机与自咬测试
  {
    const collisionDetector = new CollisionDetector(20, 20);
    const foodSpawner = new FoodSpawner(20, 20);
    const portalSession = new GameSession({
      difficulty: 'normal',
      portalMode: true,
      collisionDetector,
      foodSpawner
    });
    portalSession.start();

    // 放置在右边界 (19, 10)，朝向向右
    portalSession.snake = new Snake([
      new CellCoordinate(19, 10),
      new CellCoordinate(18, 10),
      new CellCoordinate(17, 10)
    ], Direction.RIGHT);
    // 确保食物不在此处
    portalSession.food = new Food(new CellCoordinate(5, 5), FoodType.APPLE);

    // 执行一步，预测下一步为 (20, 10)，在穿墙模式下回绕到 (0, 10)
    const stepPortal = portalSession.step(120);
    assert.strictEqual(stepPortal.type, 'MOVE', '穿墙步进正常存活');
    assert.ok(stepPortal.didWrap, '正确标记发生了回绕');
    assert.strictEqual(portalSession.snake.head.x, 0, '蛇头从 19 穿梭到对侧 0');
    assert.strictEqual(portalSession.snake.head.y, 10, 'y 坐标保持 10');
    assert.strictEqual(portalSession.teleportCount, 1, '瞬移计数累计为 1');

    // 穿墙模式下的自咬暴毙验证
    portalSession.snake = new Snake([
      new CellCoordinate(0, 10),
      new CellCoordinate(19, 10),
      new CellCoordinate(19, 11),
      new CellCoordinate(0, 11)
    ], Direction.DOWN); // 下一步为 (0, 11)，即自身身体节点
    const biteStep = portalSession.step(120);
    assert.strictEqual(biteStep.type, 'COLLISION', '穿墙模式下撞自身依然判定碰撞');
    assert.strictEqual(biteStep.reason, 'SELF', '碰撞原因为 SELF');
    assert.strictEqual(portalSession.state, SessionState.GAME_OVER, '状态转为 GAME_OVER');
  }

  // 8. InputBuffer 容量与防抖测试
  {
    const buffer = new InputBuffer(2);
    assert.ok(buffer.push(Direction.UP), 'UP 转向入队成功');
    assert.ok(buffer.push(Direction.LEFT), 'LEFT 转向入队成功');
    assert.ok(!buffer.push(Direction.DOWN), '队列满（容量2）应拒绝后续输入');
    assert.strictEqual(buffer.pop(), Direction.UP, '首个消费应为 UP');
    assert.strictEqual(buffer.pop(), Direction.LEFT, '第二个消费应为 LEFT');
    assert.strictEqual(buffer.pop(), null, '空队列 pop 返回 null');
  }
}
