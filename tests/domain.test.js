/**
 * @file: /Users/zwl/Desktop/test2/tests/domain.test.js
 * @description: 领域层单元测试：坐标、方向、蛇身运动/修剪、碰撞检测、特殊食物衰退/权重与会话 Buff 调度 (v1.2 增补)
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

    // 预判下一步
    const nextH = snake.peekNextHead();
    assert.strictEqual(nextH.x, 10, '向右下一步 x+1');
    assert.strictEqual(nextH.y, 10, '向右下一步 y 不变');

    // 反向自保
    const turnLeftResult = snake.changeDirection(Direction.LEFT);
    assert.strictEqual(turnLeftResult, false, '当前向右时向左转向应被拒绝');
    assert.strictEqual(snake.currentDirection, Direction.RIGHT, '方向保持不变');

    // 有效转向
    const turnUpResult = snake.changeDirection(Direction.UP);
    assert.strictEqual(turnUpResult, true, '向上转向应成功');
    assert.strictEqual(snake.currentDirection, Direction.UP, '当前方向更新为 UP');

    // 普通移动
    const peekUp = snake.peekNextHead();
    snake.move(peekUp);
    assert.strictEqual(snake.length, 3, '移动后身长依然为 3');
    assert.strictEqual(snake.head.x, 9, '向上移动后 head x 保持 9');
    assert.strictEqual(snake.head.y, 9, '向上移动后 head y 变为 9');

    // 进食成长移动
    const peekGrow = snake.peekNextHead();
    snake.growAndMove(peekGrow);
    assert.strictEqual(snake.length, 4, '进食移动后身长增至 4');

    // 占位检查
    assert.ok(snake.occupies(new CellCoordinate(9, 9)), 'occupies 整条蛇应返回 true');
    assert.ok(snake.occupiesBody(new CellCoordinate(9, 10)), 'occupiesBody 应正确识别前头身体位置');

    // v1.2 增补：Snake.shrink 修剪测试
    // 先连续成长到 8 节
    for (let i = 0; i < 4; i++) {
      snake.growAndMove(new CellCoordinate(9, 8 - i));
    }
    assert.strictEqual(snake.length, 8, '成长至 8 节');
    // 裁剪 3 节 -> 应变为 5 节
    const shrinkRes = snake.shrink(3, 3);
    assert.strictEqual(shrinkRes, true, '成功修剪身长');
    assert.strictEqual(snake.length, 5, '身长修剪为 5 节');

    // 再次裁剪 4 节 -> 保底 3 节限制生效
    snake.shrink(4, 3);
    assert.strictEqual(snake.length, 3, '保底限制生效，不得低于 3 节');
  }

  // 4. CollisionDetector 测试
  {
    const detector = new CollisionDetector(20, 20);

    assert.ok(detector.isOutOfBounds(new CellCoordinate(-1, 5)), 'x < 0 越界');
    assert.ok(detector.isOutOfBounds(new CellCoordinate(20, 5)), 'x >= 20 越界');
    assert.ok(detector.isOutOfBounds(new CellCoordinate(5, -1)), 'y < 0 越界');
    assert.ok(detector.isOutOfBounds(new CellCoordinate(5, 20)), 'y >= 20 越界');
    assert.ok(!detector.isOutOfBounds(new CellCoordinate(0, 0)), '(0,0) 合法未越界');
    assert.ok(!detector.isOutOfBounds(new CellCoordinate(19, 19)), '(19,19) 合法未越界');

    const snake = new Snake([
      new CellCoordinate(5, 5),
      new CellCoordinate(5, 6),
      new CellCoordinate(6, 6),
      new CellCoordinate(6, 5)
    ], Direction.RIGHT);

    assert.ok(detector.isSelfBite(new CellCoordinate(5, 6), snake), '移动到身体节点判定为自咬');
    assert.ok(!detector.isSelfBite(new CellCoordinate(7, 5), snake), '移动到空白位置不是自咬');
  }

  // 5. FoodSpawner 与 Food 特殊道具扩展测试 (v1.2)
  {
    const spawner = new FoodSpawner(20, 20);
    const snake = new Snake([new CellCoordinate(0, 0), new CellCoordinate(1, 0)], Direction.RIGHT);
    const food = spawner.spawn(snake);

    assert.ok(food instanceof Food, '生成的应是 Food 实例');
    assert.ok(!snake.occupies(food.coordinate), '生成的食物坐标绝不能在蛇身上');
    assert.ok(food.x >= 0 && food.x < 20, '食物 x 在合法网格内');
    assert.ok(food.y >= 0 && food.y < 20, '食物 y 在合法网格内');

    // 验证指定生成类型与倒计时衰退
    const goldenFood = spawner.spawn(snake, FoodType.GOLDEN);
    assert.strictEqual(goldenFood.type, FoodType.GOLDEN, '生成金苹果类型正确');
    assert.strictEqual(goldenFood.isTemporary, true, '金苹果为限时食物');
    assert.strictEqual(goldenFood.ttl, 80, '初始 ttl 为 80');

    // 衰退测试
    const decayed1 = goldenFood.decay();
    assert.strictEqual(decayed1.ttl, 79, 'decay 一次 ttl 变为 79');

    // 耗尽寿命测试
    let currentFood = goldenFood;
    while (currentFood) {
      currentFood = currentFood.decay();
    }
    assert.strictEqual(currentFood, null, 'ttl 耗尽返回 null');

    // 普通食物不可变衰退保持自身
    const normalFood = new Food(new CellCoordinate(2, 2), FoodType.APPLE, 0);
    assert.strictEqual(normalFood.isTemporary, false, '普通苹果非限时');
    assert.strictEqual(normalFood.decay(), normalFood, '普通食物 decay 返回自身引用');
  }

  // 6. GameSession 聚合根与特殊道具生效结算测试 (v1.2)
  {
    const collisionDetector = new CollisionDetector(20, 20);
    const foodSpawner = new FoodSpawner(20, 20);
    const session = new GameSession({
      difficulty: 'normal',
      collisionDetector,
      foodSpawner
    });

    assert.strictEqual(session.state, SessionState.READY, '初始状态为 READY');
    assert.strictEqual(session.score, 0, '初始得分为 0');
    assert.ok(session.start(), 'READY 状态可启动');

    // 6.1 吃金苹果 3 倍得分
    session.food = new Food(new CellCoordinate(10, 10), FoodType.GOLDEN, 50);
    const eatGoldenRes = session.step();
    assert.strictEqual(eatGoldenRes.type, 'FOOD_EATEN', '触发进食');
    assert.strictEqual(eatGoldenRes.foodType, FoodType.GOLDEN, '吃到金苹果');
    assert.strictEqual(session.score, 60, 'Normal 难度金苹果得 60 分 (20 * 3)');

    // 6.2 吃加速果赋予 Buff
    session.food = new Food(new CellCoordinate(11, 10), FoodType.SPEED_UP, 0);
    const eatSpeedRes = session.step();
    assert.strictEqual(eatSpeedRes.foodType, FoodType.SPEED_UP, '吃到加速果');
    assert.ok(session.activeBuff && session.activeBuff.type === FoodType.SPEED_UP, '成功激活加速 Buff');
    assert.strictEqual(session.activeBuff.remainingTicks, 40, 'Buff 持续 40 ticks');

    // 6.3 步进中 Buff 倒计时递减
    session.food = new Food(new CellCoordinate(0, 0), FoodType.APPLE, 0); // 远离蛇头
    session.step();
    assert.strictEqual(session.activeBuff.remainingTicks, 39, '步进后 Buff 递减为 39 ticks');

    // 6.4 吃修剪剪刀果缩短身长
    // 当前蛇长已增长为 5 节，人工喂食修剪果
    session.food = new Food(new CellCoordinate(13, 10), FoodType.SHRINK, 0);
    session.step(); // 蛇头走向 13,10
    assert.strictEqual(session.snake.length, 3, '修剪剪刀生效，身长缩减为 3 节保底');

    // 6.5 撞墙致死
    while (session.snake.head.x < 19) {
      session.step();
    }
    const wallResult = session.step();
    assert.strictEqual(wallResult.type, 'COLLISION', '越界应判定 COLLISION');
    assert.strictEqual(session.state, SessionState.GAME_OVER, '状态转为 GAME_OVER');
  }

  // 7. InputBuffer 两级转向防抖队列测试
  {
    const buffer = new InputBuffer(2);
    const currentDir = Direction.RIGHT;

    assert.strictEqual(buffer.push(Direction.LEFT, currentDir), false, '直接反向输入应被拒绝');
    assert.strictEqual(buffer.push(Direction.RIGHT, currentDir), false, '相同方向输入应被拒绝');
    assert.strictEqual(buffer.push(Direction.UP, currentDir), true, 'UP 转向入队成功');
    assert.strictEqual(buffer.push(Direction.LEFT, currentDir), true, 'LEFT 转向入队成功');
    assert.strictEqual(buffer.push(Direction.DOWN, currentDir), false, '队列满（容量2）应拒绝后续输入');

    assert.strictEqual(buffer.pop(), Direction.UP, '首个消费应为 UP');
    assert.strictEqual(buffer.pop(), Direction.LEFT, '第二个消费应为 LEFT');
    assert.strictEqual(buffer.pop(), null, '空队列 pop 返回 null');
  }
}
