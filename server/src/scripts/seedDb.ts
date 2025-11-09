import { connectDB, disconnectDB } from '../config/database';

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('🌱 Seeding database...');

    // TODO: Add seed data when models are created
    console.log('⚠️ No seed data available yet - waiting for models to be implemented');

    console.log('✅ Database seeded successfully');

    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  seedDatabase();
}