# API 文档总览

## 🎯 API 设计原则

健康管理系统采用 RESTful API 设计，遵循以下核心原则：

- **资源导向**：每个 URL 代表一种资源
- **HTTP 动词**：使用标准 HTTP 方法
- **无状态**：每个请求包含所有必要信息
- **统一响应格式**：所有接口返回一致的数据结构
- **版本控制**：支持 API 版本管理

## 🏗 API 架构

### Base URL
```
开发环境: http://localhost:3000/api/v1
生产环境: https://api.health-management.com/api/v1
```

### 请求格式
- **Content-Type**: `application/json`
- **Accept**: `application/json`
- **Authorization**: `Bearer <jwt-token>` (需要认证的接口)

### 响应格式

#### 成功响应
```json
{
  "success": true,
  "data": {
    // 实际数据
  },
  "meta": {
    // 元数据 (可选)
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "totalPages": 5
    }
  }
}
```

#### 错误响应
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "输入数据验证失败",
    "details": [
      {
        "field": "weight",
        "message": "体重必须在30-300kg之间"
      }
    ]
  }
}
```

## 📋 API 分组

### 1. 认证相关 (`/auth`)
- [认证接口文档](./authentication.md)
- 用户注册、登录、token 刷新等

### 2. 用户管理 (`/users`)
- [用户管理接口文档](./users.md)
- 用户信息 CRUD、个人设置等

### 3. 健康数据 (`/health`)
- [健康数据接口文档](./health-data.md)
- 体重、围度、训练、作息数据管理

### 4. 分享功能 (`/sharing`)
- [分享功能接口文档](./sharing.md)
- 分享链接生成、访问统计等

## 🔒 认证机制

### JWT Token
- **生成**：登录成功后返回 access_token
- **有效期**：7天（可配置）
- **刷新**：支持 refresh_token 机制
- **携带方式**：HTTP Header `Authorization: Bearer <token>`

### 权限控制
- **公开接口**：注册、登录、分享页面访问
- **认证接口**：需要有效 JWT token
- **数据隔离**：用户只能访问自己的数据

## 📊 HTTP状态码

| 状态码 | 含义 | 使用场景 |
|--------|------|----------|
| 200 | OK | 请求成功 |
| 201 | Created | 资源创建成功 |
| 400 | Bad Request | 请求参数错误 |
| 401 | Unauthorized | 未认证或 token 无效 |
| 403 | Forbidden | 权限不足 |
| 404 | Not Found | 资源不存在 |
| 409 | Conflict | 资源冲突（如重复创建） |
| 422 | Unprocessable Entity | 数据验证失败 |
| 429 | Too Many Requests | 请求频率过高 |
| 500 | Internal Server Error | 服务器内部错误 |

## 🔄 通用参数

### 分页参数
```
?page=1&limit=20
```
- `page`: 页码，从 1 开始
- `limit`: 每页记录数，默认 20，最大 100

### 排序参数
```
?sort=-createdAt,weight
```
- 支持多字段排序
- `-` 前缀表示降序
- 默认升序

### 筛选参数
```
?startDate=2024-01-01&endDate=2024-12-31
?category=training&status=active
```
- 支持日期范围筛选
- 支持条件筛选

### 字段选择
```
?fields=weight,date,notes
```
- 只返回指定字段
- 减少网络传输量

## 🚨 错误代码

### 通用错误代码
- `INVALID_REQUEST` - 请求格式错误
- `VALIDATION_ERROR` - 数据验证失败
- `AUTHENTICATION_ERROR` - 认证失败
- `AUTHORIZATION_ERROR` - 权限不足
- `NOT_FOUND` - 资源不存在
- `CONFLICT` - 资源冲突
- `RATE_LIMIT_EXCEEDED` - 请求频率过高
- `SERVER_ERROR` - 服务器内部错误

### 业务错误代码
- `USER_EXISTS` - 用户已存在
- `INVALID_CREDENTIALS` - 登录凭证无效
- `TOKEN_EXPIRED` - Token 已过期
- `DAILY_LIMIT_EXCEEDED` - 每日记录数量超限
- `INVALID_DATE_RANGE` - 日期范围无效

## 📝 请求示例

### 创建体重记录
```bash
curl -X POST http://localhost:3000/api/v1/health/weight \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -d '{
    "weight": 75.5,
    "date": "2024-01-15",
    "notes": "晨起空腹"
  }'
```

### 获取体重记录列表
```bash
curl -X GET "http://localhost:3000/api/v1/health/weight?startDate=2024-01-01&endDate=2024-01-31&limit=30" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

## 🔄 API 版本管理

### 当前版本：v1
- **路径前缀**：`/api/v1/`
- **兼容性**：向后兼容
- **废弃策略**：至少提前 6 个月通知

### 版本升级策略
1. **向后兼容的更改**：不需要版本更新
   - 新增可选字段
   - 新增接口
   - 性能优化

2. **不兼容的更改**：需要版本更新
   - 修改现有字段格式
   - 删除字段或接口
   - 更改响应结构

## 📈 性能优化

### 缓存策略
- **静态资源**：长时间缓存
- **用户数据**：短时间缓存
- **分享数据**：中等时间缓存

### 限流策略
- **全局限制**：每IP每分钟1000请求
- **认证接口**：每IP每分钟10次尝试
- **数据写入**：每用户每分钟60次请求

## 🧪 测试支持

### Mock 数据
- 提供测试用户账号
- 预置示例数据
- 支持数据重置

### 测试环境
- **开发环境**：用于功能开发
- **测试环境**：用于集成测试
- **预发布环境**：用于上线前验证

---

**📋 接口清单**

| 分组 | 文档链接 | 描述 |
|------|----------|------|
| 认证 | [authentication.md](./authentication.md) | 登录注册相关接口 |
| 用户 | [users.md](./users.md) | 用户信息管理接口 |
| 健康数据 | [health-data.md](./health-data.md) | 体重围度训练作息接口 |
| 分享 | [sharing.md](./sharing.md) | 分享链接相关接口 |