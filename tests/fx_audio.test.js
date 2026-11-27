/**
 * @file: /Users/zwl/Desktop/test2/tests/fx_audio.test.js
 * @description: v1.1 增量单元测试：粒子对象池复用与零堆分配、Lookahead 调度数据结构、ScreenShaker 微震逻辑
 */
import { Particle } from '../js/presentation/Particle.js';
import { ParticleSystem } from '../js/presentation/ParticleSystem.js';
import { BgmSynthesizer } from '../js/infrastructure/audio/BgmSynthesizer.js';
import { ScreenShaker } from '../js/presentation/ScreenShaker.js';

export async function runFxAudioTests(assert) {
  // 1. Particle 实体状态与重置
  {
    const p = new Particle();
    assert.strictEqual(p.active, false, '粒子初始状态为休眠 (active=false)');
    p.reset(100, 200, 2.5, -3.0, 4, '#00f3ff', 30);
    assert.strictEqual(p.active, true, 'reset 后激活 (active=true)');
    assert.strictEqual(p.x, 100, 'X 坐标重置正确');
    assert.strictEqual(p.y, 200, 'Y 坐标重置正确');
    assert.strictEqual(p.life, 30, '寿命设定为 30');

    // 步进衰减
    p.update();
    assert.strictEqual(p.life, 29, '每帧步进寿命减 1');
    assert.ok(p.active, '寿命大于 0 时持续激活');

    // 耗尽寿命
    for (let i = 0; i < 35; i++) {
      p.update();
    }
    assert.strictEqual(p.active, false, '寿命耗尽自动归还休眠状态');
  }

  // 2. ParticleSystem 定长 200 粒子对象池复用 (零 GC 压力)
  {
    const ps = new ParticleSystem(200);
    assert.strictEqual(ps.pool.length, 200, '对象池定长预分配 200 颗');

    // 初始空闲数
    const idleInitial = ps.pool.filter(p => !p.active).length;
    assert.strictEqual(idleInitial, 200, '初始全量粒子处于休眠状态');

    // 进食爆破触发 (发射 18~24 颗)
    ps.spawnEatBurst(300, 300, '#ff0055');
    const activeAfterBurst = ps.pool.filter(p => p.active).length;
    assert.ok(activeAfterBurst >= 18 && activeAfterBurst <= 24, '进食爆发成功借出 18~24 颗粒子');

    // 死亡解体触发 (蛇长 4 节，每节 8 颗，共 32 颗)
    const segments = [{ x: 10, y: 10 }, { x: 20, y: 10 }, { x: 30, y: 10 }, { x: 40, y: 10 }];
    ps.spawnDeathShatter(segments, '#00f3ff', '#b026ff');
    const activeAfterDeath = ps.pool.filter(p => p.active).length;
    assert.strictEqual(activeAfterDeath, activeAfterBurst + 32, '死亡解体粒子原地成功借出');

    // 测试对象池上限保护 (发射大量粒子不扩容)
    for (let i = 0; i < 30; i++) {
      ps.spawnEatBurst(100, 100);
    }
    assert.strictEqual(ps.pool.length, 200, '超额发射绝不扩容，上限严格锁死在 200 颗');

    // 清空与原地归还
    ps.clear();
    const activeAfterClear = ps.pool.filter(p => p.active).length;
    assert.strictEqual(activeAfterClear, 0, 'clear 后全部归还休眠状态');
  }

  // 3. ScreenShaker 微震参数与受控归位
  {
    let transformStyle = '';
    const mockElem = {
      style: {
        get transform() { return transformStyle; },
        set transform(v) { transformStyle = v; }
      }
    };

    const shaker = new ScreenShaker(mockElem);
    assert.strictEqual(shaker.isShaking, false, '初始未震动');

    shaker.stop();
    assert.strictEqual(transformStyle, 'translate(0, 0)', 'stop 时平滑复位归零');
  }

  // 4. BgmSynthesizer 音符序列与乐段结构契约
  {
    const bgm = new BgmSynthesizer(null); // Node 环境无 AudioContext
    assert.strictEqual(bgm.bpm, 128, '速度锁定 128 BPM');
    assert.strictEqual(bgm.melodyPattern.length, 64, '旋律为 8 小节 64 拍');
    assert.strictEqual(bgm.bassPattern.length, 64, 'Bassline 为 8 小节 64 拍');
    assert.ok(bgm.noteDuration > 0.11 && bgm.noteDuration < 0.12, '16 分音符时长约为 0.117 秒');

    bgm.setMuted(true);
    assert.strictEqual(bgm.isMuted, true, '支持独立静音配置');
  }
}
