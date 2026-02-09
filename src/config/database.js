import { Sequelize } from "sequelize";
import dotenv from "dotenv";

dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: "postgres",
    logging: true,
    define: {
      underscored: true,
      freezeTableName: true,
    },
    timezone: "+00:00",
  }
);

// Force UTC timezone for all PostgreSQL sessions
sequelize.addHook('afterConnect', async (connection) => {
  await connection.query("SET TIME ZONE 'UTC'");
});

export default sequelize;
