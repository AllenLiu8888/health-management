"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const seedDatabase = async () => {
    try {
        await (0, database_1.connectDB)();
        console.log('🌱 Seeding database...');
        // TODO: Add seed data when models are created
        console.log('⚠️ No seed data available yet - waiting for models to be implemented');
        console.log('✅ Database seeded successfully');
        await (0, database_1.disconnectDB)();
        process.exit(0);
    }
    catch (error) {
        console.error('❌ Database seeding failed:', error);
        process.exit(1);
    }
};
if (require.main === module) {
    seedDatabase();
}
