# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## ⚠️ MANDATORY: CODING RULES

**BEFORE GENERATING ANY CODE, YOU MUST READ AND FOLLOW ALL RULES IN THE `/rules` DIRECTORY:**

1. **`/rules/00-MANDATORY-README.md`** - Overview and critical requirements
2. **`/rules/01-general-principles.md`** - SOLID, DRY, KISS principles
3. **`/rules/02-frontend-rules.md`** - React/TypeScript specific rules
4. **`/rules/03-backend-rules.md`** - Node.js/Express specific rules
5. **`/rules/04-security-rules.md`** - Security best practices (HIGHEST PRIORITY)
6. **`/rules/05-deployment-rules.md`** - Deployment guidelines

**These rules are NON-NEGOTIABLE. All AI coding assistants (Claude Code, Cursor, Copilot, etc.) MUST follow these rules.**

## Project Overview

健康管理 Web 应用 - 帮助用户记录并可视化健康数据（体重、围度、训练、作息），支持生成分享链接查看趋势。

## Tech Stack

### Frontend
- React 18 + Vite
- Tailwind CSS (UI styling)
- React Router (routing)
- React Query (server state)
- Recharts (data visualization)
- Zod (validation)
- React Hook Form (forms)

### Backend
- Node.js + Express
- MongoDB + Mongoose (database)
- JWT (authentication)
- bcrypt (password hashing)
- helmet (security)
- cors (cross-origin)
- morgan (logging)
- express-rate-limit (rate limiting)
- zod (validation)

### Deployment
- Frontend: Vercel
- Backend: Railway/Heroku
- Database: MongoDB Atlas

## Project Structure

```
health-management/
├── client/                 # Frontend (React + Vite)
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/        # Page components
│   │   ├── hooks/        # Custom hooks
│   │   ├── services/     # API services
│   │   ├── utils/        # Utilities
│   │   ├── types/        # TypeScript types
│   │   └── styles/       # Global styles
│   ├── package.json
│   └── vite.config.ts
│
├── server/                # Backend (Node.js + Express)
│   ├── src/
│   │   ├── models/       # Mongoose models
│   │   ├── routes/       # API routes
│   │   ├── controllers/  # Route controllers
│   │   ├── middleware/   # Custom middleware
│   │   ├── utils/        # Utilities
│   │   └── config/       # Configuration
│   ├── package.json
│   └── server.js
│
└── shared/               # Shared types/utils
    └── types/

```

## Development Commands

### Frontend
```bash
cd client
npm install          # Install dependencies
npm run dev         # Start dev server (port 5173)
npm run build       # Build for production
npm run lint        # Run ESLint
npm run preview     # Preview production build
```

### Backend
```bash
cd server
npm install          # Install dependencies
npm run dev         # Start dev server with nodemon (port 3000)
npm start           # Start production server
npm run lint        # Run ESLint
npm test            # Run tests
```

## API Endpoints

### Authentication
- POST /api/auth/register - User registration
- POST /api/auth/login - User login
- GET /api/auth/profile - Get user profile (protected)

### Health Data
- GET /api/health/weight - Get weight records
- POST /api/health/weight - Add/update daily weight
- GET /api/health/measurements - Get body measurements
- POST /api/health/measurements - Add/update daily measurements
- GET /api/health/training - Get training records
- POST /api/health/training - Add training session
- GET /api/health/sleep - Get sleep records
- POST /api/health/sleep - Add/update daily sleep

### Sharing
- POST /api/share/generate - Generate share link
- GET /api/share/:shareId - Get shared data (public)

## Business Rules

1. **Data Constraints**:
   - 体重记录：每日仅一条（覆盖更新）
   - 围度记录：每日仅一条（覆盖更新）
   - 作息记录：每日仅一条（覆盖更新）
   - 训练记录：每日允许多条（追加模式）

2. **User Permissions**:
   - 注册用户：可进行所有 CRUD 操作
   - 分享页面：只读，无需登录即可查看

3. **Data Validation**:
   - 所有输入必须通过 Zod schema 验证
   - 日期格式统一为 ISO 8601
   - 数值范围需符合实际（如体重 30-300kg）

## Error Handling

统一错误响应格式：
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error description"
  }
}
```

## Security Considerations

- JWT tokens expire in 7 days
- Passwords hashed with bcrypt (10 rounds)
- Rate limiting: 100 requests per 15 minutes
- CORS configured for production domains
- Input sanitization on all endpoints
- MongoDB injection protection via Mongoose

## Testing Strategy

- Unit tests for utilities and helpers
- Integration tests for API endpoints
- E2E tests for critical user flows
- Test coverage target: 80%

## 📚 Documentation Structure

**IMPORTANT: For comprehensive project understanding, refer to the `/docs` directory:**

### Core Documentation
- **[Project Overview](./docs/project-overview.md)** - Business requirements and user stories
- **[Architecture Design](./docs/architecture.md)** - System architecture and design decisions
- **[Getting Started](./docs/getting-started.md)** - Development setup and first steps

### Technical Documentation
- **[API Documentation](./docs/api/README.md)** - Complete API reference and examples
- **[Frontend Architecture](./docs/frontend/README.md)** - React components and state management
- **[Backend Architecture](./docs/backend/README.md)** - Node.js services and middleware
- **[Database Design](./docs/database/README.md)** - MongoDB schemas and optimization

### Operations
- **[Deployment Guide](./docs/deployment/README.md)** - Production deployment and CI/CD
- **[Monitoring Setup](./docs/deployment/monitoring.md)** - Logging and performance monitoring

### AI Tools Integration
The documentation is structured to be easily consumed by AI coding tools:
- **Claude Code**: References this file and `/docs` directory
- **Cursor**: Uses `.cursorrules` with documentation links
- **GitHub Copilot**: Uses `.github/copilot-instructions.md` with doc references

## Deployment Checklist

**📋 For detailed deployment instructions, see [Deployment Guide](./docs/deployment/README.md)**

### Quick Checklist
1. Set environment variables
2. Configure MongoDB Atlas connection  
3. Update CORS origins for production
4. Enable HTTPS
5. Set up monitoring and logging
6. Configure rate limiting for production