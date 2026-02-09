import { Op } from "sequelize";
import sequelize from "../config/database.js";
import User from "../models/user.model.js";
import Question from "../models/question.model.js";
import AssignedQuestion from "../models/assigned-questions.model.js";
import { logger } from "../common/logger.js";
import { v4 as uuidv4 } from "uuid";

/**
 *  Run every midnight:
 * - If user has pending → skip
 * - If complete → assign new
 */
export const runQuestionScheduler = async () => {
  const runId = uuidv4();
  const startTime = Date.now();
  const startTimestamp = new Date().toISOString();

  logger.info(`[CRON:QuestionScheduler] 📌 Scheduler started | RunID: ${runId} | Time: ${startTimestamp}`);

  const transaction = await sequelize.transaction();

  // Statistics tracking
  let stats = {
    totalUsers: 0,
    usersSkipped: 0,
    usersAssigned: 0,
    usersNoQuestions: 0,
    totalQuestionsAssigned: 0
  };

  try {
    const users = await User.findAll({
      where: { isActive: 1, roleId: 599 },
      transaction,
    });

    stats.totalUsers = users.length;
    logger.info(`[CRON:QuestionScheduler] 👥 Found ${users.length} active users to process | RunID: ${runId}`);

    for (const user of users) {
      const userAssignments = await AssignedQuestion.findAll({
        where: { userId: user.userId, organizationId: user?.organizationId, status: "pending" },
        transaction,
      });

      const pendingCount = userAssignments?.length;
      const alreadyAssignedQuestionIds = userAssignments.map(a => a.questionId);

      const questionsToAssignCount = Math.max(0, 10 - pendingCount);

      if (questionsToAssignCount === 0) {
        stats.usersSkipped++;
        logger.info(
          `[CRON:QuestionScheduler] ⏭️ Skipping user | UserID: ${user.userId} | Email: ${user.email} | OrgID: ${user.organizationId} | Reason: Already has 10 pending questions | RunID: ${runId}`
        );
        continue;
      }

      const questions = await Question.findAll({
        where: {
          organizationId: user.organizationId,
          questionId: { [Op.notIn]: alreadyAssignedQuestionIds },
        },
        order: sequelize.random(),
        limit: questionsToAssignCount,
        transaction,
      });

      if (questions.length === 0) {
        stats.usersNoQuestions++;
        logger.info(
          `[CRON:QuestionScheduler] ⚠️ No new questions available | UserID: ${user.userId} | Email: ${user.email} | OrgID: ${user.organizationId} | Pending: ${pendingCount}/10 | RunID: ${runId}`
        );
        continue;
      }

     const setId = uuidv4();

     const assignments = questions.map(q => ({
      organizationId: user.organizationId,
      userId: user.userId,
      questionId: q.questionId,
      status: "pending",
      assignedAt: new Date(),
      setId,
      categoryId: q.categoryId
    }));

      await AssignedQuestion.bulkCreate(assignments, { transaction });

      stats.usersAssigned++;
      stats.totalQuestionsAssigned += questions.length;

      logger.info(
        `[CRON:QuestionScheduler] ✅ Questions assigned | UserID: ${user.userId} | Email: ${user.email} | OrgID: ${user.organizationId} | Count: ${questions.length} | SetID: ${setId} | Pending: ${pendingCount} → ${pendingCount + questions.length} | RunID: ${runId}`
      );
    }

    await transaction.commit();

    const duration = Date.now() - startTime;
    logger.info(
      `[CRON:QuestionScheduler] ✅ Scheduler completed successfully | RunID: ${runId} | Duration: ${duration}ms | Stats: { Total Users: ${stats.totalUsers}, Assigned: ${stats.usersAssigned}, Skipped: ${stats.usersSkipped}, No Questions: ${stats.usersNoQuestions}, Total Questions: ${stats.totalQuestionsAssigned} }`
    );
  } catch (err) {
    await transaction.rollback();
    const duration = Date.now() - startTime;
    logger.error(
      `[CRON:QuestionScheduler] ❌ Scheduler failed | RunID: ${runId} | Duration: ${duration}ms | Error: ${err.message}`,
      { stack: err.stack, stats }
    );
  }
};

