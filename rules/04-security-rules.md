# Security Rules

## 🔴 CRITICAL: These Rules Are NON-NEGOTIABLE

### 1. NEVER Hardcode Secrets
```typescript
// ❌ NEVER DO THIS
const API_KEY = "sk-1234567890abcdef";
const DB_PASSWORD = "myPassword123";

// ✅ ALWAYS DO THIS
const API_KEY = process.env.API_KEY;
const DB_PASSWORD = process.env.DB_PASSWORD;
```

### 2. Environment Variables
```bash
# .env file (NEVER commit to git)
NODE_ENV=production
JWT_SECRET=your-super-secret-jwt-key-change-this
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/db
API_KEY=sk-xxxxxxxxxxxxx

# .env.example (commit this)
NODE_ENV=development
JWT_SECRET=your-secret-key-here
MONGODB_URI=mongodb://localhost:27017/health-management
API_KEY=your-api-key-here
```

## Input Validation & Sanitization

### 1. Always Validate Input
```typescript
// ✅ GOOD: Validate all input
import { z } from 'zod';

const userSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(8).max(128),
  age: z.number().int().min(13).max(120),
});

// Sanitize HTML/Script tags
import DOMPurify from 'isomorphic-dompurify';

const sanitizedInput = DOMPurify.sanitize(userInput);
```

### 2. SQL/NoSQL Injection Prevention
```typescript
// ❌ BAD: Direct query construction
const user = await db.query(`SELECT * FROM users WHERE id = ${userId}`);

// ✅ GOOD: Parameterized queries
const user = await db.query('SELECT * FROM users WHERE id = ?', [userId]);

// ✅ GOOD: Mongoose automatically handles this
const user = await User.findById(userId);
```

### 3. XSS Prevention
```typescript
// React automatically escapes values
<div>{userInput}</div> // Safe

// ❌ DANGEROUS: Only if absolutely necessary
<div dangerouslySetInnerHTML={{ __html: trustedContent }} />

// Backend: Always escape output
import escape from 'escape-html';
const safeOutput = escape(userInput);
```

## Authentication & Authorization

### 1. Password Security
```typescript
// ✅ Password hashing
import bcrypt from 'bcrypt';

// Registration
const saltRounds = 10;
const hashedPassword = await bcrypt.hash(plainPassword, saltRounds);

// Login
const isValid = await bcrypt.compare(plainPassword, hashedPassword);

// Password requirements
const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain uppercase letter')
  .regex(/[a-z]/, 'Password must contain lowercase letter')
  .regex(/[0-9]/, 'Password must contain number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain special character');
```

### 2. JWT Security
```typescript
// ✅ Secure JWT implementation
import jwt from 'jsonwebtoken';

// Sign token
const token = jwt.sign(
  { 
    userId: user._id,
    email: user.email,
    // DON'T include sensitive data
  },
  process.env.JWT_SECRET!,
  { 
    expiresIn: '7d',
    algorithm: 'HS256'
  }
);

// Verify token
try {
  const decoded = jwt.verify(token, process.env.JWT_SECRET!);
} catch (error) {
  // Handle invalid/expired token
}

// Store token securely on client
// HttpOnly cookie is best, localStorage is vulnerable to XSS
```

### 3. Session Management
```typescript
// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET!,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: true, // HTTPS only
    httpOnly: true, // Prevent XSS
    maxAge: 1000 * 60 * 60 * 24, // 24 hours
    sameSite: 'strict' // CSRF protection
  }
}));
```

## HTTPS & CORS

### 1. Force HTTPS in Production
```typescript
// Redirect HTTP to HTTPS
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production' && !req.secure) {
    return res.redirect('https://' + req.headers.host + req.url);
  }
  next();
});
```

### 2. CORS Configuration
```typescript
import cors from 'cors';

// ✅ GOOD: Specific origins
app.use(cors({
  origin: [
    'https://yourdomain.com',
    'https://app.yourdomain.com',
    process.env.CLIENT_URL!
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ❌ BAD: Allow all origins in production
app.use(cors({ origin: '*' }));
```

## Rate Limiting & DDoS Protection

### 1. API Rate Limiting
```typescript
import rateLimit from 'express-rate-limit';

// General API limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: 'Too many requests',
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // 5 attempts per window
  skipSuccessfulRequests: true, // Don't count successful logins
});

app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter);
```

### 2. Request Size Limiting
```typescript
// Limit body size to prevent large payload attacks
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// File upload limits
const upload = multer({
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1, // 1 file at a time
  },
  fileFilter: (req, file, cb) => {
    // Whitelist file types
    const allowedTypes = /jpeg|jpg|png|gif|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Invalid file type'));
  },
});
```

## Security Headers

### Helmet Configuration
```typescript
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy: true,
  crossOriginResourcePolicy: { policy: "cross-origin" },
  dnsPrefetchControl: true,
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  ieNoOpen: true,
  noSniff: true,
  originAgentCluster: true,
  permittedCrossDomainPolicies: false,
  referrerPolicy: { policy: "no-referrer" },
  xssFilter: true,
}));
```

## Data Protection

### 1. Encryption at Rest
```typescript
// Encrypt sensitive fields in database
import crypto from 'crypto';

const algorithm = 'aes-256-gcm';
const key = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');

export const encrypt = (text: string): string => {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
};

export const decrypt = (encrypted: string): string => {
  const parts = encrypted.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const authTag = Buffer.from(parts[1], 'hex');
  const encryptedText = parts[2];
  
  const decipher = crypto.createDecipheriv(algorithm, key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
};
```

### 2. PII Handling
```typescript
// Mask sensitive data in logs
const maskEmail = (email: string): string => {
  const [name, domain] = email.split('@');
  return `${name[0]}***@${domain}`;
};

const maskPhone = (phone: string): string => {
  return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
};

// Don't log sensitive data
logger.info('User login', {
  email: maskEmail(user.email),
  // Never log: password, tokens, credit cards, SSN, etc.
});
```

## Security Checklist

### Before Every Deployment
- [ ] All secrets in environment variables
- [ ] No console.logs with sensitive data
- [ ] Input validation on all endpoints
- [ ] Rate limiting configured
- [ ] HTTPS enforced
- [ ] Security headers set
- [ ] CORS properly configured
- [ ] Dependencies updated (npm audit)
- [ ] Database backups configured
- [ ] Monitoring/alerting setup

### Regular Security Tasks
- [ ] Update dependencies weekly
- [ ] Review security logs
- [ ] Rotate secrets quarterly
- [ ] Penetration testing annually
- [ ] Security training for team

## Incident Response

### If Security Breach Occurs
1. **Immediate Actions**
   - Disable affected accounts
   - Rotate all secrets
   - Enable additional logging
   
2. **Investigation**
   - Review access logs
   - Identify attack vector
   - Assess data exposure
   
3. **Recovery**
   - Patch vulnerability
   - Reset affected user passwords
   - Notify affected users (if required)
   
4. **Post-Incident**
   - Document incident
   - Update security procedures
   - Implement additional safeguards

---

**REMEMBER: Security is EVERYONE'S responsibility. When in doubt, choose the more secure option!**