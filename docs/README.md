# 健康管理系统 - 文档中心

## 🎯 文档目标

本文档中心旨在为开发者、AI 编码工具和项目维护者提供全面的技术文档，确保项目的可维护性和可扩展性。

## 📁 文档结构

```
docs/
├── README.md                    # 文档中心总览 (本文件)
├── project-overview.md          # 项目概述和业务需求
├── getting-started.md           # 快速开始指南
├── architecture.md              # 系统整体架构
├── api/                         # API 相关文档
│   ├── README.md               # API 文档总览
│   ├── authentication.md       # 认证接口
│   ├── health-data.md          # 健康数据接口
│   ├── users.md                # 用户管理接口
│   └── sharing.md              # 分享功能接口
├── frontend/                    # 前端相关文档
│   ├── README.md               # 前端架构总览
│   ├── components.md           # 组件设计规范
│   ├── state-management.md     # 状态管理策略
│   ├── routing.md              # 路由设计
│   └── ui-design-system.md     # UI 设计系统
├── backend/                     # 后端相关文档
│   ├── README.md               # 后端架构总览
│   ├── api-design.md           # API 设计原则
│   ├── middleware.md           # 中间件设计
│   ├── services.md             # 业务逻辑层
│   └── error-handling.md       # 错误处理机制
├── database/                    # 数据库相关文档
│   ├── README.md               # 数据库设计总览
│   ├── schema-design.md        # 数据模型设计
│   ├── indexes.md              # 索引策略
│   └── migrations.md           # 数据库迁移
├── deployment/                  # 部署相关文档
│   ├── README.md               # 部署指南总览
│   ├── environments.md         # 环境配置
│   ├── ci-cd.md                # CI/CD 流水线
│   └── monitoring.md           # 监控和日志
├── examples/                    # 代码示例
│   ├── api-examples.md         # API 使用示例
│   ├── component-examples.md   # 组件示例
│   └── test-examples.md        # 测试示例
└── assets/                      # 文档资源
    ├── images/                 # 图片资源
    └── diagrams/               # 架构图等
```

## 🎯 目标用户

### 1. 开发者
- **新加入的开发者**：快速了解项目架构和开发规范
- **前端开发者**：专注于 React/TypeScript 相关文档
- **后端开发者**：专注于 Node.js/Express 相关文档
- **全栈开发者**：全面了解系统设计

### 2. AI 编码工具
- **Claude Code**：通过 CLAUDE.md 引用这些文档
- **Cursor**：通过 .cursorrules 引用相关文档
- **GitHub Copilot**：通过 .github/copilot-instructions.md 引用
- **其他 AI 工具**：可独立访问各模块文档

### 3. 项目维护者
- **代码审查**：参考架构设计和编码规范
- **需求分析**：理解业务逻辑和数据流
- **技术决策**：基于文档进行技术选型

## 📖 如何使用

### 按角色阅读顺序

#### 新开发者入门
1. `project-overview.md` - 了解项目背景
2. `getting-started.md` - 环境搭建
3. `architecture.md` - 整体架构理解
4. 根据职责选择对应目录深入学习

#### 前端开发者
1. `frontend/README.md` - 前端架构概览
2. `frontend/components.md` - 组件规范
3. `frontend/state-management.md` - 状态管理
4. `api/` - 相关接口文档

#### 后端开发者
1. `backend/README.md` - 后端架构概览
2. `database/schema-design.md` - 数据模型
3. `backend/api-design.md` - API 设计
4. `backend/services.md` - 业务逻辑

#### DevOps 工程师
1. `deployment/README.md` - 部署总览
2. `deployment/environments.md` - 环境配置
3. `deployment/ci-cd.md` - 流水线设计
4. `deployment/monitoring.md` - 监控策略

### AI 工具使用

#### Claude Code
```markdown
在生成代码前，请参考以下文档：
- 通用规范：/rules/ 目录
- 项目架构：/docs/architecture.md
- 具体实现：/docs/{frontend|backend}/相应文档
```

#### 其他工具
每个 AI 工具都可以通过相应的配置文件引用这些文档，确保生成的代码符合项目规范。

## 🔄 文档维护

### 更新频率
- **架构文档**：重大架构变更时更新
- **API 文档**：接口变更时立即更新
- **示例代码**：新功能开发时同步更新
- **部署文档**：部署流程变更时更新

### 质量保证
- 所有文档遵循 Markdown 最佳实践
- 代码示例必须可执行并经过测试
- 架构图使用统一的绘图工具和风格
- 定期审查文档的准确性和完整性

### 贡献指南
1. 新增功能时必须同步更新相关文档
2. 文档变更需要通过 Code Review
3. 保持文档的简洁性和可读性
4. 使用清晰的标题和目录结构

## 🔗 快速链接

### 核心文档
- [项目概述](./project-overview.md) - 项目背景和业务逻辑
- [系统架构](./architecture.md) - 整体架构设计
- [快速开始](./getting-started.md) - 开发环境搭建

### 技术文档
- [前端架构](./frontend/README.md) - React + TypeScript 架构
- [后端架构](./backend/README.md) - Node.js + Express 架构
- [数据库设计](./database/README.md) - MongoDB 数据模型
- [API 文档](./api/README.md) - RESTful API 设计

### 运维文档
- [部署指南](./deployment/README.md) - 生产环境部署
- [监控方案](./deployment/monitoring.md) - 系统监控和报警

---

**📝 注意**：本文档中心将随项目发展持续更新，请定期查看最新版本。如发现文档问题，请及时反馈或提交 Pull Request。