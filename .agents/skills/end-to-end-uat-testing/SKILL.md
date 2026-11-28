---
name: end-to-end-uat-testing
description: "End-to-end UAT integration testing workflow and verification guide for S6/G4."
title: 端到端 UAT 全链路测试技能 · 柜员端集成验证
skill-id: qa-tester.end-to-end-uat-testing
owner: qa-tester
scope: project-local
status: Active
version: v1.0.0
date: 2026-05-11
applies-to: [S6, G4]
related:
  - skills/qa-tester/smoke-test-sop.md（冒烟测试前置）
  - docs/design/api-contract.md（接口契约）
trigger: UAT / 端到端 / e2e / 全链路 / 前端验证 / 集成测试 / 用户验收
---

# 端到端 UAT 全链路测试技能 · 柜员端集成验证 v1.0.0

> **目标**：从本地前端页面出发，直达后端 Spring Boot 单体应用，完成柜员端全链路功能验证。确保前后端集成完好、所有 API 可用、且与前端功能设计匹配。
>
> **执行时机**：S6 功能测试阶段，在冒烟测试通过之后执行；G4 发布前 MUST 再次执行。

---

## §1 测试范围与策略

### 1.1 测试金字塔定位

```
        ┌─────────────┐
        │   前端页面   │  ← React + Ant Design（柜员端）
        │  (浏览器交互) │
        ├─────────────┤
        │ Spring Boot │  ← 单体应用（Auth / Account / Customer / Teller）
        │  (业务逻辑)  │
        ├─────────────┤
        │    H2 DB    │  ← 数据持久化
        └─────────────┘
```

### 1.2 测试策略

| 维度 | 方法 | 工具 |
|------|------|------|
| 前端功能 | 浏览器自动化操作 + 人工目视验证 | Playwright / 手动 |
| 后端 API | 接口请求验证 + 响应断言 | curl / Playwright APIRequest |
| 前后端集成 | 前端操作 → 抓包验证 API 调用链 | 浏览器 DevTools + 日志 |
| 数据一致性 | 前端展示数据 = 后端返回数据 = 数据库数据 | SQL 查询比对 |

### 1.3 前端功能模块清单

| 页面 | 路由 | 角色 | 核心功能 |
|------|------|------|----------|
| 登录页 | `/login` | 公共 | 柜员登录(工号+密码) |
| 柜员客户管理 | `/teller/customers` | TELLER | 客户列表查询、账户管理(开户/冻结/解冻/销户) |
| API 接口清单 | `/teller/api-catalog` | TELLER | 静态接口文档展示 |
| 无权限页 | `/403` | 公共 | 越权访问提示 |

---

## §2 测试前置条件

### 2.1 环境检查清单

执行 UAT 前 MUST 确认以下环境就绪：

| # | 检查项 | 验证命令 | 预期 |
|---|--------|---------|------|
| 1 | 前端服务启动 | `curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/` | 200 |
| 2 | 后端服务启动 | `curl -s http://localhost:8080/actuator/health` | 不报错 |
| 3 | H2 服务启动 | `lsof -i:9092 \| grep LISTEN` | 有进程 |

### 2.2 测试数据矩阵

预置以下测试数据用于 UAT（与 H2 初始化数据一致）：

| 角色 | 登录凭证 | 客户ID | 账户ID | 余额 | 用途 |
|------|---------|--------|--------|------|------|
| 客户张三 | （无自服务登录） | CUST000000000001 | 100000000000001 | 10100.00 | 柜员管理对象 |
| 客户李四 | （无自服务登录） | CUST000000000002 | 100000000000002 | 5050.00 | 柜员管理对象 |
| 客户王五 | （无自服务登录） | CUST000000000003 | 100000000000003 | 1000.00 | 账户操作测试 |
| 柜员 | teller / teller | — | — | — | 柜员操作 |

### 2.3 测试数据初始化规范（MUST · 每次执行 E2E 前必须执行）

> **为什么必须清空再插？** 残留数据会导致：
> - 登录失败（密码 hash 不匹配、用户不存在或重复）
> - 主键冲突（INSERT 报 Unique constraint violation）
> - 业务逻辑异常（余额不对、状态不对）
> - 测试结果不可复现（上次测试的脏数据影响本次断言）
>
> **绝对禁止**在未初始化的数据上跑 E2E 测试。

