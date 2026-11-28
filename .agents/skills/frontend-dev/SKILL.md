---
name: frontend-dev
description: "Frontend development conventions and UI implementation guidelines."
title: 前端开发 skill
skill-id: developer.frontend.dev
owner: developer
scope: project-local
status: Active
version: v1.0.0
date: 2026-05-11
applies-to: [S3, S4, S5, G3]
source-of-truth:
  - corebanking-web/package.json（React 18.3 + antd 5.22 + axios 1.7 + Vite 5.4）
  - corebanking-web/vite.config.js
  - corebanking-web/src/services/api.js（axios 拦截器契约）
  - corebanking-web/src/contexts/AuthContext.jsx（session 鉴权状态机）
  - corebanking-web/src/components/RequireAuth.jsx（路由守卫）
  - corebanking-web/src/App.jsx（菜单/路由/角色分区）
---

# 前端开发 skill v1.0.0

> 本文档固化 corebanking-web 前端工程的开发规范。所有新增/修改前端代码必须遵循本 skill。

---

## 0. 技术栈固化清单

| 类目 | 版本 / 选型 | 证据 |
|---|---|---|
| 框架 | React **18.3** | `package.json` |
| 路由 | react-router-dom **6.27** | `main.jsx` 顶层 `<BrowserRouter>` |
| UI 库 | antd **5.22** + @ant-design/icons | `main.jsx` `<ConfigProvider locale={zhCN}>` |
| HTTP | axios **1.7** | `services/api.js` |
| 时间 | dayjs **1.11** | `package.json` |
| 构建 | Vite **5.4** + @vitejs/plugin-react **4.3** | `vite.config.js` |
| 语言 | **JSX + ESM**（`"type": "module"`），**无 TypeScript** | `package.json` type=module |
| 源结构 | `pages/` · `components/` · `contexts/` · `services/` · `styles/` · `App.jsx` · `main.jsx` | `src/` 实地目录 |

**硬约束**：不引入 TypeScript / Redux / MobX / React Query / SWR / styled-components / Tailwind。当前 antd + Context 已覆盖需求。

---

## 1. 请求层契约（`services/api.js` 是单一真源）

### 1.1 baseURL 与反代

```js
// services/api.js
const api = axios.create({
  baseURL: '/api/v1',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,   // 携带 JSESSIONID cookie —— Session 鉴权刚需
});
```

```js
// vite.config.js 示例，具体端口随后端服务端口
proxy: {
  '/api': { target: 'http://localhost:8080', changeOrigin: true },
}
```

**禁区**：
- 不要把 `baseURL` 改为绝对 URL（`http://...`）；开发态靠 vite 反代。
- 不要丢 `withCredentials: true`；丢了之后 `GET /auth/me` 永远 401。

### 1.2 响应拦截 = 契约翻译层（已固化）

后端返回统一包装：`{ code, message, data }`。拦截器在**一个地方**把它翻译成 `Promise<data> | throw Error{code,httpStatus,data}`。**所有业务代码只处理 `data` 或 `catch(e)`**。

```js
api.interceptors.response.use(
  (res) => {
    const body = res.data;
    if (body.code === 0) return body.data;
    const err = new Error(body.message || '操作失败');
    err.code = body.code;
    throw err;
  },
  (error) => {
    if (error.response) {
      const status = error.response.status;
      const body = error.response.data;
      if (status === 401 && on401Handler) on401Handler();
      const err = new Error(body?.message || `请求失败 (${status})`);
      err.code       = body?.code || status;
      err.httpStatus = status;
      err.data       = body?.data;
      throw err;
    }
    throw new Error(error.message === 'Network Error' ? '网络连接失败，请检查网络后重试' : error.message);
  },
);
```

### 1.3 全局回调（**side-effect 回调注入**模式）

```js
// api.js 暴露 setter，不在模块顶层引用 React
let on401Handler = null;
export const setOn401Handler = (fn) => { on401Handler = fn; };
```

