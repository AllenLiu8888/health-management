# Frontend Development Rules (React + TypeScript)

## Component Architecture

### 1. Component Structure
```typescript
// ✅ CORRECT component structure
// UserProfile.tsx
import React, { useState, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { UserService } from '@/services/user.service';
import type { User } from '@/types';

interface UserProfileProps {
  userId: string;
  onUpdate?: (user: User) => void;
}

export const UserProfile: React.FC<UserProfileProps> = ({ userId, onUpdate }) => {
  // 1. Hooks first
  const [isEditing, setIsEditing] = useState(false);
  
  // 2. Data fetching
  const { data: user, isLoading } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => UserService.getUser(userId),
  });
  
  // 3. Computed values
  const displayName = useMemo(() => {
    return user?.nickname || user?.email?.split('@')[0] || 'User';
  }, [user]);
  
  // 4. Handlers
  const handleEdit = useCallback(() => {
    setIsEditing(true);
  }, []);
  
  // 5. Early returns
  if (isLoading) return <LoadingSpinner />;
  if (!user) return <EmptyState />;
  
  // 6. Main render
  return (
    <div className="user-profile">
      {/* Component JSX */}
    </div>
  );
};
```

### 2. Component Rules

1. **One component per file**
2. **Max 150 lines per component (prefer < 100)**
3. **Extract complex logic to custom hooks**
4. **Use TypeScript for all components**
5. **Always define prop types with interfaces**

### 3. Component Categories

```typescript
// 📁 src/components/ui/        - Reusable UI components
export const Button: React.FC<ButtonProps> = () => { /* ... */ };

// 📁 src/components/features/  - Feature-specific components
export const WeightChart: React.FC<WeightChartProps> = () => { /* ... */ };

// 📁 src/pages/                - Page components
export const DashboardPage: React.FC = () => { /* ... */ };

// 📁 src/layouts/              - Layout components
export const MainLayout: React.FC<LayoutProps> = () => { /* ... */ };
```

## State Management Rules

### 1. State Hierarchy
```typescript
// 1. Local state - useState for component-specific state
const [isOpen, setIsOpen] = useState(false);

// 2. Form state - React Hook Form for forms
const { register, handleSubmit } = useForm<FormData>();

// 3. Server state - React Query for API data
const { data, isLoading } = useQuery(['key'], fetchFn);

// 4. Global state - Context API for app-wide state
const { user, setUser } = useAuthContext();
```

### 2. State Rules
- **Never mutate state directly**
- **Keep state as close to usage as possible**
- **Lift state only when necessary**
- **Use proper state update patterns**

```typescript
// ❌ BAD: Direct mutation
state.items.push(newItem);
setState(state);

// ✅ GOOD: Immutable update
setState(prev => ({
  ...prev,
  items: [...prev.items, newItem]
}));
```

## React Query Rules

### 1. Query Keys
```typescript
// Use consistent, hierarchical query keys
const queryKeys = {
  all: ['health-data'] as const,
  weights: () => [...queryKeys.all, 'weights'] as const,
  weight: (id: string) => [...queryKeys.weights(), id] as const,
  measurements: () => [...queryKeys.all, 'measurements'] as const,
  measurement: (date: string) => [...queryKeys.measurements(), date] as const,
};
```

### 2. Mutations
```typescript
// Always handle success, error, and loading states
const mutation = useMutation({
  mutationFn: (data: WeightData) => WeightService.update(data),
  onSuccess: (data) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.weights() });
    toast.success('Weight updated successfully');
  },
  onError: (error) => {
    toast.error('Failed to update weight');
    console.error('Weight update error:', error);
  },
});
```

## Form Handling Rules

### 1. React Hook Form + Zod
```typescript
// Define schema
const schema = z.object({
  weight: z.number()
    .min(30, 'Weight must be at least 30kg')
    .max(300, 'Weight must be less than 300kg'),
  date: z.date(),
});

type FormData = z.infer<typeof schema>;

// Use in component
const {
  register,
  handleSubmit,
  formState: { errors, isSubmitting },
} = useForm<FormData>({
  resolver: zodResolver(schema),
  defaultValues: {
    weight: 70,
    date: new Date(),
  },
});
```

