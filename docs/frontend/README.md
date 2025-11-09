# 前端架构文档

## 🎯 架构概述

健康管理系统前端采用现代化的 React 技术栈，基于组件化和模块化设计原则，提供响应式、高性能的用户体验。

## 🏗 技术栈

### 核心框架
- **React 18**: 采用最新的并发特性和 Hooks API
- **TypeScript**: 提供类型安全和更好的开发体验
- **Vite**: 快速的构建工具和开发服务器

### 状态管理
- **React Query**: 服务端状态管理，数据缓存和同步
- **React Hook Form**: 表单状态管理
- **React Context**: 全局状态管理（用户认证等）

### 样式方案
- **Tailwind CSS**: 原子化 CSS 框架
- **CSS Modules**: 组件级样式隔离
- **Responsive Design**: 移动端优先的响应式设计

### 路由和导航
- **React Router v6**: 声明式路由管理
- **代码分割**: 基于路由的懒加载

### 数据可视化
- **Recharts**: React 图表库，支持多种图表类型
- **自定义图表组件**: 针对健康数据优化的图表

### 工具库
- **Axios**: HTTP 客户端
- **date-fns**: 日期处理
- **Zod**: 数据验证
- **clsx**: 条件样式类组合

## 📁 项目结构

```
client/
├── public/                      # 静态资源
├── src/
│   ├── components/             # 可复用组件
│   │   ├── ui/                # 基础 UI 组件
│   │   │   ├── Button/
│   │   │   ├── Input/
│   │   │   ├── Modal/
│   │   │   ├── Loading/
│   │   │   └── ...
│   │   ├── features/          # 功能组件
│   │   │   ├── WeightChart/
│   │   │   ├── MeasurementRadar/
│   │   │   ├── TrainingLog/
│   │   │   └── SleepHeatmap/
│   │   └── layout/            # 布局组件
│   │       ├── Header/
│   │       ├── Sidebar/
│   │       └── MainLayout/
│   ├── pages/                 # 页面组件
│   │   ├── Auth/
│   │   │   ├── LoginPage.tsx
│   │   │   └── RegisterPage.tsx
│   │   ├── Dashboard/
│   │   │   └── DashboardPage.tsx
│   │   ├── HealthData/
│   │   │   ├── WeightPage.tsx
│   │   │   ├── MeasurementsPage.tsx
│   │   │   ├── TrainingPage.tsx
│   │   │   └── SleepPage.tsx
│   │   └── Shared/
│   │       └── SharePage.tsx
│   ├── hooks/                 # 自定义 Hooks
│   │   ├── useAuth.ts
│   │   ├── useHealthData.ts
│   │   ├── useLocalStorage.ts
│   │   └── useDebounce.ts
│   ├── services/              # API 服务
│   │   ├── api/
│   │   │   ├── auth.service.ts
│   │   │   ├── health.service.ts
│   │   │   └── user.service.ts
│   │   ├── http/
│   │   │   ├── client.ts
│   │   │   └── interceptors.ts
│   │   └── queries/
│   │       ├── auth.queries.ts
│   │       └── health.queries.ts
│   ├── stores/                # 状态管理
│   │   ├── auth/
│   │   │   ├── AuthContext.tsx
│   │   │   └── AuthProvider.tsx
│   │   └── theme/
│   │       └── ThemeProvider.tsx
│   ├── types/                 # TypeScript 类型定义
│   │   ├── api.types.ts
│   │   ├── health.types.ts
│   │   ├── user.types.ts
│   │   └── common.types.ts
│   ├── utils/                 # 工具函数
│   │   ├── format.ts
│   │   ├── validation.ts
│   │   ├── constants.ts
│   │   └── helpers.ts
│   ├── styles/                # 全局样式
│   │   ├── globals.css
│   │   └── components.css
│   ├── App.tsx                # 应用根组件
│   ├── main.tsx               # 应用入口
│   └── index.css              # Tailwind CSS 入口
├── index.html                 # HTML 模板
├── package.json
├── vite.config.ts            # Vite 配置
├── tailwind.config.js        # Tailwind 配置
└── tsconfig.json             # TypeScript 配置
```

## 🧩 组件设计原则

### 1. 组件分类

#### UI 组件 (`components/ui/`)
- **无状态**: 纯展示组件，不包含业务逻辑
- **可复用**: 在多个页面中使用
- **可配置**: 通过 props 控制外观和行为

```typescript
// components/ui/Button/Button.tsx
interface ButtonProps {
  variant: 'primary' | 'secondary' | 'outline';
  size: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant,
  size,
  disabled,
  loading,
  onClick,
  children,
}) => {
  // 组件实现
};
```