#### 2.3.1 初始化脚本

在 H2 运行且服务启动后，执行以下 SQL 初始化测试数据：

```bash
#!/bin/bash
# init-e2e-test-data.sh — E2E 测试前必须执行

H2_JAR="$(find ~/.m2/repository/com/h2database/h2 -name 'h2-*.jar' | head -1)"
H2_URL="jdbc:h2:tcp://localhost:9092/./corebanking;AUTO_SERVER=TRUE"
H2_CMD="java -cp $H2_JAR org.h2.tools.Shell -url $H2_URL -user sa"

echo "=== Step 1: 清空所有业务表（按外键依赖逆序） ==="
$H2_CMD -sql "
DELETE FROM transaction;
DELETE FROM account;
DELETE FROM session;
DELETE FROM teller_user;
DELETE FROM customer;
"

echo "=== Step 2: 插入测试客户 ==="
$H2_CMD -sql "
INSERT INTO customer (customer_id, name, phone, id_card, create_time) VALUES
  ('CUST000000000001', '张三', '13800138001', '110101199001011234', CURRENT_TIMESTAMP),
  ('CUST000000000002', '李四', '13800138002', '110101199002022345', CURRENT_TIMESTAMP),
  ('CUST000000000003', '王五', '13800138003', '110101199003033456', CURRENT_TIMESTAMP);
"

echo "=== Step 3: 插入测试账户 ==="
$H2_CMD -sql "
INSERT INTO account (account_id, customer_id, account_type, balance, status, open_date) VALUES
  ('100000000000001', 'CUST000000000001', 'SAVINGS', 10100.00, 0, CURRENT_DATE),
  ('100000000000002', 'CUST000000000002', 'SAVINGS', 5050.00, 0, CURRENT_DATE),
  ('100000000000003', 'CUST000000000003', 'SAVINGS', 1000.00, 0, CURRENT_DATE);
"

echo "=== Step 4: 插入柜员用户（密码 = BCrypt hash of 'teller'） ==="
$H2_CMD -sql "
INSERT INTO teller_user (username, password_hash, name) VALUES
  ('teller', '\$2a\$10\$vt21Ol0GwBs0xn/snOipZObvbr5XlD1Cv3OoRQT6pxBIPDuEXvvqO', '柜员');
"

echo "=== Step 5: 验证数据 ==="
echo "--- 客户 ---"
$H2_CMD -sql "SELECT customer_id, name, phone FROM customer;"
echo "--- 账户 ---"
$H2_CMD -sql "SELECT account_id, customer_id, balance, status FROM account;"
echo "--- 柜员 ---"
$H2_CMD -sql "SELECT username, name FROM teller_user;"

echo ""
echo "✅ E2E 测试数据初始化完成"
echo "   柜员登录：teller / 密码 teller"
```

#### 2.3.2 初始化约束

| # | 约束 | 违反等级 |
|:-:|------|:------:|
| T1 | **每次 E2E 测试前必须执行数据初始化**，禁止跳过 | 🔴 Reject |
| T2 | **DELETE 顺序必须遵循外键依赖**：transaction → account → session → teller_user → customer | 🔴 Reject |
| T3 | **INSERT 顺序必须遵循外键依赖**：customer → account → teller_user（先父表后子表） | 🔴 Reject |
| T3.1 | **SQL 列名必须与实际 schema 一致**（用 `SHOW COLUMNS FROM <table>` 确认），禁止猜测列名 | 🔴 Reject |
| T4 | **密码字段必须是 BCrypt hash**，禁止明文密码 | 🔴 Reject |
| T5 | **初始化后必须验证**：SELECT 确认行数与预期一致 | Major |
| T6 | **如果 DELETE 报外键约束错误**，说明清表顺序错误，必须修正后重新执行 | 🔴 Reject |

#### 2.3.3 测试数据与登录凭证速查

初始化完成后，以下凭证可用于所有 UAT 测试用例：

| 角色 | 登录方式 | API 路径 | 请求体 | 预期结果 |
|------|---------|---------|--------|---------|
| 柜员 | 工号+密码 | `POST /api/v1/auth/login/teller` | `{"username":"teller","password":"teller"}` | code=0, role=TELLER |

