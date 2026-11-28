# 架构设计方案：贪吃蛇前后端分离与 Spring Boot 鉴权服务 (v1.0)

## 1. 总体架构拓扑与 Monorepo 工程规划

```text
.
├── backend/                  # Java Spring Boot 2.7.x 后端工程
├── frontend/                 # 原生 ES Modules 前端子工程 (含 css/, js/, tests/, build.js)
├── docs/                     # 架构、需求与测试单一真源资产
├── README.md                 # 统一启动与使用文档
└── package.json              # 根目录跨模块构建与自动化测试统筹脚本
```

```mermaid
flowchart TD
    Client["前端 frontend/ (HTML5 / Vanilla ES Modules)"]
    API["Spring Boot 后端 backend/ (端口: 8080)"]
    DB[("H2 / MySQL 数据库")]

    Client -- "HTTP/JSON (/api/auth/*)" --> API
    API -- "MyBatis" --> DB
```

- **前端架构**：规整归纳至独立 `frontend/` 目录，模块化新增 `js/api/authClient.js` 与 `js/presentation/AuthUI.js`，与现有游戏主流程无缝集成，同时保留 `build.js` 离线打包能力。
- **后端架构**：采用 Spring Boot 2.7.x + Maven 构建，存放于独立的 `backend/` 子工程内。

## 2. 后端分层架构规范
遵循 `service-interface-separation` 与 `dao-mybatis-spec` 规范：
- `controller/`: RESTful 接口层，统一返回 `Result<T>`。
- `service/`: 服务接口层（如 `UserService`）。
- `service/impl/`: 业务实现层（如 `UserServiceImpl`），处理 BCrypt 密码校验、JWT 生成。
- `dao/`: MyBatis 数据持久化接口（如 `UserMapper`）。
- `model/entity/`: 实体模型（`User`）。
- `model/dto/`: 请求数据传输对象（`RegisterDTO`, `LoginDTO`）。
- `model/vo/`: 响应视图对象（`UserVO`, `AuthTokenVO`）。
- `common/`: 统一响应体 `Result`、错误码 `ErrorCode`、全局异常处理器 `GlobalExceptionHandler`、JWT 工具与拦截器。

## 3. 核心 API 契约设计 (SSOT)

### 3.1 统一响应格式
```json
{
  "code": 200,
  "message": "success",
  "data": { ... }
}
```

### 3.2 错误码定义
| 错误码 | 含义 |
| :--- | :--- |
| 200 | 成功 |
| 400 | 参数校验不通过 |
| 401 | 未认证或 Token 已失效 |
| 409 | 用户名已存在 |
| 500 | 服务器内部错误 |

### 3.3 接口定义
1. **用户注册**
   - 路径：`POST /api/auth/register`
   - 请求体：`{"username": "player1", "password": "password123"}`
   - 响应：返回 `AuthTokenVO`（包含 `token`, `user` 信息）
2. **用户登录**
   - 路径：`POST /api/auth/login`
   - 请求体：`{"username": "player1", "password": "password123"}`
   - 响应：返回 `AuthTokenVO`
3. **获取当前用户信息**
   - 路径：`GET /api/auth/me`
   - Header：`Authorization: Bearer <token>`
   - 响应：返回 `UserVO`

## 4. 数据库表结构 (DDL)
```sql
CREATE TABLE IF NOT EXISTS sys_user (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE,
    password_hash VARCHAR(128) NOT NULL,
    nickname VARCHAR(64) DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```
