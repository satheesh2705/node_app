// workers/sample.worker.js
import { Worker } from "bullmq";
import { connection } from "../redis/sample.redis.connection.js";

const worker = new Worker(
  "sample-queue",
  async (job) => {
    console.log("Queue started");
    console.log("================================");

    await new Promise((resolve) => {
      setTimeout(() => {
        console.log("processing:", job?.data);
        resolve();
      }, 3000);
    });

    console.log("================================");
    console.log("Queue completed");
  },
  { connection }
);

worker.on("ready", () => {
  console.log("Worker is ready and listening");
});

worker.on("failed", (job, err) => {
  console.error("Job failed:", err);
});