---

## §3 测试用例设计

### 3.1 模块 A · 登录与鉴权

| 用例ID | 场景 | 前置条件 | 操作步骤 | 预期结果（前端） | 预期结果（后端） |
|--------|------|---------|---------|-----------------|-----------------|
| UAT-A1 | 柜员正常登录 | 前端可访问 | 1. 访问 `/login`<br>2. 输入 teller / teller<br>3. 点击登录 | 跳转 `/teller/customers`，显示柜员端 | `POST /auth/login/teller` 返回 code=0，data 含 token/role=TELLER |
| UAT-A2 | 未登录访问受保护页 | 清除 localStorage | 直接访问 `/teller/customers` | 被重定向到 `/login` | 后端返回 401 |
| UAT-A3 | Token 过期后操作 | 已登录柜员 | 1. 登录成功<br>2. 后端删除 session 模拟过期<br>3. 前端点击操作 | 页面跳转 `/login` | 后端返回 code=4010，前端 `request.js` 拦截跳转 |

### 3.2 模块 B · 柜员客户管理 (`/teller/customers`)

| 用例ID | 场景 | 操作步骤 | 前端预期 | 后端验证 |
|--------|------|---------|---------|---------|
| UAT-B1 | 客户列表查询 | 1. 柜员登录<br>2. 进入客户列表 | 表格展示张三、李四、王五 | `GET /teller/customers` 返回分页客户数据 |
| UAT-B2 | 客户搜索 | 1. 输入"张三"<br>2. 点击搜索 | 只显示张三 | 请求含 keyword=张三 |
| UAT-B3 | 办理业务-查看账户 | 1. 点击客户"办理业务"<br>2. 切换到"账户管理"Tab | 显示该客户所有账户及余额、状态 | `GET /customers/{id}/accounts` 返回账户列表 |
| UAT-B4 | 柜员开户 | 1. 账户管理 Tab<br>2. 点击"开户"<br>3. 选择"活期账户"<br>4. 确认 | 提示"开户成功"，表格新增账户 | `POST /teller/accounts` code=0 |
| UAT-B5 | 同类型账户重复开户 | 1. 对已有储蓄账户的客户<br>2. 再开储蓄账户 | 提示"同客户同类型账户已存在" | `POST /teller/accounts` code=2009 |
| UAT-B6 | 冻结账户 | 1. 对 NORMAL 状态账户<br>2. 点击"冻结" | 提示"冻结成功"，状态变为 FROZEN | `POST /teller/accounts/{id}/freeze` code=0 |
| UAT-B7 | 解冻账户 | 1. 对 FROZEN 状态账户<br>2. 点击"解冻" | 提示"解冻成功"，状态变回 NORMAL | `POST /teller/accounts/{id}/unfreeze` code=0 |
| UAT-B8 | 销户 | 1. 点击"销户" | 提示"销户成功"，账户从列表消失 | `POST /teller/accounts/{id}/close` code=0 |
| UAT-B9 | 冻结后代客存款 | 1. 冻结某账户<br>2. 柜员尝试向该冻结账户存款 | 提示"账户已冻结，无法办理该业务" | `POST /deposits` code=2002 |

### 3.3 模块 C · API 目录与导航

| 用例ID | 场景 | 操作步骤 | 前端预期 | 后端验证 |
|--------|------|---------|---------|---------|
| UAT-C1 | API 目录展示 | 1. 柜员端点击"API 接口清单" | 表格展示所有接口路径、方法、说明 | 纯静态数据，无后端请求 |
| UAT-C2 | 页面返回 | 1. API 目录页<br>2. 点击"返回客户管理" | 回到 `/teller/customers` | — |
| UAT-C3 | 未授权访问柜员页 | 1. 不带 Token 直接访问 `/teller/customers` | 显示 403 页面或被重定向到 `/login` | 后端返回 403 或前端路由拦截 |

### 3.4 模块 D · 前后端集成专项验证

