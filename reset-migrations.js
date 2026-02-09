// Temporary script to reset migration tracking
import sequelize from './src/config/database.js';

async function resetMigrations() {
  try {
    console.log('Clearing SequelizeMeta table...');
    await sequelize.query('TRUNCATE TABLE "SequelizeMeta";');
    console.log('✅ SequelizeMeta table cleared successfully!');
    console.log('Now you can run: npm run db:migrate');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

resetMigrations();
