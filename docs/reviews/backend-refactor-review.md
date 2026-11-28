# 代码审查报告：前后端分离与 Spring Boot 鉴权改造

## 1. 审查概要
- **审查范围**：
  - 后端：`backend/pom.xml`, Spring Boot 启动类, `AuthController`, `UserService`, `UserMapper`, `JwtTokenUtil`, `WebMvcConfig`, `SecurityConfig`, `GlobalExceptionHandler`
  - 前端：`js/api/authClient.js`, `js/presentation/AuthUI.js`, `css/auth.css`, `index.html`
- **审查结论**：✅ **通过 (PASS)**

## 2. 检查项清单与质量审计
1. **接口与架构分层规范 (`service-interface-separation` & `dao-mybatis-spec`)**
   - 检查：接口与实现严格解耦，`UserService` 接口定义，`UserServiceImpl` 实现业务，无跨层穿透。
   - 检查：MyBatis 映射器配置规范，XML 映射文件与接口对齐，开启驼峰命名自动映射。
2. **安全性检查**
   - 密码严禁明文入库：已集成 Spring Security `BCryptPasswordEncoder`，注册与登录比对使用标准盐值散列。
   - JWT 鉴权：采用 HS512 签名算法，拦截器有效拦截非法与缺失 Token。
   - 错误防御：密码错误统一提示模糊化（"用户名或密码错误"），防止针对存在的账号进行暴力枚举探测。
3. **前端优雅降级与防御性**
   - 后端未启动或网络异常时，前端捕获异常并在模态框显示友好提示，单机模式依然完整保留，双击离线体验零破坏。
   - 前端原生单元测试（213 项）与打包脚本持续 100% 绿色通过。

## 3. 优化与坏味道提示 (已防御)
- **Token 存储**：当前使用 LocalStorage 存储 JWT，对于单页面小游戏兼顾轻量与便捷，后续若支持敏感支付资产建议强化防 XSS 机制或切换 HttpOnly Cookie。
- **注册幂等与并发**：数据库 `sys_user.username` 增加了 UNIQUE 唯一约束，代码层并发冲突时已做数据库/业务级防御拦截。
