# General Coding Principles

## SOLID Principles

### 1. Single Responsibility Principle (SRP)
- Each class/function/module should have ONE reason to change
- Break down complex components into smaller, focused ones

```typescript
// ❌ BAD: Multiple responsibilities
class UserService {
  async createUser(data) { /* ... */ }
  async sendEmail(email) { /* ... */ }
  async generatePDF(data) { /* ... */ }
}

// ✅ GOOD: Single responsibility
class UserService {
  async createUser(data) { /* ... */ }
}
class EmailService {
  async sendEmail(email) { /* ... */ }
}
class PDFService {
  async generatePDF(data) { /* ... */ }
}
```

### 2. Open/Closed Principle (OCP)
- Open for extension, closed for modification
- Use interfaces and abstract classes

```typescript
// ✅ GOOD: Extensible without modification
interface HealthMetric {
  calculate(data: any): number;
  validate(value: number): boolean;
}

class WeightMetric implements HealthMetric {
  calculate(data) { /* ... */ }
  validate(value) { return value > 0 && value < 500; }
}
```

### 3. Liskov Substitution Principle (LSP)
- Derived classes must be substitutable for their base classes
- Don't break parent class contracts

### 4. Interface Segregation Principle (ISP)
- Clients shouldn't depend on interfaces they don't use
- Create specific interfaces rather than one general-purpose interface

```typescript
// ❌ BAD: Fat interface
interface User {
  email: string;
  password: string;
  weight?: number;
  measurements?: object;
  trainingSessions?: array;
}

// ✅ GOOD: Segregated interfaces
interface AuthUser {
  email: string;
  password: string;
}
interface HealthData {
  weight: number;
  measurements: Measurements;
}
```

### 5. Dependency Inversion Principle (DIP)
- Depend on abstractions, not concretions
- Use dependency injection

```typescript
// ✅ GOOD: Depend on abstractions
class UserController {
  constructor(
    private userService: IUserService,
    private emailService: IEmailService
  ) {}
}
```

## DRY (Don't Repeat Yourself)

### Rules:
1. **Extract common logic into reusable functions/components**
2. **Use constants for repeated values**
3. **Create shared utilities and helpers**
4. **Centralize configuration**

```typescript
// ❌ BAD: Repeated validation logic
if (weight < 30 || weight > 300) { /* error */ }
if (height < 50 || height > 250) { /* error */ }

// ✅ GOOD: Reusable validation
const validateRange = (value: number, min: number, max: number) => {
  return value >= min && value <= max;
};

if (!validateRange(weight, WEIGHT_MIN, WEIGHT_MAX)) { /* error */ }
```

## KISS (Keep It Simple, Stupid)

### Rules:
1. **Avoid over-engineering**
2. **Write readable code over clever code**
3. **Use descriptive variable and function names**
4. **Break complex logic into smaller functions**
5. **Avoid deep nesting (max 3 levels)**

```typescript
// ❌ BAD: Over-complicated
const getData = (u, t) => u ? (t === 'w' ? u.w : t === 'm' ? u.m : null) : null;

// ✅ GOOD: Simple and clear
const getUserHealthData = (user: User, dataType: string): HealthData | null => {
  if (!user) return null;
  
  switch (dataType) {
    case 'weight':
      return user.weight;
    case 'measurements':
      return user.measurements;
    default:
      return null;
  }
};
```

## Code Readability Rules

### 1. Naming Conventions
- **Variables/Functions**: camelCase (`getUserData`, `isValid`)
- **Classes/Types/Interfaces**: PascalCase (`UserService`, `HealthData`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_RETRY_COUNT`, `API_BASE_URL`)
- **Files**: kebab-case (`user-service.ts`, `health-data.model.ts`)
- **React Components**: PascalCase files (`UserProfile.tsx`)

### 2. Function Rules
- Max 20 lines per function (prefer 10-15)
- Max 3 parameters (use object for more)
- Always return consistent types
- Use early returns to reduce nesting

```typescript
// ✅ GOOD: Early return, clear intent
function validateUserData(data: UserData): ValidationResult {
  if (!data) {
    return { valid: false, error: 'No data provided' };
  }
  
  if (!data.email) {
    return { valid: false, error: 'Email required' };
  }
  
  return { valid: true };
}
```

### 3. Comments Rules
- Code should be self-documenting
- Use comments for WHY, not WHAT
- Document complex business logic
- Use JSDoc for public APIs

```typescript
/**
 * Calculates BMI with Asian-Pacific adjustments
 * Formula: weight(kg) / (height(m))^2
 * @param weight - Weight in kilograms
 * @param height - Height in centimeters
 * @returns BMI value rounded to 1 decimal
 */
function calculateBMI(weight: number, height: number): number {
  // Convert height to meters for formula
  const heightInMeters = height / 100;
  return Math.round((weight / (heightInMeters ** 2)) * 10) / 10;
}
```

### 4. File Organization
```typescript
// Order of imports
// 1. External libraries
import React from 'react';
import { useState } from 'react';

// 2. Internal modules
import { UserService } from '@/services';

// 3. Types/Interfaces
import type { User } from '@/types';

// 4. Styles
import './styles.css';

// 5. Component/Function definition
export const Component = () => { /* ... */ };
```

## Error Handling

1. **Always handle errors explicitly**
2. **Use try-catch for async operations**
3. **Provide meaningful error messages**
4. **Log errors appropriately**
5. **Never expose sensitive info in errors**

```typescript
// ✅ GOOD: Proper error handling
async function fetchUserData(userId: string): Promise<User> {
  try {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  } catch (error) {
    logger.error('Failed to fetch user data', { userId, error });
    throw new AppError(
      'Unable to load user data. Please try again.',
      'USER_FETCH_FAILED'
    );
  }
}
```

## Performance Guidelines

1. **Lazy load heavy components**
2. **Memoize expensive calculations**
3. **Debounce/throttle event handlers**
4. **Use pagination for large lists**
5. **Optimize database queries**
6. **Cache frequently accessed data**

---

**Remember: These principles are MANDATORY for all code in this project!**