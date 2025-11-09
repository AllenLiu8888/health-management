# Deployment Rules

## Environment Management

### 1. Environment Variables
```bash
# Development (.env.local)
NODE_ENV=development
VITE_API_URL=http://localhost:3000/api

# Production (.env.production)
NODE_ENV=production
VITE_API_URL=https://api.yourdomain.com/api

# Backend (.env)
NODE_ENV=production
PORT=3000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=production-secret-key
CLIENT_URL=https://yourdomain.com
```

### 2. Environment Validation
```typescript
// config/env.validation.ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.string().regex(/^\d+$/).transform(Number),
  MONGODB_URI: z.string().url(),
  JWT_SECRET: z.string().min(32),
  CLIENT_URL: z.string().url(),
});

export const validateEnv = () => {
  const parsed = envSchema.safeParse(process.env);
  
  if (!parsed.success) {
    console.error('❌ Invalid environment variables:', parsed.error.flatten());
    process.exit(1);
  }
  
  return parsed.data;
};
```

## Build Process

### 1. Frontend Build
```json
// client/package.json
{
  "scripts": {
    "build": "tsc && vite build",
    "build:analyze": "vite build --mode analyze",
    "preview": "vite preview"
  }
}
```

### 2. Backend Build
```json
// server/package.json
{
  "scripts": {
    "build": "tsc",
    "start": "node dist/server.js",
    "start:prod": "NODE_ENV=production node dist/server.js"
  }
}
```

### 3. Pre-deployment Checks
```bash
#!/bin/bash
# deploy-check.sh

echo "🔍 Running deployment checks..."

# Frontend checks
cd client
npm run build || exit 1
npm run test:ci || exit 1
npm audit --production || exit 1

# Backend checks
cd ../server
npm run build || exit 1
npm run test:ci || exit 1
npm audit --production || exit 1

echo "✅ All checks passed!"
```

## Deployment Platforms

### Frontend (Vercel)

#### vercel.json
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ],
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "no-cache, no-store, must-revalidate"
        }
      ]
    },
    {
      "source": "/assets/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "max-age=31536000, immutable"
        }
      ]
    }
  ]
}
```

### Backend (Railway/Heroku)

#### Railway Configuration
```toml
# railway.toml
[build]
builder = "nixpacks"
buildCommand = "npm ci && npm run build"

[deploy]
startCommand = "npm start"
healthcheckPath = "/health"
healthcheckTimeout = 300
restartPolicyType = "on_failure"
restartPolicyMaxRetries = 10
```

#### Heroku Procfile
```
web: node dist/server.js
release: npm run migrate
```

### Database (MongoDB Atlas)

#### Connection Best Practices
```typescript
// Retry logic for production
const connectDB = async () => {
  const maxRetries = 5;
  let retries = 0;
  
  while (retries < maxRetries) {
    try {
      await mongoose.connect(process.env.MONGODB_URI!, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });
      
      console.log('✅ MongoDB connected');
      break;
    } catch (error) {
      retries++;
      console.error(`MongoDB connection attempt ${retries} failed:`, error);
      
      if (retries === maxRetries) {
        console.error('❌ Could not connect to MongoDB');
        process.exit(1);
      }
      
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
};
```

## CI/CD Pipeline

### GitHub Actions
```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          
      - name: Install dependencies
        run: |
          npm ci --prefix client
          npm ci --prefix server
          
      - name: Run tests
        run: |
          npm run test:ci --prefix client
          npm run test:ci --prefix server
          
      - name: Build
        run: |
          npm run build --prefix client
          npm run build --prefix server

  deploy-frontend:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'

  deploy-backend:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Railway
        run: |
          npm install -g @railway/cli
          railway up --service backend
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
```

## Monitoring & Logging

### 1. Health Checks
```typescript
// routes/health.routes.ts
router.get('/health', async (req, res) => {
  const healthcheck = {
    uptime: process.uptime(),
    message: 'OK',
    timestamp: Date.now(),
    checks: {
      database: 'unknown',
      memory: process.memoryUsage(),
    }
  };

  try {
    // Check database
    await mongoose.connection.db.admin().ping();
    healthcheck.checks.database = 'healthy';
    res.status(200).json(healthcheck);
  } catch (error) {
    healthcheck.checks.database = 'unhealthy';
    healthcheck.message = 'Database connection failed';
    res.status(503).json(healthcheck);
  }
});
```

### 2. Error Tracking (Sentry)
```typescript
// Frontend
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: process.env.VITE_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
  enabled: process.env.NODE_ENV === 'production',
});