| 用例ID | 验证点 | 验证方法 |
|--------|--------|---------|
| UAT-D1 | Token 透传一致性 | 前端 `request.js` 将 token 放入 `Authorization: Bearer` Header，后端 `TellerController` 能正确接收并校验 |
| UAT-D2 | 错误码映射一致性 | 前端页面提示文案与后端 `message` 字段一致（如"账户已冻结"、"同客户同类型账户已存在"） |
| UAT-D3 | 数据格式一致性 | 前端表格字段与后端 DTO 字段一一对应（如 `balance`、`status`、`accountType`） |
| UAT-D4 | 分页参数一致性 | 前端分页组件 `current/pageSize` 与后端 `page/size` 正确映射 |
| UAT-D5 | 金额精度一致性 | 前端 `InputNumber precision=2` 与后端 `BigDecimal` 两位小数保持一致 |
| UAT-D6 | 路由守卫一致性 | 前端未登录跳转 `/login` 与后端 401 拦截行为一致，无安全漏洞 |

---

## §4 自动化测试脚本（Playwright）

### 4.1 安装与配置

```bash
# 在前端项目目录安装 Playwright
cd corebanking-web
npm install -D @playwright/test
npx playwright install chromium
```

#### 配置文件命名（ESM 兼容）

> **⚠️ 经验：检查 `package.json` 的 `"type"` 字段再决定配置文件扩展名。**
>
> - `"type": "module"` → 配置文件命名为 **`playwright.config.cjs`**（Playwright 内部用 CommonJS `require()`，ESM 项目 `.js` 会报 `require is not defined`）
> - 无声明或 `"type": "commonjs"` → 用 `playwright.config.js`

创建 `playwright.config.cjs`（或 `.js`）：

```javascript
const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './e2e',
  timeout: 30000,
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
  ],
});
```

### 4.2 登录态管理

**核心原则：单 Page 贯穿，避免登录态丢失。**

`browser.newPage()` 创建的页面不共享 `localStorage`，每个新页面都没有 token。

```javascript
// ❌ 反模式：每个 test 开新 page → 丢失登录态
test('test', async ({ browser }) => {
  const page = await browser.newPage(); // 无 token
});

// ✅ 推荐模式：单 page 贯穿所有测试
test.describe('UAT 全链路', () => {
  let page;

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    // 登录一次，后续所有测试共享 token
    await page.goto('/login');
    await page.getByPlaceholder('工号').fill('teller');
    await page.getByPlaceholder('口令').fill('teller');
    await page.getByRole('button', { name: '登录' }).click();
    await page.waitForURL(/teller/);
  });

  test.afterAll(async () => {
    await page.close();
  });

  test('功能 A', async () => { /* page 已登录 */ });
  test('功能 B', async () => { /* page 已登录 */ });
});
```

### 4.3 测试数据确认

> **⚠️ 经验：永远不要假设测试数据，编写测试前必须读取 seed 数据。**
>
> 曾因凭记忆写密码 `password123`，实际为 `password`，浪费大量调试时间。
> 正确做法：先读取 `data.sql` 或调 API 确认真实字段值，再编写断言。

```bash
# E2E 前必做：确认后端 seed 数据
cat corebanking-system/src/main/resources/db/data.sql | grep INSERT
```

### 4.4 前后端契约验证（E2E 核心价值）

**API 测试通过 ≠ E2E 测试通过。** E2E 验证完整链路：后端返回 → 前端解析 → 页面渲染。

常见契约不一致类型：

| 问题 | 示例 | 排查方法 |
|------|------|---------|
| 响应码类型 | 后端 `code: "0"` vs 前端 `code === 0`（严格比较） | 监听 API 响应，检查 `typeof` |
| 数据结构 | 后端返回 `List` vs 前端期望 `Page {content, totalElements}` | 对比 Controller 返回类型与前端解析代码 |
| 空值处理 | `null` vs `undefined` vs `[]` vs `{}` | 边界场景测试 |

调试手法——监听网络请求定位契约问题：

```javascript
page.on('response', async (resp) => {
  if (resp.url().includes('/api/')) {
    const body = await resp.text().catch(() => '');
    console.log(resp.status(), resp.url(), body.substring(0, 200));
  }
});
```

### 4.5 选择器与等待策略

