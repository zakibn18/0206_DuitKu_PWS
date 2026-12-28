const { Sequelize } = require('sequelize');
const pg = require('pg');
require('dotenv').config();

const isSslEnabled = process.env.DB_SSL === 'true';

const commonOptions = {
  dialect: 'postgres',
  dialectModule: pg,
  logging: false,
  dialectOptions: isSslEnabled
    ? {
        ssl: {
          require: true,
          rejectUnauthorized: false,
        },
      }
    : {},
  pool: {
    max: 10,
    min: 0,
    idle: 30000,
    acquire: 5000,
  },
  define: {
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
};

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, commonOptions)
  : new Sequelize(
      process.env.DB_NAME || 'duitku_db',
      process.env.DB_USER || 'postgres',
      process.env.DB_PASSWORD || '',
      {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 5432,
        ...commonOptions,
      }
    );

/**
 * Verify database connectivity via Sequelize on server startup.
 */
const testConnection = async () => {
  await sequelize.authenticate();
};

module.exports = {
  sequelize,
  Sequelize,
  testConnection,
};
