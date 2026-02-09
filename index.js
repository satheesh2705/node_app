import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { logger } from "./src/common/logger.js";
import { loggerMiddleware } from "./src/middlewares/logger.middleware.js";
import router from "./src/routes/router.js";
import db from "./src/models/index.js";
import { startQuestionCron } from "./src/cron/index.js";
// import { connection } from "./src/redis/sample.redis.connection.js";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || "10mb" }));
app.use(
  cors("*")
);

// {
//     origin: process.env.ALLOWED_ORIGINS || "http://localhost:5000" || "http://localhost:4000",
//     methods: ["GET", "POST", "PUT", "DELETE"],
//     allowedHeaders: ["Content-Type", "Authorization"],
//   }

app.use(loggerMiddleware);

app.get("/health", (req, res) => {
  logger.info("Hello route hit!"); 
  res.status(200).json({
    status: "ok",
    message: "Service is up and running",
    timestamp: new Date().toISOString()
  });
});

app.use("/api", router);

app.use((err, req, res, next) => {
  logger.error("Unexpected error:", err);
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON payload", statusCode: 400 });
  }
  res.status(500).json({ error: "Internal server error", statusCode: 500 });
});

db.sequelize.authenticate()
  .then(() => {
    logger.info("✅ Database connected successfully");
    app.listen(PORT, () => {
      logger.info(`Server started on http://localhost:${PORT}`);
    });
    startQuestionCron();
  })
  .catch((error) => {
    logger.error("Database connection failed:", error);
    // process.exit(1);
  });



//   (async () => {
//   try {
//     const res = await connection.ping();
//     console.log("📡 Redis ping response:", res); // PONG
//   } catch (err) {
//     console.error("❌ Redis ping failed:", err);
//     process.exit(1); 
//   }
// })();