# Backend Development Rules (Node.js + Express + MongoDB)

## API Architecture

### 1. Layered Architecture
```
src/
├── server.ts           # Entry point
├── app.ts             # Express app configuration
├── routes/            # API route definitions
├── controllers/       # Request/Response handling
├── services/          # Business logic
├── models/            # Database models
├── middleware/        # Custom middleware
├── validators/        # Input validation schemas
├── utils/            # Helper functions
└── config/           # Configuration files
```

### 2. Separation of Concerns
```typescript
// ❌ BAD: Everything in route handler
app.post('/api/weight', async (req, res) => {
  const { weight, date } = req.body;
  if (!weight || weight < 30 || weight > 300) {
    return res.status(400).json({ error: 'Invalid weight' });
  }
  const result = await db.collection('weights').insertOne({ weight, date });
  res.json(result);
});

// ✅ GOOD: Separated concerns
// routes/weight.routes.ts
router.post('/weight', 
  authenticate,
  validateRequest(weightSchema),
  weightController.create
);

// controllers/weight.controller.ts
export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await weightService.create(req.user.id, req.body);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

// services/weight.service.ts
export const create = async (userId: string, data: WeightData) => {
  // Business logic here
  return await Weight.create({ ...data, userId });
};
```

## Express Middleware Rules

### 1. Middleware Order
```typescript
// app.ts - CORRECT middleware order
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import compression from 'compression';
import { errorHandler } from './middleware/error.middleware';
import { rateLimiter } from './middleware/rate-limit.middleware';

const app = express();

// 1. Security middleware FIRST
app.use(helmet());

// 2. CORS
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
}));

// 3. Logging
app.use(morgan('combined'));

// 4. Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 5. Compression
app.use(compression());

// 6. Rate limiting
app.use('/api', rateLimiter);

// 7. Routes
app.use('/api/auth', authRoutes);
app.use('/api/health', healthRoutes);

// 8. Error handling LAST
app.use(errorHandler);
```

### 2. Custom Middleware
```typescript
// middleware/auth.middleware.ts
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      throw new AppError('No token provided', 401);
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      throw new AppError('User not found', 401);
    }
    
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};
```

## Database Rules (MongoDB + Mongoose)

### 1. Schema Design
```typescript
// models/weight.model.ts
import { Schema, model, Document } from 'mongoose';

interface IWeight extends Document {
  userId: Schema.Types.ObjectId;
  weight: number;
  date: Date;
  unit: 'kg' | 'lb';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const weightSchema = new Schema<IWeight>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true, // Index for query performance
    },
    weight: {
      type: Number,
      required: true,
      min: [30, 'Weight must be at least 30kg'],
      max: [300, 'Weight must be less than 300kg'],
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    unit: {
      type: String,
      enum: ['kg', 'lb'],
      default: 'kg',
    },
    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
    versionKey: false, // Disable __v field
  }
);

// Compound index for unique daily entry
weightSchema.index({ userId: 1, date: 1 }, { unique: true });

// Virtual for BMI if height exists
weightSchema.virtual('bmi').get(function() {
  // Calculate BMI if user height is available
});

// Pre-save middleware
weightSchema.pre('save', async function(next) {
  // Normalize date to start of day for consistency
  this.date = new Date(this.date.setHours(0, 0, 0, 0));
  next();
});

export const Weight = model<IWeight>('Weight', weightSchema);
```

### 2. Query Patterns
```typescript
// services/weight.service.ts

// ✅ GOOD: Efficient queries with projection and lean
export const getWeightHistory = async (
  userId: string,
  startDate?: Date,
  endDate?: Date
) => {
  const query: any = { userId };
  
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = startDate;
    if (endDate) query.date.$lte = endDate;
  }
  
  return await Weight
    .find(query)
    .select('weight date unit') // Only select needed fields
    .sort({ date: -1 })
    .limit(100)
    .lean(); // Return plain objects for better performance
};

// ✅ GOOD: Use aggregation for complex queries
export const getWeightStats = async (userId: string) => {
  return await Weight.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        avgWeight: { $avg: '$weight' },
        minWeight: { $min: '$weight' },
        maxWeight: { $max: '$weight' },
        latestWeight: { $last: '$weight' },
        count: { $sum: 1 },
      },
    },
  ]);
};
```

## Error Handling

### 1. Custom Error Class
```typescript
// utils/app-error.ts
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly code?: string;

  constructor(
    message: string,
    statusCode: number = 500,
    code?: string,
    isOperational: boolean = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;
    
    Error.captureStackTrace(this, this.constructor);
  }
}
```