```jsx
// App.jsx 在 React 生命周期内注入
useEffect(() => {
  setOn401Handler(() => { navigate(`/login?redirect=${...}`, { replace: true }); });
  return () => { setOn401Handler(null); };
}, [navigate, location.pathname, location.search]);
```

**为什么这么做**：`api.js` 是纯 JS 模块，不能直接引用 `useNavigate`。**禁止**在 `api.js` 里 `import { useNavigate }` 或 `window.location.href = ...`。

### 1.4 API 导出规范（**每个后端端点一个命名导出**）

```js
// 正确：一端点一函数，入参显式
export const getPayeeInfo = (accountId) =>
  api.get('/payee-info', { params: { accountId } });

export const tellerCloseAccount = (accountId, customerId) =>
  api.post(`/teller/accounts/${accountId}/close`, null, { params: { customerId } });
```

**硬约束**：
- **禁止**页面直接 `import axios` 或 `axios.get(...)`；所有请求必须经 `services/api.js`
- 函数名对齐 HTTP 语义：`getXxx` / `createXxx` / `tellerXxx`
- 函数上方 JSDoc **必须**写错误码表

### 1.5 前后端接口契约对齐（MUST）

**开发前 MUST**：
- [ ] 拿到《接口契约表》或 OpenAPI YAML，确认本页面涉及的每个功能点都有对应 API Operation
- [ ] **禁止**凭记忆或"应该差不多"写路径；所有路径必须与契约表逐字一致

**路径精确匹配红线**：
| 错误示范 | 问题 | 正确 |
|---------|------|------|
| `/accounts/${id}/accounts` | 路径写错 | `/customers/${id}/accounts` |
| `/api/v1/deposit` | 遗漏复数 | `/api/v1/deposits` |

**ID 来源红线**：
- `customerId` / `accountId` 等业务领域 ID **必须从登录态或后端响应取**，禁止前端自行拼接/截取/算法派生

---

## 2. 鉴权与路由（`AuthContext` + `RequireAuth` 双机构）

### 2.1 AuthContext 状态机（3 态 + 2 角色）

```
loading=true              ← 启动期 GET /auth/me 探测中
  ├── user=null           ← 探测 401 / 未登录
  └── user={...role}      ← 已登录（role ∈ {USER, TELLER}）
```

**衍生 boolean** 由 Context 统一派生，**禁止各页面自己算 `user?.role === 'USER'`**：

```js
const value = {
  user, loading,
  role: user?.role || null,
  isAuthenticated: !!user,
  isUser:   user?.role === 'USER',
  isTeller: user?.role === 'TELLER',
  loginUser, loginTeller, logout, refresh,
};
```

### 2.2 RequireAuth 路由守卫（**唯一授权入口**）

```jsx
<RequireAuth role="TELLER"><TellerCustomerListPage /></RequireAuth>
```

- `loading=true` → `<Spin />`（避免闪 /login）
- `user=null` → `<Navigate to="/login?redirect=${pathname}" replace />`
- `role && user.role !== role` → `<Navigate to="/403" replace />`

**硬约束**：
- **所有非公开页**都必须包一层 `RequireAuth`；**禁止**在页面组件内部写 `if (!user) navigate('/login')`
- 需要多角色都可访问的页面：`<RequireAuth>` 不传 role（仅校验已登录）

### 2.3 登录后跳转策略

优先级：**URL `?redirect=` 参数 > 角色默认首页**

```js
if (redirect) navigate(redirect, { replace: true });
else if (me.role === 'TELLER') navigate('/teller/customers', { replace: true });
else navigate('/user/deposit', { replace: true });
```

**禁区**：`redirect` 来自 URL，属于用户可控输入。**禁止**把用户可控的 `redirect` 扩展支持 `http://...` 绝对地址——等同 Open Redirect 漏洞。

---

## 3. 页面/组件组织

### 3.1 目录语义