```javascript
// 选择器优先级：role > test-id > placeholder > CSS
await page.getByRole('button', { name: '登录' });
await page.getByPlaceholder('工号');
await page.getByText('操作成功');

// ✅ 等待 API 响应（数据加载完成）
await page.waitForResponse(
  resp => resp.url().includes('/api/v1/customers') && resp.status() === 200
);

// ✅ 等待元素可见
await expect(page.getByText('操作成功')).toBeVisible();

// ❌ 避免硬等
await page.waitForTimeout(3000);
```

### 4.6 完整测试脚本示例

创建 `corebanking-web/e2e/uat-fullflow.spec.js`：

```javascript
import { test, expect } from '@playwright/test';

test.describe('UAT 全链路测试（柜员端）', () => {
  let page;

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    // 登录
    await page.goto('/login');
    await page.getByPlaceholder('柜员工号').fill('TLL00000001');
    await page.getByPlaceholder('密码').fill('password');
    await page.getByRole('button', { name: '登 录' }).click();
    await page.waitForURL(/dashboard/, { timeout: 10000 });
  });

  test.afterAll(async () => {
    await page.close();
  });

  test('UAT-A1: 登录后跳转 Dashboard', async () => {
    await expect(page).toHaveURL(/dashboard/);
  });

  test('UAT-B1: 客户列表查询', async () => {
    await page.goto('/customers');
    await page.waitForResponse(r => r.url().includes('/api/v1/customers'));
    await expect(page.getByText('张三')).toBeVisible();
  });

  test('UAT-B6: 冻结账户', async () => {
    await page.goto('/accounts');
    await page.waitForResponse(r => r.url().includes('/api/v1/accounts'));
    // 点击冻结按钮 → 确认弹窗
    await page.getByRole('button', { name: '冻结' }).first().click();
    await expect(page.getByText('冻结成功')).toBeVisible();
  });

  test('UAT-A2: 未登录访问受保护页被拦截', async () => {
    const newPage = await page.context().browser().newPage();
    await newPage.goto('/customers');
    await expect(newPage).toHaveURL(/login/);
    await newPage.close();
  });
});
```

### 4.7 执行命令

```bash
cd corebanking-web
npx playwright test --reporter=list        # 命令行输出
npx playwright test --reporter=html        # HTML 报告
npx playwright test -g "UAT-B1"            # 运行单个用例
```

---

## §5 手动测试执行指南

当自动化环境不可用时，按以下步骤手动执行：

### 5.1 执行顺序

```
Step 0: 数据初始化（§2.3 — 清空所有表 + 重新插入测试数据）← MUST，每次 E2E 前必做
Step 1: 环境检查（§2.1）
Step 2: 柜员链路（UAT-A1 → UAT-B1~B9）
Step 3: 边界与异常（UAT-A2~A3, UAT-C1~C3）
Step 4: 前后端集成专项（UAT-D1~D6，结合 DevTools Network 面板）
```

### 5.2 浏览器 DevTools 验证要点

打开 Chrome DevTools → Network 面板，执行前端操作时同步检查：

| 检查项 | 通过标准 |
|--------|---------|
| 请求 URL | 以 `/api/v1/` 开头 |
| 请求方法 | 与前端操作匹配（GET/POST） |
| 请求头 | 含 `Authorization: Bearer <token>`（除登录外） |
| 响应码 | HTTP 200，业务错误通过 body.code 表达 |
| 响应时间 | 接口响应 < 500ms（本地环境） |
| 无 502/503 | 后端服务存活 |

### 5.3 数据库验证（H2 Console）

访问 `http://localhost:9092`，JDBC URL: `jdbc:h2:tcp://localhost:9092/./data/corebanking`，执行 SQL 验证数据一致性：

```sql
-- 验证账户余额
SELECT account_id, balance, status FROM account WHERE account_id = '100000000000001';

-- 验证交易记录
SELECT * FROM transaction WHERE account_id = '100000000000001' ORDER BY tx_time DESC;

-- 验证账户状态变更
SELECT account_id, status FROM account WHERE account_id = '100000000000003';
```

---

## §6 测试报告模板

执行完成后，按以下模板生成报告，保存至 `docs/tests/test-report-uat-{日期}.md`：

