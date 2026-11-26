/**
 * @file: /Users/zwl/Desktop/test2/tests/run-tests.js
 * @description: 轻量级脱机自动化单元测试执行器（支持 Node.js 直接执行：node tests/run-tests.js）
 */
import assert from 'assert';
import { runDomainTests } from './domain.test.js';
import { runStorageTests } from './storage.test.js';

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
  console.log('   贪吃蛇网站全模块自动化测试套件 (Test Suite)       ');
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

  console.log('▶ [Suite 2] 存储适配器与应用服务测试 (storage.test.js)...');
  try {
    await runStorageTests(wrapped);
    console.log('✔ [Suite 2] 存储与应用服务测试全部通过！\n');
  } catch (e) {
    console.error('✖ [Suite 2] 存储测试发生错误:', e);
    process.exit(1);
  }

  console.log('====================================================');
  console.log(`  测试结果汇总: 全部 ${totalTests} 项断言`);
  console.log(`  成功: ${passedTests} | 失败: ${failedTests}`);
  console.log('  结论: 100% PASS');
  console.log('====================================================\n');
}

main();