### 2. Form Rules
- **Always validate on both client and server**
- **Show loading states during submission**
- **Display clear error messages**
- **Disable submit button while submitting**
- **Reset form only after successful submission**

## Styling Rules (Tailwind CSS)

### 1. Class Organization
```tsx
// Order: layout → spacing → sizing → appearance → state
<div className="
  flex flex-col items-center justify-between
  p-4 mt-2 mb-4
  w-full max-w-md h-64
  bg-white rounded-lg shadow-md
  hover:shadow-lg transition-shadow
">
```

### 2. Responsive Design
```tsx
// Mobile-first approach
<div className="
  w-full
  md:w-1/2
  lg:w-1/3
  xl:w-1/4
">
```

### 3. Custom Components
```tsx
// Use cn() utility for conditional classes
import { cn } from '@/utils/cn';

<button
  className={cn(
    'px-4 py-2 rounded-md font-medium',
    'bg-blue-500 text-white',
    'hover:bg-blue-600 active:bg-blue-700',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    className // Allow prop overrides
  )}
  disabled={isLoading}
>
```

## Performance Rules

### 1. Memoization
```typescript
// Memoize expensive computations
const expensiveValue = useMemo(() => {
  return calculateComplexValue(data);
}, [data]);

// Memoize callbacks passed to children
const handleClick = useCallback((id: string) => {
  // handle click
}, [dependency]);

// Memoize components when necessary
const MemoizedComponent = React.memo(ExpensiveComponent);
```

### 2. Code Splitting
```typescript
// Lazy load heavy components
const ChartComponent = lazy(() => import('./ChartComponent'));

// Use Suspense
<Suspense fallback={<LoadingSpinner />}>
  <ChartComponent />
</Suspense>
```

### 3. Image Optimization
```tsx
// Use next/image or lazy loading
<img
  src={imageSrc}
  alt={imageAlt}
  loading="lazy"
  className="w-full h-auto"
/>
```

## Testing Rules

### 1. Component Testing
```typescript
// Test user interactions and outcomes
describe('UserProfile', () => {
  it('should display user information', async () => {
    render(<UserProfile userId="123" />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });
  });
  
  it('should handle edit mode', async () => {
    const { getByRole } = render(<UserProfile userId="123" />);
    
    const editButton = getByRole('button', { name: /edit/i });
    await userEvent.click(editButton);
    
    expect(getByRole('form')).toBeInTheDocument();
  });
});
```

## Accessibility Rules

### 1. ARIA Labels
```tsx
<button
  aria-label="Close dialog"
  aria-pressed={isPressed}
  aria-expanded={isExpanded}
  onClick={handleClick}
>
```

### 2. Semantic HTML
```tsx
// ❌ BAD
<div onClick={handleClick}>Click me</div>

// ✅ GOOD
<button onClick={handleClick}>Click me</button>
```

### 3. Keyboard Navigation
```tsx
// Handle keyboard events
const handleKeyDown = (e: React.KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') {
    handleAction();
  }
  if (e.key === 'Escape') {
    handleClose();
  }
};
```

## Error Boundaries

```typescript
class ErrorBoundary extends React.Component<Props, State> {
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    // Log to error reporting service
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error} />;
    }
    
    return this.props.children;
  }
}
```

## File Naming Conventions

```
src/
├── components/
│   ├── ui/
│   │   ├── Button.tsx           # Component
│   │   ├── Button.test.tsx      # Tests
│   │   └── Button.stories.tsx   # Storybook
│   └── features/
│       └── weight-chart/
│           ├── WeightChart.tsx
│           ├── WeightChart.utils.ts
│           └── index.ts         # Barrel export
├── hooks/
│   └── useHealthData.ts        # Custom hook
├── services/
│   └── weight.service.ts       # API service
├── types/
│   └── health-data.types.ts    # Type definitions
└── utils/
    └── date.utils.ts           # Utility functions
```

---

**These rules are MANDATORY for all React/TypeScript code in this project!**