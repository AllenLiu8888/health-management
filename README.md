# 健康管理系统 (Health Management System)

一个现代化的健康数据追踪和可视化 Web 应用，帮助用户记录体重、围度、训练和作息数据，并通过直观的图表展示健康趋势。

## 🎯 功能特点

- **体重追踪**：记录每日体重变化，查看趋势曲线
- **围度管理**：追踪身体各部位围度（胸围、腰围、臂围、腿围等）
- **训练记录**：记录每日训练内容（动作、组数、次数、重量）
- **作息分析**：记录睡眠时间和精力状态
- **数据可视化**：折线图、雷达图、热力图多维度展示数据
- **分享功能**：生成只读链接，分享你的健身成果

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- MongoDB >= 5.0
- npm >= 8.0.0

### 安装步骤

1. 克隆项目
```bash
git clone https://github.com/your-username/health-management.git
cd health-management
```

2. 安装依赖

前端：
```bash
cd client
npm install
```

后端：
```bash
cd ../server
npm install
```

3. 配置环境变量

在 `server` 目录创建 `.env` 文件：
```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/health-management
JWT_SECRET=your-secret-key-here
CLIENT_URL=http://localhost:5173
```

在 `client` 目录创建 `.env.local` 文件：
```env
VITE_API_URL=http://localhost:3000/api
```

4. 启动应用

启动后端：
```bash
cd server
npm run dev
```

启动前端：
```bash
cd client
npm run dev
```

访问 http://localhost:5173 即可使用应用。

## 📊 数据模型

### 用户 (User)
- 邮箱、密码（加密存储）
- 基础信息（昵称、性别、年龄）

### 体重记录 (Weight)
- 日期（每日唯一）
- 体重值（kg）

### 围度记录 (Measurements)
- 日期（每日唯一）
- 各部位围度值（cm）

### 训练记录 (Training)
- 日期（允许多条）
- 动作名称、组数、次数、重量

### 作息记录 (Sleep)
- 日期（每日唯一）
- 睡觉时间、起床时间、睡眠时长、精力评分

## 🛠️ 技术栈

### 前端
- **React 18** - UI 框架
- **Vite** - 构建工具
- **Tailwind CSS** - 样式框架
- **React Router** - 路由管理
- **React Query** - 服务端状态管理
- **Recharts** - 数据可视化
- **React Hook Form + Zod** - 表单处理与验证

### 后端
- **Node.js + Express** - 服务端框架
- **MongoDB + Mongoose** - 数据库
- **JWT** - 身份认证
- **bcrypt** - 密码加密
- **Helmet** - 安全中间件
- **Express Rate Limit** - 请求限流

## 📁 项目结构

```
health-management/
├── client/                # 前端应用
│   ├── src/
│   │   ├── components/   # 通用组件
│   │   ├── pages/       # 页面组件
│   │   ├── hooks/       # 自定义 Hooks
│   │   ├── services/    # API 服务
│   │   ├── utils/       # 工具函数
│   │   └── types/       # TypeScript 类型
│   └── package.json
│
├── server/               # 后端应用
│   ├── src/
│   │   ├── models/      # 数据模型
│   │   ├── routes/      # API 路由
│   │   ├── controllers/ # 控制器
│   │   ├── middleware/  # 中间件
│   │   └── config/      # 配置文件
│   └── package.json
│
└── README.md
```

## 🔒 安全性

- 密码使用 bcrypt 加密存储
- JWT Token 用于身份验证
- API 请求限流保护
- 输入数据验证与消毒
- CORS 策略配置
- MongoDB 注入防护

## 📱 界面预览

### 首页仪表板
- 展示近期健康数据概览
- 快速数据录入入口
- 趋势图表预览

### 数据记录页
- 体重/围度/训练/作息数据录入
- 历史记录查看与编辑
- 数据导入导出

### 可视化分析页
- 多维度数据图表
- 时间范围筛选
- 数据对比分析

### 分享页面
- 生成只读分享链接
- 设置分享有效期
- 选择分享数据范围

## 🚢 部署指南

### 前端部署（Vercel）

1. Fork 本项目到你的 GitHub
2. 在 Vercel 导入项目
3. 配置环境变量
4. 部署

### 后端部署（Railway/Heroku）

1. 创建应用实例
2. 配置环境变量
3. 连接 MongoDB Atlas
4. 部署

### 数据库（MongoDB Atlas）

1. 创建免费集群
2. 设置数据库用户
3. 配置网络访问
4. 获取连接字符串

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件

## 📧 联系方式

如有问题或建议，请通过以下方式联系：

- 提交 [Issue](https://github.com/your-username/health-management/issues)
- 发送邮件至 your-email@example.com

---

⭐ 如果这个项目对你有帮助，请给个 Star！