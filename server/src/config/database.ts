import mongoose from 'mongoose';
import { env } from './environment';
import { performanceConfig, optimizeMongoConnection, createQueryPerformanceMiddleware } from './performance';

interface ConnectionOptions {
  maxPoolSize?: number;
  minPoolSize?: number;
  maxIdleTimeMS?: number;
  serverSelectionTimeoutMS?: number;
  socketTimeoutMS?: number;
  bufferMaxEntries?: number;
  bufferCommands?: boolean;
}

const getConnectionOptions = (): ConnectionOptions => {
  const baseOptions: ConnectionOptions = {
    maxPoolSize: 10,
    minPoolSize: 2,
    maxIdleTimeMS: 30000,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    bufferCommands: false,
  };

  if (env.NODE_ENV === 'production') {
    return {
      ...baseOptions,
      maxPoolSize: 50,
      minPoolSize: 10,
    };
  }

  return baseOptions;
};

export const connectDB = async (): Promise<void> => {
  const maxRetries = 5;
  let retries = 0;

  while (retries < maxRetries) {
    try {
      const options = getConnectionOptions();
      
      await mongoose.connect(env.MONGODB_URI, options);
      
      console.log('✅ MongoDB connected successfully');
      console.log(`📍 Database: ${mongoose.connection.name}`);
      console.log(`🌐 Host: ${mongoose.connection.host}:${mongoose.connection.port}`);

      // 启用性能监控
      optimizeMongoConnection();

      // 为所有模型添加性能监控插件
      mongoose.plugin(createQueryPerformanceMiddleware());

      mongoose.connection.on('error', (err) => {
        console.error('❌ MongoDB connection error:', err);
      });

      mongoose.connection.on('disconnected', () => {
        console.warn('⚠️ MongoDB disconnected');
      });
      
      break;
    } catch (error: any) {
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

export const disconnectDB = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    console.log('✅ MongoDB disconnected successfully');
  } catch (error) {
    console.error('❌ Error disconnecting from MongoDB:', error);
  }
};

process.on('SIGINT', async () => {
  console.log('\n🛑 Received SIGINT, closing MongoDB connection...');
  await disconnectDB();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Received SIGTERM, closing MongoDB connection...');
  await disconnectDB();
  process.exit(0);
});