```markdown
---
project: corebanking-demo
stage: S6-UAT
report-date: YYYY-MM-DD
qa-tester: [执行人]
version: v1.0
---

# UAT 端到端全链路测试报告（柜员端）

## 1. 测试概况

| 项目 | 内容 |
|------|------|
| 测试阶段 | S6 端到端 UAT 验证 |
| 测试环境 | localhost（H2 TCP + Spring Boot + 前端） |
| 前端版本 | [commit hash] |
| 后端版本 | [commit hash] |
| 测试范围 | 柜员端全链路 |

## 2. 测试统计

| 模块 | 用例数 | 通过 | 失败 | 阻塞 |
|------|:------:|:----:|:----:|:----:|
| A · 登录与鉴权 | 3 | | | |
| B · 柜员客户管理 | 9 | | | |
| C · API 目录与导航 | 3 | | | |
| D · 前后端集成专项 | 6 | | | |
| **合计** | **21** | | | |

## 3. 缺陷清单

| ID | 模块 | 描述 | 严重度 | 状态 | 复现步骤 |
|----|------|------|:------:|:----:|----------|

## 4. 前后端集成验证

| 验证点 | 结果 | 备注 |
|--------|:----:|------|
| Token 透传一致性 | ⬜ | |
| 错误码映射一致性 | ⬜ | |
| 数据格式一致性 | ⬜ | |
| 分页参数一致性 | ⬜ | |
| 金额精度一致性 | ⬜ | |
| 路由守卫一致性 | ⬜ | |

## 5. 结论

- [ ] 全部 21 个用例通过
- [ ] 无 Blocker/Major 缺陷遗留
- [ ] 前后端集成 6 项专项验证通过

**结论**：⬜ Pass / ⬜ Conditional Pass / ⬜ Fail
```

---

## §7 测试用例说明（用户指引版）

以下说明可直接交付给业务方或最终用户，用于指导 UAT 验收测试。

### 7.1 测试数据说明

本系统为演示环境，预置了 3 位客户和 1 位柜员：

| 角色 | 登录方式 | 说明 |
|------|---------|------|
| 客户张三 | 无自服务登录，由柜员管理 | 已有储蓄账户，余额约 10100 元 |
| 客户李四 | 无自服务登录，由柜员管理 | 已有储蓄账户，余额约 5050 元 |
| 客户王五 | 无自服务登录，由柜员管理 | 已有储蓄账户，余额约 1000 元 |
| 柜员 | 工号 teller，口令 teller | 可办理开户、冻结、解冻、销户等业务 |

### 7.2 柜员端测试流程

1. **登录**：打开 `http://localhost:5173`，输入工号 teller，口令 teller，点击登录。
2. **查客户**：客户列表展示张三、李四、王五。可输入"张三"搜索。
3. **办理业务**：点击客户"办理业务"，切换到"账户管理"Tab，查看该客户账户。
4. **开户**：点击"开户"，选择"活期账户"，确认。预期：提示"开户成功"，列表新增账户。
5. **存款**：选择一个正常状态账户，点击"存款"，输入金额（如 500），确认。预期：提示"存款成功"，账户余额增加对应金额。
6. **取款**：选择一个有余额的正常账户，点击"取款"，输入金额（如 200），确认。预期：提示"取款成功"，账户余额减少对应金额。
7. **转账**：选择一个有余额的正常账户作为转出方，点击"转账"，输入转入账户号和金额（如 1000），确认。预期：提示"转账成功"，转出方余额减少，转入方余额增加。
8. **冻结/解冻**：对正常账户点击"冻结"，状态变为 FROZEN；再点击"解冻"，状态恢复 NORMAL。
9. **销户**：点击"销户"，账户从列表移除。
10. **API 目录**：点击"API 接口清单"，查看所有接口文档。点击"返回客户管理"回到客户列表。

### 7.3 异常情况验证

| 场景 | 操作 | 预期 |
|------|------|------|
| 未登录访问 | 直接输入 `/teller/customers` | 跳转登录页 |
| 重复开户 | 对已有储蓄账户的客户再开储蓄账户 | 提示"同客户同类型账户已存在" |
| 冻结后操作 | 向冻结账户存款 | 提示"账户已冻结，无法办理该业务" |

---

*文档版本：v1.0.0 | 生成时间：2026-05-11 | owner：qa-tester*
