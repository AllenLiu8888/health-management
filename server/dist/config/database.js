"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.disconnectDB = exports.connectDB = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const environment_1 = require("./environment");
const performance_1 = require("./performance");
const getConnectionOptions = () => {
    const baseOptions = {
        maxPoolSize: 10,
        minPoolSize: 2,
        maxIdleTimeMS: 30000,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        bufferMaxEntries: 0,
        bufferCommands: false,
    };
    if (environment_1.env.NODE_ENV === 'production') {
        return {
            ...baseOptions,
            maxPoolSize: 50,
            minPoolSize: 10,
        };
    }
    return baseOptions;
};
const connectDB = async () => {
    const maxRetries = 5;
    let retries = 0;
    while (retries < maxRetries) {
        try {
            const options = getConnectionOptions();
            await mongoose_1.default.connect(environment_1.env.MONGODB_URI, options);
            console.log('✅ MongoDB connected successfully');
            console.log(`📍 Database: ${mongoose_1.default.connection.name}`);
            console.log(`🌐 Host: ${mongoose_1.default.connection.host}:${mongoose_1.default.connection.port}`);
            // 启用性能监控
            (0, performance_1.optimizeMongoConnection)();
            // 为所有模型添加性能监控插件
            mongoose_1.default.plugin((0, performance_1.createQueryPerformanceMiddleware)());
            mongoose_1.default.connection.on('error', (err) => {
                console.error('❌ MongoDB connection error:', err);
            });
            mongoose_1.default.connection.on('disconnected', () => {
                console.warn('⚠️ MongoDB disconnected');
            });
            break;
        }
        catch (error) {
            retries++;
            console.error(`❌ MongoDB connection attempt ${retries} failed:`, error.message);
            if (retries === maxRetries) {
                console.error('💥 Could not connect to MongoDB after maximum retries');
                process.exit(1);
            }
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
};
exports.connectDB = connectDB;
const disconnectDB = async () => {
    try {
        await mongoose_1.default.connection.close();
        console.log('✅ MongoDB disconnected successfully');
    }
    catch (error) {
        console.error('❌ Error disconnecting from MongoDB:', error);
    }
};
exports.disconnectDB = disconnectDB;
process.on('SIGINT', async () => {
    console.log('\n🛑 Received SIGINT, closing MongoDB connection...');
    await (0, exports.disconnectDB)();
    process.exit(0);
});
process.on('SIGTERM', async () => {
    console.log('\n🛑 Received SIGTERM, closing MongoDB connection...');
    await (0, exports.disconnectDB)();
    process.exit(0);
});
