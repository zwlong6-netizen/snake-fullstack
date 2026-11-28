/**
 * @file: /Users/zwl/Desktop/test2/tests/run-tests.js
 * @description: 轻量级脱机自动化单元测试执行器 (v1.1: 包含领域层、存储迁移与音效粒子测试套件)
 */
import assert from 'assert';
import { runDomainTests } from './domain.test.js';
import { runStorageTests } from './storage.test.js';
import { runFxAudioTests } from './fx_audio.test.js';
import { runRoguelikeTests } from './roguelike.test.js';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function wrapAssert(baseAssert) {
  return {
    ...baseAssert,
    ok(value, message) {
      totalTests++;
      try {
        baseAssert.ok(value, message);
        passedTests++;
        console.log(`  ✓ [PASS] ${message || 'Assertion OK'}`);
      } catch (err) {
        failedTests++;
        console.error(`  ✗ [FAIL] ${message || 'Assertion Failed'}: ${err.message}`);
        throw err;
      }
    },
    strictEqual(actual, expected, message) {
      totalTests++;
      try {
        baseAssert.strictEqual(actual, expected, message);
        passedTests++;
        console.log(`  ✓ [PASS] ${message || `${actual} === ${expected}`}`);
      } catch (err) {
        failedTests++;
        console.error(`  ✗ [FAIL] ${message || 'Strict Equal Failed'}: expected ${expected}, got ${actual}`);
        throw err;
      }
    },
    deepStrictEqual(actual, expected, message) {
      totalTests++;
      try {
        baseAssert.deepStrictEqual(actual, expected, message);
        passedTests++;
        console.log(`  ✓ [PASS] ${message || 'Deep Strict Equal OK'}`);
      } catch (err) {
        failedTests++;
        console.error(`  ✗ [FAIL] ${message || 'Deep Strict Equal Failed'}: ${err.message}`);
        throw err;
      }
    }
  };
}

async function main() {
  console.log('====================================================');
  console.log('   贪吃蛇网站 v2.0 全模块自动化测试套件 (Test Suite)  ');
  console.log('====================================================\n');

  const wrapped = wrapAssert(assert);

  console.log('▶ [Suite 1] 领域层业务逻辑与状态机测试 (domain.test.js)...');
  try {
    await runDomainTests(wrapped);
    console.log('✔ [Suite 1] 领域层测试全部通过！\n');
  } catch (e) {
    console.error('✖ [Suite 1] 领域层测试发生错误:', e);
    process.exit(1);
  }

  console.log('▶ [Suite 2] 存储适配器与 Schema 1.1 升级迁移测试 (storage.test.js)...');
  try {
    await runStorageTests(wrapped);
    console.log('✔ [Suite 2] 存储与迁移测试全部通过！\n');
  } catch (e) {
    console.error('✖ [Suite 2] 存储测试发生错误:', e);
    process.exit(1);
  }

  console.log('▶ [Suite 3] 视听合成与粒子对象池测试 (fx_audio.test.js)...');
  try {
    await runFxAudioTests(wrapped);
    console.log('✔ [Suite 3] 视听与粒子测试全部通过！\n');
  console.log('▶ [Suite 4] Roguelike 经验抽卡、护盾免死与技能体系测试 (roguelike.test.js)...');
  try {
    await runRoguelikeTests(wrapped);
    console.log('✔ [Suite 4] Roguelike 测试全部通过！\n');
  } catch (e) {
    console.error('✖ [Suite 4] Roguelike 测试发生错误:', e);
    process.exit(1);
  }

  } catch (e) {
    console.error('✖ [Suite 3] 视听与粒子测试发生错误:', e);
    process.exit(1);
  }

  console.log('====================================================');
  console.log(`  测试结果汇总: 全部 ${totalTests} 项断言`);
  console.log(`  成功: ${passedTests} | 失败: ${failedTests}`);
  console.log('  结论: 100% PASS');
  console.log('====================================================\n');
}

main();