```
src/
├── App.jsx            ← Layout + 路由表 + 菜单（仅此一处集中路由）
├── main.jsx           ← React root + ConfigProvider + BrowserRouter + AuthProvider
├── contexts/
│   └── AuthContext.jsx  ← 全局唯一；禁止再写第二个 Context
├── components/
│   ├── RequireAuth.jsx  ← 路由守卫
│   └── teller/          ← 以"使用方"分目录
│       ├── DepositModal.jsx
│       ├── WithdrawModal.jsx
│       ├── TransferModal.jsx
│       └── TransactionsDrawer.jsx
├── pages/
│   ├── Login.jsx
│   ├── Forbidden.jsx
│   ├── Deposit.jsx
│   ├── Transaction.jsx
│   └── teller/
│       ├── CustomerList.jsx
│       └── ApiCatalog.jsx
├── services/
│   └── api.js         ← 唯一请求入口
└── styles/
    └── global.css     ← antd token 覆盖 + 商务风样式系统
```

### 3.2 页面组件拆分原则

- **一个路由一个 pages/*.jsx 文件**
- 页面内部可以把表单拆成**同文件内的 function 子组件**，只要**每个子组件 < 300 行**就行
- 多处复用 → 同文件内的 function 足够；只有**跨文件复用**时才升格到 `components/`
- 业务弹窗（Modal/Drawer）固定外拆到 `components/<biz>/XxxModal.jsx`

### 3.3 Modal 弹窗的黄金模板

```jsx
export default function DepositModal({ open, onClose, customer, account, onSuccess }) {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();   // ① 先校验
      setSubmitting(true);
      const result = await createDeposit({...});     // ② 再调 API
      message.success(`成功：${...}`);                // ③ 成功提示
      form.resetFields();                             // ④ 清表单
      onClose();                                      // ⑤ 关弹窗
      onSuccess?.();                                  // ⑥ 触发父级刷新
    } catch (e) {
      if (e.errorFields) return;                      // 校验失败已在字段级显示
      message.error(`失败：${e.message}`);
    } finally { setSubmitting(false); }
  };

  return (
    <Modal open={open} onCancel={onClose} onOk={handleOk}
           confirmLoading={submitting} destroyOnClose>
      ...
    </Modal>
  );
}
```

**硬约束 6 条**：
1. `destroyOnClose` 必加 —— 否则关闭后 `Form.useForm` 残留状态会污染下一次打开
2. `confirmLoading` 与本地 `submitting` 绑死 —— 防止双击重复提交
3. `if (e.errorFields) return` —— 校验失败抛的是 `{errorFields}`，不能再 message.error 覆盖字段级提示
4. 成功路径必须是 `resetFields → onClose → onSuccess?.()` 三连
5. Modal 标题里体现**操作对象**（"为 张三 代办存款"）
6. Modal 头部用固定区块展示 **accountId / accountType / balance** 上下文

---

## 4. 数据一致性：JDBC 大写键名兼容层

**现象**：后端 JDBC 裸返 UPPERCASE（`ACCOUNT_ID`、`BALANCE`）而非驼峰。

**已固化套路**：

```js
// 兼容映射：UPPERCASE ?? camelCase 双收
const mapAccount = (raw) => ({
  accountId:   raw.ACCOUNT_ID   ?? raw.accountId,
  accountType: raw.ACCOUNT_TYPE ?? raw.accountType,
  balance:     raw.BALANCE      ?? raw.balance,
  status:      raw.STATUS       ?? raw.status,
  openDate:    raw.OPEN_DATE    ?? raw.openDate,
});

const extractList = (data) => {
  if (Array.isArray(data)) return data;
  if (data?.items && Array.isArray(data.items)) return data.items;
  return [];
};

// 用法
const list = extractList(data).map(mapAccount);
```

**硬约束**：
- 任何新页面拿到后端 JDBC 返回的对象，**必须**经 `mapXxx` 归一化后再进 state
- **禁止**在 JSX 里写 `{acc.ACCOUNT_ID ?? acc.accountId}`
- `extractList` 兼容"裸数组 / {items:[]} / null"三种后端姿势

---

## 5. 金融前端的"强纪律"（资金/敏感信息专项）

### 5.1 登录身份强绑定，customerId 不由用户输入

```jsx
const { user } = useAuth();
const customerId = user?.customerId;
// ...
<Form.Item label="客户号" name="customerId" extra="登录身份自动带出，无需修改">
  <Input value={customerId} disabled style={{ color: '#666' }} />
</Form.Item>
```

提交时：
```js
createDeposit({
  customerId: user.customerId,  // 强制从 AuthContext 取
  ...
});
```

**硬约束**：
- 任何 `customerId` / `fromCustomerId` 字段，**禁止**从表单或 URL 取可写值
- 展示给用户的 customerId 必须 `disabled` 且颜色灰一档

### 5.2 金额 BigDecimal 一律字符串化

```js
createDeposit({
  amount: String(values.amount),  // 必 String()
});
```

理由：后端 `BigDecimal`；JS 的 `Number` 有 `0.1 + 0.2 = 0.30000000000000004` 经典精度问题。**禁止**裸传或 `toFixed(2)` 自做字符串。

### 5.3 敏感明文瞬态持有，不持久化

**硬约束**：
- 明文姓名、身份证号、银行卡完整号这类**敏感明文**，可以进 React state，**但禁止**进 `localStorage` / `sessionStorage` / `cookie` / URL query
- 提交完成后（无论成功失败）立即 reset
- **禁止**把完整明文 `console.log`

### 5.4 不可逆操作必须二次确认

```js
Modal.confirm({
  title: `确认销户 ${account.accountId}？`,
  content: <关键上下文：余额/状态/风险提示 />,
  okType: 'danger',
  okText: '销户',
  cancelText: '取消',
  onOk: async () => { await tellerCloseAccount(...); },
});
```

**硬约束**：冻结 / 解冻 / 销户 / 转账 / 取款 / 任何不可逆的操作，必须 `Modal.confirm` + `okType: 'danger'`。**禁止**简单 `message.confirm` 或直接按钮点击。

---

## 6. 样式系统

### 6.1 双入口：antd token 主导色 + CSS 精细覆盖

- **`main.jsx` 的 `businessTheme`**：主色/圆角/字号/控件高度/组件级 token
- **`global.css` 的 `:root --xxx` + `.ant-xxx` 覆盖**：更精细的伪元素、登录页专属容器、斑马纹、滚动条等

**硬约束**：
- **不引入 tailwind / styled-components / CSS Modules**
- **新加业务样式**：优先改 `businessTheme` token；改不到的再加 CSS var；最后才写组件内联 `style={{}}`
- **禁止**直接写 `!important` 覆盖 antd 默认（global.css 里现有的都是不得已的，**不扩容**）

### 6.2 视觉 token 速查

```
主色:    #1e3a8a (深海军蓝)
强调色:  #c9a961 (金色，仅 Header 腰线 + 柜员徽章用)
圆角:    6px (md) / 10px (lg) / 4px (sm)
字号:    14px 基准
数字:    tabular-nums (金额对齐等宽)
阴影:    4 档低饱和度
中性:    #0f172a → #f8fafc 10 档
```

---

## 7. 错误码 × UI 交互映射表

| 错误码 | HTTP | UI 处理 |
|---|---|---|
| 0 | 200 | 成功，`message.success` |
| 1001 | 200/400 | 参数校验失败：`e.data` 有字段级错误时展开显示 |
| 2001 | 200 | 账号不存在：**inline Alert** 于表单内 |
| 2005 | 200 | 账号已销户：同 2001 |
| 2006 | 200 | 余额非零不可销户：Modal 失败回显 |
| 2007 | 200 | FROZEN 前置拒绝：同上 |
| 2009 | 200 | 同客户同类型账户已存在：`message.warning` |
| 4010 | 401 | 未登录：**全局 on401Handler** 跳 `/login` |
| 4030 | 403 | 无权限：跳 `/403` |
| 4091 | 200 | 姓名核对失败：`message.error` + 引导重输 |
| 4290 | 429 | 限流：`message.error('操作过于频繁')` |

**硬约束**：
- 401 **必须**走全局 handler；页面 `catch` 里不要再处理
- 1001 的 `e.data` 字段级错误**必须**展开

---

## 8. 性能 & 健壮性要点

### 8.1 防抖 / onBlur 兜底双保险

```js
const debounceRef = useRef(null);

const handleToAccountChange = (e) => {
  if (debounceRef.current) clearTimeout(debounceRef.current);
  if (/^\d{15}$/.test(v)) {
    debounceRef.current = setTimeout(() => doLookup(v), 350);
  }
};

useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current); }, []);
```

**要点**：
- 防抖用 `useRef` 存 timer，**不用 `useState`**
- 卸载时清理，避免内存泄漏 + 卸载后 setState 警告
- **前置格式校验**在 `doLookup` 之前就做

### 8.2 字符集安全：code point 切分姓名

```js
const codePointSlice = (str) => {
  if (!str) return [];
  return Array.from(str);  // 默认按 code point 迭代，安全处理 surrogate pair
};
```

**硬约束**：处理姓名/身份证号/任何可能含中文/emoji/日韩字符的字符串时，**禁止** `str[i]` / `str.length` / `str.slice` 按 UTF-16 code unit。

### 8.3 useEffect 依赖与 ESLint 豁免原则

**硬约束**：
- 仅当你**能明确说出**"为什么忽略依赖是安全的"才豁免；否则老实加 `useCallback`
- 任何 `eslint-disable` 行必须**同行或上一行**有注释说明原因

---

## 9. 构建 / 安全基线

**手动启动**：

```bash
cd corebanking-web
npm install
npm run dev          # vite，监听 5173
npm run build        # vite build，产物到 dist/
npm run preview      # 本地验证 build 产物
```

### 9.1 生产构建前的自检

- [ ] `npm run build` 成功，无 `Warning`
- [ ] `grep -rn 'console.log' src/` 只剩 `console.error`
- [ ] `grep -rn 'localhost' src/` 零命中
- [ ] `grep -rn 'TODO\|FIXME\|XXX' src/` 有命中时 PR 描述里列清
- [ ] 任何 `eslint-disable` 有同行/上行注释说明
- [ ] 任何新增端点在 `api.js` 有命名导出 + JSDoc 错误码表
- [ ] 任何新增页面在 `App.jsx` 包 `<RequireAuth>`
- [ ] 任何读 JDBC 返回的新页面都用了 `mapXxx + extractList`
- [ ] 任何提交资金相关的 `amount` 都 `String()` 包裹
- [ ] 任何敏感明文（姓名/身份证）没有进 localStorage/URL/console
- [ ] **新增/修改的 API 路径已与接口契约表逐字核对，无偏差**

### 9.2 XSS / 安全底线

- **禁止** `dangerouslySetInnerHTML`
- **禁止**把 JWT/session token 写进 `localStorage`；当前走 Cookie + `withCredentials`
- **禁止**开放任何 `window.xxx` 调试挂载到生产

---

## 10. 组件陷阱清单

### 10.1 Tabs + Form 状态隔离

**现象**：多个 `TabPane` 内各有一个 `Form`，或不同 `TabPane` 存在**同名 `name` 字段**时，非激活 `TabPane` 的隐藏字段仍会参与校验/提交。

**根因**：Ant Design `Tabs` 默认**不卸载**非激活 `TabPane`（`destroyInactiveTabPane=false`）。

**正解三选一**：

| 方案 | 实现 | 适用场景 |
|------|------|---------|
| A | `<Tabs destroyInactiveTabPane>` | 各 Tab 表单独立，切换后彻底重置 |
| B | 每个 `TabPane` 内独立 `Form.useForm()` | 需保留某 Tab 状态时 |
| C | 不同 TabPane 的字段**绝不重名** | 必须共用一个 Form 实例时 |

**CR 必查**：任何 `Tabs` 包裹多个 `Form` 的场景，必须确认状态隔离策略。
