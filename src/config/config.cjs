const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  development: {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT) || 5432,
    dialect: 'postgres',
    logging: console.log,
    timezone: '+00:00',
    migrationStorageTableSchema: 'lfb',
    seederStorageTableSchema: 'lfb',
    dialectOptions: {
      connectTimeout: 60000,
    },
  },
  production: {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT) || 5432,
    dialect: 'postgres',
    logging: false,
    timezone: '+00:00',
    migrationStorageTableSchema: 'lfb',
    seederStorageTableSchema: 'lfb',
    dialectOptions: {
      connectTimeout: 60000,
    },
  }
};
