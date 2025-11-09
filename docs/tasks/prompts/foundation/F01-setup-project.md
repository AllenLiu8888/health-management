# [F01] 项目环境搭建

## 🎯 任务概述

搭建健康管理系统的完整开发环境，包括前端 React 项目结构优化、后端 Express 应用架构建立，以及基础开发工具配置。

## 📋 执行背景

**项目状态**: 已有基础项目结构和配置文件  
**当前架构**: React + Vite (前端) + Node.js + Express (后端)  
**目标**: 完善项目结构，建立标准的开发环境  

## 🎯 具体任务

### 1. 优化前端项目结构

在 `client/` 目录下创建完整的 React 项目结构：

```
client/src/
├── components/          # 创建组件目录结构
│   ├── ui/             # 基础 UI 组件
│   │   ├── Button/
│   │   ├── Input/
│   │   ├── Modal/
│   │   └── LoadingSpinner/
│   ├── features/       # 功能组件
│   │   ├── auth/
│   │   └── health-data/
│   └── layout/         # 布局组件
│       ├── Header/
│       ├── Sidebar/
│       └── MainLayout/
├── pages/              # 页面组件
│   ├── auth/
│   ├── dashboard/
│   └── health-data/
├── hooks/              # 自定义 Hooks
├── services/           # API 服务
│   ├── api/
│   ├── http/
│   └── queries/
├── stores/             # 状态管理
├── types/              # TypeScript 类型
├── utils/              # 工具函数
├── styles/             # 全局样式
├── App.tsx
└── main.tsx
```

### 2. 建立后端应用架构

在 `server/src/` 目录下创建分层架构：

```
server/src/
├── app.ts              # Express 应用配置
├── server.ts           # 服务器启动入口
├── config/             # 配置文件
│   ├── database.ts
│   ├── jwt.ts
│   └── environment.ts
├── controllers/        # 控制器层
├── middleware/         # 中间件
├── models/             # 数据模型
├── routes/             # 路由定义
├── services/           # 业务逻辑层
├── validators/         # 数据验证
├── utils/              # 工具函数
└── types/              # 类型定义
```

### 3. 配置开发工具

#### 3.1 ESLint 和 Prettier 配置
- 为前端和后端分别配置 ESLint
- 统一 Prettier 代码格式化规则
- 配置 pre-commit hooks

#### 3.2 TypeScript 配置优化
- 优化 tsconfig.json 配置
- 配置路径别名 (@/ 映射)
- 确保类型检查严格性

#### 3.3 开发脚本配置
- 配置并发启动脚本
- 设置代码检查脚本
- 建立测试执行脚本

## 🚀 执行要求

### 必须遵循的规则
1. **严格遵循** `/rules` 目录下的所有编码规范
2. **参考** `/docs` 目录下的架构设计文档
3. **保持** 现有的技术栈选择（React + Express + MongoDB）
4. **确保** 所有配置文件符合项目标准

### 代码质量要求
- 所有 TypeScript 代码必须通过类型检查
- 所有文件必须通过 ESLint 检查
- 代码格式必须符合 Prettier 规范
- 遵循项目的命名约定

## 📁 需要创建的关键文件

### 前端关键文件
```typescript
// client/src/utils/constants.ts
export const API_BASE_URL = process.env.VITE_API_URL || 'http://localhost:3000/api/v1';
export const APP_NAME = 'Health Management System';
export const VERSION = '1.0.0';

// client/src/types/common.types.ts
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

// client/src/services/http/client.ts  
// HTTP 客户端配置 (Axios)

// client/src/components/ui/LoadingSpinner/LoadingSpinner.tsx
// 全局 Loading 组件
```

### 后端关键文件
```typescript
// server/src/config/environment.ts
// 环境变量验证和配置

// server/src/config/database.ts
// MongoDB 连接配置

// server/src/app.ts
// Express 应用主配置

// server/src/server.ts
// 服务器启动文件

// server/src/utils/response.ts
// 统一响应格式工具

// server/src/utils/logger.ts
// 日志工具配置
```

### 配置文件
```json
// .eslintrc.js (根目录)
// eslint 配置

// .prettierrc (根目录)  
// prettier 配置

// package.json (根目录)
// 项目级别的脚本
```

## ✅ 验收标准

### 基础功能验证
- [ ] 前端开发服务器可以正常启动 (`npm run dev` in client/)
- [ ] 后端开发服务器可以正常启动 (`npm run dev` in server/)
- [ ] 可以同时启动前后端 (使用根目录的启动脚本)
- [ ] TypeScript 编译无错误
- [ ] ESLint 检查通过
- [ ] Prettier 格式化正确

### 架构验证
- [ ] 前端目录结构完整且符合规范
- [ ] 后端分层架构清晰
- [ ] 路径别名配置正确 (@/ 映射)
- [ ] 环境变量配置完整
- [ ] HTTP 客户端配置正确

### 开发体验验证
- [ ] VS Code 自动提示和类型检查工作正常
- [ ] Git pre-commit hooks 配置正确
- [ ] 代码自动格式化工作正常
- [ ] 热重载功能正常

## 🔧 故障排除指南

### 常见问题解决
1. **端口冲突**: 修改 .env 文件中的 PORT 配置
2. **TypeScript 路径解析**: 检查 tsconfig.json 的 paths 配置
3. **ESLint 错误**: 参考 `/rules` 目录下的编码规范
4. **依赖安装失败**: 清除缓存后重新安装

### 调试技巧
- 使用 `npm run build` 验证生产构建
- 使用 `npm run type-check` 验证类型安全
- 检查控制台输出的错误信息

## 📚 参考资料

- [项目架构文档](../../README.md)
- [前端架构设计](../../frontend/README.md) 
- [后端架构设计](../../backend/README.md)
- [编码规范](../../../rules/)
- [开发环境配置](../../getting-started.md)

---

**💡 提示**: 这是项目的第一个任务，完成质量将影响后续所有开发工作。请仔细按照要求执行，确保每个步骤都符合项目标准。

**📅 预估时间**: 2-3 小时  
**🔄 下一个任务**: [F02] 数据库连接配置