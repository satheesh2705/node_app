import { Redis } from "ioredis";

// export const connection = new Redis({
//   host: "127.0.0.1",
//   port: 6379,
//   maxRetriesPerRequest:null
// });


// connection.on("connect", () => {
//   console.log("✅ Redis connected (TCP connection established)");
// });

// connection.on("ready", () => {
//   console.log("🚀 Redis ready to use");
// });

// connection.on("error", (err) => {
//   console.error("❌ Redis connection error:", err);
// });

// connection.on("close", () => {
//   console.log("⚠️ Redis connection closed");
// });

// connection.on("reconnecting", () => {
//   console.log("🔄 Redis reconnecting...");
// });