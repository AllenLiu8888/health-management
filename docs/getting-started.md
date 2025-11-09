# 快速开始指南

## 🎯 目标

本指南将帮助新开发者快速搭建开发环境，并开始参与健康管理系统的开发。

## 📋 环境要求

### 必需软件
- **Node.js 18+** - JavaScript 运行时
- **npm 8+** - 包管理器
- **MongoDB 6.0+** - 数据库（本地开发）
- **Git** - 版本控制

### 推荐工具
- **VS Code** - 代码编辑器
- **MongoDB Compass** - 数据库管理工具
- **Postman/Insomnia** - API 测试工具
- **GitHub Desktop** - Git 可视化工具（可选）

## 🚀 快速启动

### 1. 克隆项目

```bash
# 克隆仓库
git clone https://github.com/your-username/health-management.git
cd health-management

# 查看项目结构
ls -la
```

### 2. 安装依赖

```bash
# 安装前端依赖
cd client
npm install

# 安装后端依赖
cd ../server
npm install

# 返回项目根目录
cd ..
```

### 3. 环境配置

#### 后端环境变量
```bash
# 在 server 目录创建 .env 文件
cd server
cp .env.example .env
```

编辑 `.env` 文件：
```bash
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/health-management-dev
JWT_SECRET=your-dev-jwt-secret-change-this
CLIENT_URL=http://localhost:5173
```

#### 前端环境变量
```bash
# 在 client 目录创建 .env.local 文件
cd client
touch .env.local
```

编辑 `.env.local` 文件：
```bash
VITE_API_URL=http://localhost:3000/api/v1
```

### 4. 启动数据库

#### 使用本地 MongoDB
```bash
# macOS (使用 Homebrew)
brew services start mongodb-community

# Windows (服务方式)
net start MongoDB

# Linux (systemd)
sudo systemctl start mongod
```

#### 使用 Docker (推荐)
```bash
# 启动 MongoDB 容器
docker run -d \
  --name health-mongo \
  -p 27017:27017 \
  -v health-mongo-data:/data/db \
  mongo:6.0

# 查看容器状态
docker ps
```

### 5. 启动开发服务器

#### 方法一：分别启动
```bash
# 终端 1 - 启动后端
cd server
npm run dev

# 终端 2 - 启动前端
cd client
npm run dev
```

#### 方法二：同时启动（推荐）
```bash
# 在项目根目录
npm install -g concurrently

# 创建启动脚本 (package.json)
{
  "scripts": {
    "dev": "concurrently \"npm run dev --prefix server\" \"npm run dev --prefix client\"",
    "dev:server": "npm run dev --prefix server",
    "dev:client": "npm run dev --prefix client"
  }
}

# 启动所有服务
npm run dev
```

### 6. 验证安装

#### 访问应用
- **前端**: http://localhost:5173
- **后端 API**: http://localhost:3000/api/v1
- **健康检查**: http://localhost:3000/api/v1/health

#### 测试 API
```bash
# 测试健康检查端点
curl http://localhost:3000/api/v1/health

# 期望响应
{
  "success": true,
  "data": {
    "status": "ok",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "uptime": 123.45
  }
}
```

## 🛠 开发工具配置

### VS Code 扩展推荐

```json
// .vscode/extensions.json
{
  "recommendations": [
    "ms-vscode.vscode-typescript-next",
    "bradlc.vscode-tailwindcss",
    "esbenp.prettier-vscode",
    "ms-vscode.vscode-eslint",
    "mongodb.mongodb-vscode",
    "humao.rest-client"
  ]
}
```

### VS Code 设置

```json
// .vscode/settings.json
{
  "typescript.preferences.importModuleSpecifier": "relative",
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "files.associations": {
    "*.css": "tailwindcss"
  },
  "tailwindCSS.includeLanguages": {
    "typescript": "typescript",
    "typescriptreact": "typescriptreact"
  }
}
```

### Git Hooks 配置

```bash
# 安装 husky (在项目根目录)
npm install -D husky lint-staged

# 初始化 husky
npx husky-init

# 配置 pre-commit hook
echo "npx lint-staged" > .husky/pre-commit
```

## 📝 开发流程

### 1. 创建新功能分支

```bash
# 从 main 分支创建功能分支
git checkout main
git pull origin main
git checkout -b feature/user-registration

# 推送到远程
git push -u origin feature/user-registration
```

### 2. 开发和测试