### 2. Global Error Handler
```typescript
// middleware/error.middleware.ts
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let error = { ...err };
  error.message = err.message;

  // Log error
  logger.error({
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
  });

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values((err as any).errors)
      .map((val: any) => val.message)
      .join(', ');
    error = new AppError(message, 400, 'VALIDATION_ERROR');
  }

  // Mongoose duplicate key error
  if ((err as any).code === 11000) {
    const field = Object.keys((err as any).keyValue)[0];
    error = new AppError(
      `${field} already exists`,
      400,
      'DUPLICATE_ERROR'
    );
  }

  res.status((error as AppError).statusCode || 500).json({
    success: false,
    error: {
      message: error.message || 'Server Error',
      code: (error as AppError).code || 'SERVER_ERROR',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
};
```

## Input Validation (Zod)

### 1. Validation Schemas
```typescript
// validators/weight.validator.ts
import { z } from 'zod';

export const createWeightSchema = z.object({
  body: z.object({
    weight: z.number()
      .min(30, 'Weight must be at least 30kg')
      .max(300, 'Weight must be less than 300kg'),
    date: z.string().datetime().or(z.date()).transform(val => new Date(val)),
    unit: z.enum(['kg', 'lb']).optional().default('kg'),
    notes: z.string().max(500).optional(),
  }),
});

export const updateWeightSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format'),
  }),
  body: createWeightSchema.shape.body.partial(),
});

export type CreateWeightInput = z.infer<typeof createWeightSchema>;
export type UpdateWeightInput = z.infer<typeof updateWeightSchema>;
```

### 2. Validation Middleware
```typescript
// middleware/validate.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { AnyZodObject } from 'zod';

export const validateRequest = (schema: AnyZodObject) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        
        res.status(400).json({
          success: false,
          error: {
            message: 'Validation failed',
            code: 'VALIDATION_ERROR',
            details: errors,
          },
        });
      } else {
        next(error);
      }
    }
  };
};
```

## Security Rules

### 1. Authentication
```typescript
// Never store plain passwords
const hashedPassword = await bcrypt.hash(password, 10);

// Always verify passwords using bcrypt
const isValid = await bcrypt.compare(password, user.password);

// JWT with proper expiration
const token = jwt.sign(
  { userId: user._id, email: user.email },
  process.env.JWT_SECRET!,
  { expiresIn: '7d' }
);
```

### 2. Security Headers
```typescript
// Use helmet with proper configuration
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
}));
```

### 3. Rate Limiting
```typescript
// middleware/rate-limit.middleware.ts
import rateLimit from 'express-rate-limit';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // Stricter limit for auth endpoints
  skipSuccessfulRequests: true,
});
```

## Testing Rules

### 1. Unit Tests
```typescript
// services/__tests__/weight.service.test.ts
describe('WeightService', () => {
  beforeEach(async () => {
    await Weight.deleteMany({});
  });

  describe('create', () => {
    it('should create a weight entry', async () => {
      const weightData = {
        userId: new mongoose.Types.ObjectId(),
        weight: 75,
        date: new Date(),
      };

      const result = await WeightService.create(weightData);

      expect(result).toMatchObject({
        weight: 75,
        userId: weightData.userId,
      });
    });

    it('should prevent duplicate entries for same day', async () => {
      const weightData = {
        userId: new mongoose.Types.ObjectId(),
        weight: 75,
        date: new Date(),
      };

      await WeightService.create(weightData);

      await expect(WeightService.create(weightData))
        .rejects
        .toThrow('Weight entry already exists for this date');
    });
  });
});
```

### 2. Integration Tests
```typescript
// routes/__tests__/weight.routes.test.ts
describe('POST /api/health/weight', () => {
  let token: string;

  beforeAll(async () => {
    const user = await createTestUser();
    token = generateToken(user);
  });

  it('should create weight entry with valid data', async () => {
    const response = await request(app)
      .post('/api/health/weight')
      .set('Authorization', `Bearer ${token}`)
      .send({
        weight: 75,
        date: new Date().toISOString(),
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.weight).toBe(75);
  });

  it('should return 400 for invalid weight', async () => {
    const response = await request(app)
      .post('/api/health/weight')
      .set('Authorization', `Bearer ${token}`)
      .send({
        weight: 500, // Too high
        date: new Date().toISOString(),
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
```

## Performance Rules

### 1. Database Optimization
- Always use indexes for frequently queried fields
- Use `.lean()` when you don't need Mongoose documents
- Implement pagination for list endpoints
- Use projection to select only needed fields
- Cache frequently accessed data with Redis

### 2. Async Operations
```typescript
// ❌ BAD: Sequential operations
const weights = await Weight.find({ userId });
const measurements = await Measurement.find({ userId });
const trainings = await Training.find({ userId });

// ✅ GOOD: Parallel operations
const [weights, measurements, trainings] = await Promise.all([
  Weight.find({ userId }).lean(),
  Measurement.find({ userId }).lean(),
  Training.find({ userId }).lean(),
]);
```

---

**These rules are MANDATORY for all backend code in this project!**