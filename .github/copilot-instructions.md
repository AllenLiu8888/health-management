# GitHub Copilot Instructions

## Project: Health Management Web Application

You are assisting with a health management web application. **MANDATORY: Follow all rules defined in the `/rules` directory.**

## Quick Reference

### Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Query, Recharts, React Hook Form, Zod
- **Backend**: Node.js, Express, MongoDB, Mongoose, JWT, bcrypt, TypeScript
- **Deployment**: Frontend on Vercel, Backend on Railway/Heroku, Database on MongoDB Atlas

### Critical Rules

#### ❌ NEVER:
- Hardcode passwords, API keys, or secrets
- Skip input validation
- Use `any` type in TypeScript
- Create functions over 20 lines
- Create components over 150 lines
- Ignore error handling
- Mutate state directly
- Use inline styles when Tailwind classes exist

#### ✅ ALWAYS:
- Follow SOLID, DRY, KISS principles
- Use TypeScript with proper types
- Validate with Zod schemas
- Handle errors with try-catch
- Use semantic HTML
- Follow existing patterns in codebase
- Write self-documenting code
- Use environment variables for configuration

### Code Patterns

#### React Component Template
```typescript
import React, { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ComponentProps } from '@/types';

interface Props {
  // Define props
}

export const ComponentName: React.FC<Props> = ({ prop1, prop2 }) => {
  // Hooks first
  const [state, setState] = useState();
  
  // Queries/Mutations
  const { data, isLoading } = useQuery();
  
  // Handlers
  const handleAction = useCallback(() => {
    // Handle action
  }, []);
  
  // Early returns
  if (isLoading) return <Loading />;
  if (!data) return <Empty />;
  
  // Main render
  return (
    <div className="component-name">
      {/* JSX */}
    </div>
  );
};
```

#### Express Route Template
```typescript
import { Router } from 'express';
import { authenticate } from '@/middleware/auth';
import { validateRequest } from '@/middleware/validate';
import { schema } from '@/validators/schema';
import * as controller from '@/controllers/controller';

const router = Router();

router.get('/path', authenticate, controller.getHandler);
router.post('/path', 
  authenticate,
  validateRequest(schema),
  controller.postHandler
);

export default router;
```

#### Controller Template
```typescript
import { Request, Response, NextFunction } from 'express';
import { Service } from '@/services/service';

export const handler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await Service.method(req.body);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
```

### Business Logic Rules

1. **Data Constraints**:
   - Weight: One entry per day (30-300 kg)
   - Measurements: One entry per day
   - Sleep: One entry per day
   - Training: Multiple entries per day allowed

2. **Authentication**:
   - All data operations require JWT token
   - Tokens expire in 7 days
   - Passwords hashed with bcrypt (10 rounds)

3. **API Response Format**:
```typescript
// Success
{ success: true, data: any }

// Error
{ success: false, error: { code: string, message: string } }
```

### File Naming Conventions
- Components: `PascalCase.tsx`
- Utilities: `kebab-case.ts`
- Services: `name.service.ts`
- Models: `name.model.ts`
- Routes: `name.routes.ts`
- Tests: `name.test.ts` or `name.spec.ts`

### Import Order
1. External libraries
2. Internal modules
3. Types/Interfaces
4. Styles
5. Component definition

### Security Checklist
- [ ] No hardcoded secrets
- [ ] Input validation with Zod
- [ ] SQL/NoSQL injection prevention
- [ ] XSS prevention
- [ ] CSRF protection
- [ ] Rate limiting
- [ ] Proper CORS configuration
- [ ] JWT validation
- [ ] Error messages don't leak sensitive info

### Performance Guidelines
- Lazy load heavy components
- Use React.memo for expensive components
- Implement pagination for lists
- Use database indexes
- Cache frequently accessed data
- Optimize images
- Use .lean() for Mongoose queries when possible

### Testing Approach
- Unit tests for utilities
- Integration tests for API endpoints
- Component tests for user interactions
- E2E tests for critical flows
- Mock external dependencies
- Test error cases

## Before Generating Code

Ask yourself:
1. Does this follow the project's established patterns?
2. Is this secure and validated?
3. Will this be maintainable?
4. Have I handled all edge cases?
5. Is this performant?

**For detailed rules, always refer to the `/rules` directory.**