```bash
# 运行测试
npm run test --prefix server  # 后端测试
npm run test --prefix client  # 前端测试

# 运行代码检查
npm run lint --prefix server
npm run lint --prefix client

# 构建检查
npm run build --prefix server
npm run build --prefix client
```

### 3. 提交代码

```bash
# 添加文件
git add .

# 提交 (会自动触发 pre-commit hooks)
git commit -m "feat: add user registration functionality"

# 推送
git push
```

### 4. 创建 Pull Request

1. 在 GitHub 上创建 PR
2. 等待 CI/CD 检查通过
3. 请求代码审查
4. 合并到 main 分支

## 🧪 测试指南

### 运行测试套件

```bash
# 后端测试
cd server
npm test                    # 运行所有测试
npm run test:watch          # 监听模式
npm run test:coverage       # 覆盖率报告

# 前端测试
cd client
npm test                    # 运行所有测试
npm run test:ui             # 可视化测试界面
npm run test:coverage       # 覆盖率报告
```

### 编写测试

#### 后端测试示例
```typescript
// server/__tests__/auth.test.ts
import request from 'supertest';
import { app } from '../src/app';

describe('Authentication', () => {
  test('POST /api/v1/auth/register', async () => {
    const userData = {
      email: 'test@example.com',
      password: 'Password123!',
    };

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send(userData);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });
});
```

#### 前端测试示例
```typescript
// client/src/__tests__/LoginForm.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { LoginForm } from '../components/LoginForm';

describe('LoginForm', () => {
  test('submits form with valid data', async () => {
    const onSubmit = jest.fn();
    render(<LoginForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'test@example.com' }
    });

    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(onSubmit).toHaveBeenCalled();
  });
});
```

## 🔧 故障排除

### 常见问题

#### 端口冲突
```bash
# 查找占用端口的进程
lsof -ti:3000  # 后端端口
lsof -ti:5173  # 前端端口

# 终止进程
kill -9 <PID>

# 或者修改端口配置
PORT=3001 npm run dev  # 后端
```

#### 数据库连接失败
```bash
# 检查 MongoDB 状态
brew services list | grep mongodb  # macOS
docker ps | grep mongo             # Docker

# 重启 MongoDB
brew services restart mongodb-community
docker restart health-mongo
```

#### 依赖安装问题
```bash
# 清除缓存
npm cache clean --force

# 删除 node_modules 重新安装
rm -rf node_modules package-lock.json
npm install
```

#### 环境变量问题
```bash
# 检查环境变量是否加载
node -e "console.log(process.env.NODE_ENV)"

# 确保 .env 文件存在且格式正确
cat server/.env
```

### 调试技巧

#### 后端调试
```json
// .vscode/launch.json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Server",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/server/src/server.ts",
      "env": {
        "NODE_ENV": "development"
      },
      "runtimeExecutable": "npm",
      "runtimeArgs": ["run", "dev"]
    }
  ]
}
```

#### 前端调试
```typescript
// 使用 React Developer Tools
// Chrome 扩展：React Developer Tools

// 使用 console 调试
console.log('Debug data:', data);

// 使用 debugger 断点
debugger;
```

## 📚 学习资源

### 项目相关文档
- [项目概述](./project-overview.md)
- [API 文档](./api/README.md)
- [前端架构](./frontend/README.md)
- [后端架构](./backend/README.md)

### 技术栈学习
- **React**: https://react.dev/
- **TypeScript**: https://www.typescriptlang.org/docs/
- **Tailwind CSS**: https://tailwindcss.com/docs
- **Express.js**: https://expressjs.com/
- **MongoDB**: https://docs.mongodb.com/
- **Mongoose**: https://mongoosejs.com/docs/

### 工具文档
- **Vite**: https://vitejs.dev/guide/
- **React Query**: https://tanstack.com/query/latest
- **React Hook Form**: https://react-hook-form.com/
- **Zod**: https://zod.dev/

## 🤝 贡献指南

### 代码规范
1. 遵循项目的 ESLint 和 Prettier 配置
2. 编写有意义的提交信息
3. 为新功能编写测试
4. 更新相关文档

### 提交信息格式
```
type(scope): description

feat: add user authentication
fix: resolve database connection issue
docs: update API documentation
test: add unit tests for user service
```

### 代码审查
- 确保代码通过所有测试
- 遵循项目架构和设计模式
- 添加适当的错误处理
- 确保代码可读性和可维护性

---

**🎉 恭喜！** 你已经成功设置了开发环境。现在可以开始开发健康管理系统了！

如果遇到问题，请查看[故障排除](#-故障排除)部分，或者在项目 Issues 中寻求帮助。