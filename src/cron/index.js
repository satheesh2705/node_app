import cron from "node-cron";
import { runQuestionScheduler } from "./question-scheduler.cron.js";

  
  export  function startQuestionCron() {
    cron.schedule("00 00 * * *", () => {
        runQuestionScheduler();
    }, {
      timezone: "Asia/Kolkata"
    });
  }
  