// Backend
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
});

app.use(Sentry.Handlers.requestHandler());
app.use(Sentry.Handlers.errorHandler());
```

### 3. Performance Monitoring
```typescript
// APM with New Relic or DataDog
import newrelic from 'newrelic';

// Track custom metrics
newrelic.recordMetric('Custom/UserRegistration', 1);
newrelic.recordMetric('Custom/DatabaseQuery/Time', responseTime);
```

## Security in Production

### 1. SSL/TLS
- Always use HTTPS in production
- Implement HSTS headers
- Use SSL certificates from Let's Encrypt or similar

### 2. Secrets Management
```bash
# Use secret management services
- Vercel Secrets
- Railway Variables
- GitHub Secrets
- AWS Secrets Manager
- HashiCorp Vault
```

### 3. Database Security
```typescript
// IP Whitelisting in MongoDB Atlas
// Only allow connections from:
// - Your backend server IPs
// - CI/CD pipeline IPs
// - Development IPs (if needed)

// Connection string with all options
const MONGODB_URI = `mongodb+srv://user:pass@cluster.mongodb.net/db?
  retryWrites=true&
  w=majority&
  maxPoolSize=50&
  wtimeoutMS=2500&
  ssl=true&
  authSource=admin`;
```

## Rollback Strategy

### 1. Version Tagging
```bash
# Tag releases
git tag -a v1.0.0 -m "Release version 1.0.0"
git push origin v1.0.0
```

### 2. Database Migrations
```typescript
// migrations/001-add-user-field.ts
export const up = async () => {
  await User.updateMany({}, { $set: { newField: 'default' } });
};

export const down = async () => {
  await User.updateMany({}, { $unset: { newField: 1 } });
};
```

### 3. Rollback Procedure
1. Identify the issue
2. Revert to previous deployment
3. Restore database if needed
4. Notify team and users
5. Fix and redeploy

## Performance Optimization

### 1. Frontend Optimization
```typescript
// Lazy loading
const Dashboard = lazy(() => import('./pages/Dashboard'));

// Code splitting
const routes = [
  {
    path: '/dashboard',
    element: (
      <Suspense fallback={<Loading />}>
        <Dashboard />
      </Suspense>
    ),
  },
];

// Asset optimization
// vite.config.ts
export default {
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
        },
      },
    },
  },
};
```

### 2. Backend Optimization
```typescript
// Enable compression
app.use(compression());

// Cache static assets
app.use(express.static('public', {
  maxAge: '1y',
  etag: false,
}));

// Database indexing
weightSchema.index({ userId: 1, date: -1 });

// Query optimization
const data = await Weight
  .find({ userId })
  .select('weight date')
  .sort({ date: -1 })
  .limit(30)
  .lean()
  .cache(60); // Cache for 60 seconds
```

## Deployment Checklist

### Pre-deployment
- [ ] All tests passing
- [ ] No console.logs in production code
- [ ] Environment variables set
- [ ] Database migrations ready
- [ ] Security audit passed
- [ ] Performance testing done

### During Deployment
- [ ] Monitor error rates
- [ ] Check application logs
- [ ] Verify health endpoints
- [ ] Test critical paths

### Post-deployment
- [ ] Smoke tests passed
- [ ] Monitor metrics for 30 minutes
- [ ] Update documentation
- [ ] Notify team of deployment
- [ ] Create release notes

---

**Remember: Always deploy to staging first, test thoroughly, then deploy to production!**