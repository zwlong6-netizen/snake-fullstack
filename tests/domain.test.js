/**
 * @file: /Users/zwl/Desktop/test2/tests/domain.test.js
 * @description: 领域层单元测试：坐标运算、方向反向、蛇身运动与成长、碰撞检测、食物生成、游戏会话状态机与输入缓冲防抖
 */
import { CellCoordinate } from '../js/domain/models/CellCoordinate.js';
import { Direction } from '../js/domain/models/Direction.js';
import { Snake } from '../js/domain/models/Snake.js';
import { Food } from '../js/domain/models/Food.js';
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

  // 3. Snake 实体测试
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
  }

  // 4. CollisionDetector 测试
  {
    const detector = new CollisionDetector(20, 20);

    // 越界检查
    assert.ok(detector.isOutOfBounds(new CellCoordinate(-1, 5)), 'x < 0 越界');
    assert.ok(detector.isOutOfBounds(new CellCoordinate(20, 5)), 'x >= 20 越界');
    assert.ok(detector.isOutOfBounds(new CellCoordinate(5, -1)), 'y < 0 越界');
    assert.ok(detector.isOutOfBounds(new CellCoordinate(5, 20)), 'y >= 20 越界');
    assert.ok(!detector.isOutOfBounds(new CellCoordinate(0, 0)), '(0,0) 合法未越界');
    assert.ok(!detector.isOutOfBounds(new CellCoordinate(19, 19)), '(19,19) 合法未越界');

    // 自咬检查
    const snake = new Snake([
      new CellCoordinate(5, 5),
      new CellCoordinate(5, 6),
      new CellCoordinate(6, 6),
      new CellCoordinate(6, 5)
    ], Direction.RIGHT);

    assert.ok(detector.isSelfBite(new CellCoordinate(5, 6), snake), '移动到身体节点判定为自咬');
    assert.ok(!detector.isSelfBite(new CellCoordinate(7, 5), snake), '移动到空白位置不是自咬');
  }

  // 5. FoodSpawner 与 Food 测试
  {
    const spawner = new FoodSpawner(20, 20);
    const snake = new Snake([new CellCoordinate(0, 0), new CellCoordinate(1, 0)], Direction.RIGHT);
    const food = spawner.spawn(snake);

    assert.ok(food instanceof Food, '生成的应是 Food 实例');
    assert.ok(!snake.occupies(food.coordinate), '生成的食物坐标绝不能在蛇身上');
    assert.ok(food.x >= 0 && food.x < 20, '食物 x 在合法网格内');
    assert.ok(food.y >= 0 && food.y < 20, '食物 y 在合法网格内');
  }

  // 6. GameSession 聚合根测试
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

    // 启动
    assert.ok(session.start(), 'READY 状态可启动');
    assert.strictEqual(session.state, SessionState.PLAYING, '状态转为 PLAYING');

    // 步进测试
    const stepResult = session.step();
    assert.strictEqual(stepResult.type, 'MOVED', '初始步进结果为 MOVED');
    assert.strictEqual(session.snake.head.x, 10, '向右步进一步 head.x 到达 10');

    // 人工放置食物测试进食
    session.food = new Food(new CellCoordinate(11, 10));
    const eatResult = session.step();
    assert.strictEqual(eatResult.type, 'FOOD_EATEN', '步进到食物位置应触发 FOOD_EATEN');
    assert.strictEqual(session.score, 20, 'Normal 难度进食加 20 分');
    assert.strictEqual(session.snake.length, 4, '进食后蛇长增至 4');

    // 撞墙致死
    // 将蛇头推至网格右边缘 19
    while (session.snake.head.x < 19) {
      session.step();
    }
    assert.strictEqual(session.snake.head.x, 19, '蛇头到达边缘 19');
    const wallResult = session.step(); // 撞墙一步到达 20
    assert.strictEqual(wallResult.type, 'COLLISION', '越界应判定 COLLISION');
    assert.strictEqual(wallResult.reason, 'WALL', '撞墙原因应为 WALL');
    assert.strictEqual(session.state, SessionState.GAME_OVER, '状态转为 GAME_OVER');
  }

  // 7. InputBuffer 两级转向防抖队列测试
  {
    const buffer = new InputBuffer(2);
    // 初始朝右
    const currentDir = Direction.RIGHT;

    // 尝试直接反向（LEFT） -> 应被拒
    const pushOpposite = buffer.push(Direction.LEFT, currentDir);
    assert.strictEqual(pushOpposite, false, '直接反向输入应被拒绝');

    // 尝试相同方向（RIGHT） -> 应被拒
    const pushSame = buffer.push(Direction.RIGHT, currentDir);
    assert.strictEqual(pushSame, false, '相同方向输入应被拒绝');

    // 输入有效转向 1: UP
    assert.strictEqual(buffer.push(Direction.UP, currentDir), true, 'UP 转向入队成功');

    // 在单 Tick 内快速输入有效转向 2: LEFT（相对 UP 合法）
    assert.strictEqual(buffer.push(Direction.LEFT, currentDir), true, 'LEFT 转向入队成功');

    // 尝试输入第 3 个（超额容量 2） -> 应被拒绝
    assert.strictEqual(buffer.push(Direction.DOWN, currentDir), false, '队列满（容量2）应拒绝后续输入');

    // 模拟下一个 Tick 消费首个指令
    const dir1 = buffer.pop();
    assert.strictEqual(dir1, Direction.UP, '首个消费应为 UP');

    // 模拟再下一个 Tick 消费第二个指令
    const dir2 = buffer.pop();
    assert.strictEqual(dir2, Direction.LEFT, '第二个消费应为 LEFT');

    // 队列清空
    assert.strictEqual(buffer.pop(), null, '空队列 pop 返回 null');
  }
}