#### 功能组件 (`components/features/`)
- **有状态**: 包含特定的业务逻辑
- **专用**: 针对特定功能设计
- **组合式**: 由多个 UI 组件组合而成

```typescript
// components/features/WeightChart/WeightChart.tsx
interface WeightChartProps {
  data: WeightRecord[];
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
}

export const WeightChart: React.FC<WeightChartProps> = ({
  data,
  timeRange,
  onTimeRangeChange,
}) => {
  // 图表逻辑和渲染
};
```

#### 页面组件 (`pages/`)
- **容器组件**: 组织页面布局和数据流
- **路由组件**: 对应具体的页面路由
- **数据获取**: 负责数据获取和状态管理

### 2. 组件命名规范

- **文件名**: PascalCase (`WeightChart.tsx`)
- **组件名**: 与文件名一致
- **Props 接口**: 组件名 + Props (`WeightChartProps`)
- **样式类**: kebab-case + BEM (`weight-chart__header`)

### 3. 组件结构模板

```typescript
import React, { useState, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ComponentProps } from './types';
import './ComponentName.css';

interface Props extends ComponentProps {
  // 组件特有的 props
}

export const ComponentName: React.FC<Props> = ({
  prop1,
  prop2,
  ...props
}) => {
  // 1. Hooks (useState, useEffect, 自定义hooks)
  const [state, setState] = useState();
  
  // 2. 数据获取 (React Query)
  const { data, isLoading, error } = useQuery();
  
  // 3. 计算值 (useMemo)
  const computedValue = useMemo(() => {
    return expensiveCalculation(data);
  }, [data]);
  
  // 4. 事件处理器 (useCallback)
  const handleAction = useCallback(() => {
    // 处理逻辑
  }, [dependency]);
  
  // 5. 渲染条件 (早期返回)
  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorMessage error={error} />;
  if (!data) return <EmptyState />;
  
  // 6. 主要渲染
  return (
    <div className="component-name">
      <header className="component-name__header">
        <h2>{title}</h2>
      </header>
      
      <main className="component-name__content">
        {/* 组件内容 */}
      </main>
      
      <footer className="component-name__footer">
        {/* 操作按钮等 */}
      </footer>
    </div>
  );
};

// 默认导出
export default ComponentName;
```

## 🔄 状态管理策略

### 1. 状态分类

#### 本地状态 (useState)
- 组件内部状态
- UI 交互状态 (展开/收起、选中状态等)
- 临时计算状态

```typescript
const [isOpen, setIsOpen] = useState(false);
const [selectedTab, setSelectedTab] = useState('weight');
```

#### 表单状态 (React Hook Form)
- 表单输入值
- 验证状态
- 提交状态

```typescript
const { 
  register, 
  handleSubmit, 
  formState: { errors, isSubmitting }
} = useForm<FormData>({
  resolver: zodResolver(schema)
});
```

#### 服务端状态 (React Query)
- API 数据缓存
- 请求状态管理
- 数据同步

```typescript
const {
  data: weightRecords,
  isLoading,
  error,
  refetch
} = useQuery({
  queryKey: ['weight', userId, timeRange],
  queryFn: () => healthApi.getWeightRecords(userId, timeRange),
  staleTime: 5 * 60 * 1000, // 5 minutes
});
```

#### 全局状态 (Context API)
- 用户认证信息
- 主题设置
- 应用级别的配置

```typescript
// stores/auth/AuthContext.tsx
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
```

### 2. 数据流设计

```
User Action → Component Handler → API Call → React Query → Component Update
     ↑                                                            ↓
   UI Event ←── Component Re-render ←── State Update ←── Cache Update
```

## 🎨 样式系统

### 1. Tailwind CSS 配置

```javascript
// tailwind.config.js
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          900: '#1e3a8a',
        },
        gray: {
          50: '#f9fafb',
          900: '#111827',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      }
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
  ],
}
```

### 2. 样式组织

#### 全局样式 (`styles/globals.css`)
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    @apply font-sans text-gray-900 bg-gray-50;
  }
  
  h1, h2, h3, h4, h5, h6 {
    @apply font-semibold leading-tight;
  }
}

@layer components {
  .btn-primary {
    @apply bg-primary-500 text-white px-4 py-2 rounded-md hover:bg-primary-600 disabled:opacity-50;
  }
  
  .card {
    @apply bg-white rounded-lg shadow-md p-6;
  }
}
```

#### 组件样式 (CSS Modules)
```css
/* components/WeightChart/WeightChart.module.css */
.container {
  @apply bg-white rounded-lg shadow-md p-6;
}

.header {
  @apply flex items-center justify-between mb-4;
}

