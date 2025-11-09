"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = exports.validateEnv = void 0;
const zod_1 = require("zod");
const envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z.enum(['development', 'production', 'test']),
    PORT: zod_1.z.string().regex(/^\d+$/).transform(Number),
    MONGODB_URI: zod_1.z.string().min(1, 'MongoDB URI is required'),
    JWT_SECRET: zod_1.z.string().min(32, 'JWT Secret must be at least 32 characters'),
    CLIENT_URL: zod_1.z.string().url('Must be a valid URL'),
});
const validateEnv = () => {
    const parsed = envSchema.safeParse(process.env);
    if (!parsed.success) {
        console.error('❌ Invalid environment variables:', parsed.error.flatten());
        process.exit(1);
    }
    const data = parsed.data;
    return {
        ...data,
        // Add default values for optional fields
        RATE_LIMIT_WINDOW_MS: 900000, // 15 minutes
        RATE_LIMIT_MAX: 100,
        AUTH_RATE_LIMIT_MAX: 5,
        LOG_LEVEL: 'info',
        LOG_FORMAT: 'combined',
        // Health check configuration
        HEALTH_CHECK_INTERVAL: 30000, // 30 seconds
        HEALTH_CHECK_TIMEOUT: 5000, // 5 seconds
        ENABLE_DETAILED_HEALTH: true,
        METRICS_COLLECTION: true,
        SLOW_REQUEST_THRESHOLD: 5000, // 5 seconds
    };
};
exports.validateEnv = validateEnv;
exports.env = (0, exports.validateEnv)();