.title {
  @apply text-xl font-semibold text-gray-900;
}

.chart {
  @apply w-full h-80;
}
```

### 3. 响应式设计

```typescript
// 使用 Tailwind 的响应式类
<div className="
  w-full 
  md:w-1/2 
  lg:w-1/3 
  xl:w-1/4
  p-4 
  md:p-6
">
  <h2 className="
    text-lg 
    md:text-xl 
    lg:text-2xl 
    font-semibold
  ">
    标题
  </h2>
</div>
```

## 🛣 路由设计

### 1. 路由结构

```typescript
// App.tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* 公开路由 */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/shared/:shareId" element={<SharedPage />} />
        
        {/* 受保护的路由 */}
        <Route path="/" element={<ProtectedRoute />}>
          <Route index element={<DashboardPage />} />
          <Route path="weight" element={<WeightPage />} />
          <Route path="measurements" element={<MeasurementsPage />} />
          <Route path="training" element={<TrainingPage />} />
          <Route path="sleep" element={<SleepPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
        
        {/* 404 页面 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
};
```

### 2. 路由守卫

```typescript
// components/ProtectedRoute.tsx
const ProtectedRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  
  if (isLoading) {
    return <LoadingSpinner />;
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  return <Outlet />;
};
```

### 3. 代码分割

```typescript
// 懒加载页面组件
import { lazy, Suspense } from 'react';

const DashboardPage = lazy(() => import('../pages/Dashboard/DashboardPage'));
const WeightPage = lazy(() => import('../pages/HealthData/WeightPage'));

// 在路由中使用 Suspense
<Route 
  path="/" 
  element={
    <Suspense fallback={<PageLoadingSpinner />}>
      <DashboardPage />
    </Suspense>
  } 
/>
```

## 📊 数据可视化

### 1. 图表组件设计

```typescript
// components/features/WeightChart/WeightChart.tsx
interface WeightChartProps {
  data: WeightRecord[];
  timeRange: '7d' | '30d' | '90d' | 'custom';
  showTrend?: boolean;
  height?: number;
}

export const WeightChart: React.FC<WeightChartProps> = ({
  data,
  timeRange,
  showTrend = true,
  height = 300
}) => {
  const chartData = useMemo(() => {
    return data.map(record => ({
      date: format(new Date(record.date), 'MM/dd'),
      weight: record.weight,
      trend: calculateTrend(record, data)
    }));
  }, [data]);
  
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={chartData}>
        <XAxis dataKey="date" />
        <YAxis domain={['dataMin - 2', 'dataMax + 2']} />
        <Tooltip formatter={(value) => [`${value} kg`, '体重']} />
        <Line 
          type="monotone" 
          dataKey="weight" 
          stroke="#3b82f6" 
          strokeWidth={2}
          dot={{ fill: '#3b82f6', strokeWidth: 2 }}
        />
        {showTrend && (
          <Line 
            type="linear" 
            dataKey="trend" 
            stroke="#ef4444" 
            strokeDasharray="5 5"
          />
        )}
      </LineChart>
    </ResponsiveContainer>
  );
};
```

### 2. 图表类型

- **折线图**: 体重变化趋势
- **雷达图**: 多维围度对比
- **柱状图**: 训练量统计
- **热力图**: 作息规律分析
- **面积图**: 数据范围展示

## 🧪 测试策略

### 1. 测试分层

#### 单元测试
- 工具函数测试
- Hook 测试
- 组件逻辑测试

```typescript
// utils/__tests__/format.test.ts
import { formatWeight, formatDate } from '../format';

describe('format utilities', () => {
  test('formatWeight should format weight correctly', () => {
    expect(formatWeight(75.5)).toBe('75.5 kg');
    expect(formatWeight(165.3, 'lb')).toBe('165.3 lb');
  });
});
```

#### 组件测试
- 渲染测试
- 用户交互测试
- Props 测试

```typescript
// components/__tests__/WeightChart.test.tsx
import { render, screen } from '@testing-library/react';
import { WeightChart } from '../WeightChart';

const mockData = [
  { date: '2024-01-01', weight: 75.0 },
  { date: '2024-01-02', weight: 74.8 },
];

describe('WeightChart', () => {
  test('renders chart with data', () => {
    render(<WeightChart data={mockData} timeRange="7d" />);
    expect(screen.getByRole('img')).toBeInTheDocument();
  });
});
```

#### 集成测试
- 页面流程测试
- API 集成测试
- 路由测试

### 2. 测试配置

```typescript
// vite.config.ts
export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
  },
});
```

---

**📋 相关文档**
- [组件设计规范](./components.md)
- [状态管理策略](./state-management.md)
- [UI 设计系统](./ui-design-system.md)