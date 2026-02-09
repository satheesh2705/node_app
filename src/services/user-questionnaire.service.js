import sequelize from "../config/database.js";
import Question from "../models/question.model.js";
import QuestionOption from "../models/options.model.js";
import { handleSuccess } from "../common/util.js";
import { CONSTANT_MESSAGE } from "../common/constants.js";
import { StatusCodes as HttpStatus } from "http-status-codes";
import Category from "../models/category.model.js";
import { HttpError } from "../common/response-handler.js";
import { Op, Sequelize } from "sequelize";
import AssignedQuestion from "../models/assigned-questions.model.js";
import UserAnswer from "../models/user-answer.model.js";
import { handleServiceError, handleTransactionError } from "../common/error-utils.js";




export const getUserQuestionnairesList = async (filters = {}, userInfo) => {
  try {
    const { organizationId, userId } = userInfo;
    const { status = "pending", search = "", page = 1, limit = 10 } = filters;

    const offset = (page - 1) * limit;

    const whereCategory = { status: 1 };
    if (search) {
      whereCategory.category_name = { [Op.iLike]: `%${search}%` };
    }


   const result = await AssignedQuestion.findAndCountAll({
      attributes: [
      [ "set_id", "setId"],
        [Sequelize.fn("COUNT", Sequelize.col("assignment_id")), "questionCount"],
        [Sequelize.fn("MAX", Sequelize.col("assigned_at")), "assignedAt"],
        [Sequelize.col("Category.category_id"), "categoryId"],
        [Sequelize.col("Category.category_name"), "categoryName"],
        [Sequelize.col("Category.description"), "description"],
        [Sequelize.col("Category.icon_url"), "iconUrl"],
      ],
      where: {
        organization_id: organizationId,
        user_id: userId,
        status,
      },
      include: [
        {
          model: Category,
          attributes: [],
          where: whereCategory,
        },
      ],
      group: ["AssignedQuestion.set_id", "Category.category_id", "Category.category_name", "Category.description", "Category.icon_url"],
      order: [[Sequelize.literal('"assignedAt"'), "DESC"]],
      offset,
      limit,
      subQuery: false,
    });


      const rows = result.rows || [];
      const count = result.count ? result.count.length : 0;
      const totalPages = Math.ceil(count / limit);

    return handleSuccess(
      {
        data:rows,
        paginationInfo:{
            totalItems:count,
            page,
            limit,
            totalPages,
        }
      },
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED
    );
  } catch (error) {
    handleServiceError(error, 'getUserQuestionnairesList');
  }
};

export const saveUserQuestions = async (payload, userInfo) => {
  const transaction = await sequelize.transaction();
  try {
    const { userId, organizationId } = userInfo;
    const { answers } = payload;

    const questionIds = answers.map(a => a.questionId);

    const assignedQuestions = await AssignedQuestion.findAll({
      where: {
        userId,
        organizationId,
        questionId: questionIds,
        status: "pending",
      },
      transaction,
    });

    if (!assignedQuestions.length) {
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.ONLY_SUBMIT_PENDING_QUES, HttpStatus.BAD_REQUEST);
    }

    const pendingQuestionIds = assignedQuestions.map(a => a.questionId);

    for (const ans of answers) {
      if (!pendingQuestionIds.includes(ans.questionId)) continue;

      const optionExists = await QuestionOption.findOne({
        where: {
          questionId: ans.questionId,
          optionId: ans.optionId,
        },
        transaction,
      });

      if (!optionExists) {
        throw new HttpError(` ${CONSTANT_MESSAGE.MESSAGE.INVALID_OPTION}} ${ans.questionId}`, HttpStatus.BAD_REQUEST);
      }
    }

    const userAnswerRecords = answers
      .filter(a => pendingQuestionIds.includes(a.questionId))
      .map(a => ({
        userId,
        organizationId,
        questionId: a.questionId,
        optionId: a.optionId,
        setId:a.setId
      }));

    await UserAnswer.bulkCreate(userAnswerRecords, { transaction });

    await AssignedQuestion.update(
      { status: "completed", completedAt: new Date() },
      {
        where: {
          userId,
          organizationId,
          questionId: pendingQuestionIds,
        },
        transaction,
      }
    );

    await transaction.commit();

    return handleSuccess({}, CONSTANT_MESSAGE.MESSAGE.ANSWER_SAVED, HttpStatus.CREATED);
  } catch (error) {
    await handleTransactionError(transaction, error, "saveUserQuestions");
  }
};

export const getUserAssignedQuestionsBySettt = async (payload, userInfo) => {
  try {
    const { userId, organizationId } = userInfo;
    const { setId, categoryId, status = "pending", search = "" } = payload;

    const assignedQuestions = await AssignedQuestion.findAll({
      where: { userId, organizationId, setId, status, categoryId },
      attributes: [],
      include: [
        {
          model: Question,
          attributes: ["questionId", "questionText", "createdAt"],
          where: search ? { questionText: { [Op.iLike]: `%${search}%` } } : {},
          include: [
            {
              model: QuestionOption,
              attributes: ["optionId", "optionText"],
              include: [
                {
                  model: UserAnswer,
                  attributes: ["optionId"],
                  required: false,
                  where: { userId },
                },
              ],
            },
          ],
        },
      ],
    });

   const res = assignedQuestions.map(assignedQuestion => {
  const questionData = assignedQuestion.Question.get({ plain: true });

  questionData.QuestionOptions = questionData.Options.map(option => ({
    optionId: option.optionId,
    optionText: option.optionText,
    isSelected: option.UserAnswers && option.UserAnswers.length > 0,
  }));

  delete questionData.Options; // remove raw Options if it exists

  return questionData; // return only the question object
});

    return handleSuccess(res, CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED);
  } catch (error) {
    handleServiceError(error, 'getUserAssignedQuestionsBySettt');
  }
};

export const getUserAssignedQuestionsBySet = async (payload, userInfo) => {
  try {
    const { userId, organizationId } = userInfo;
    const { setId, categoryId, status = "pending", search = "" } = payload;

    const assignedQuestions = await AssignedQuestion.findAll({
      where: { userId, organizationId, setId, status, categoryId },
      attributes: [],
      include: [
        {
          model: Question,
          attributes: ["questionId", "questionText", "createdAt"],
          required: true,
          where: search ? { questionText: { [Op.iLike]: `%${search}%` } } : {},
          include: [
            {
              model: QuestionOption,
              attributes: ["optionId", "optionText", [
                Sequelize.literal(`CASE
                  WHEN EXISTS (
                    SELECT 1
                    FROM "lfb"."user_answers" ua
                    WHERE ua."option_id" = "Question->Options"."option_id"
                      AND ua."user_id" = '${userId}'
                  )
                  THEN true ELSE false END`),
                "isSelected"
              ]],
              include: [
                {
                  model: UserAnswer,
                  attributes: [],
                  required: false,
                  where: { userId },
                },
              ],
            },
          ],
        },
      ],
      raw: false,
      nest: true, 
    });

    return handleSuccess(assignedQuestions.map(aq => aq.Question), CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED);
  } catch (error) {
    handleServiceError(error, 'getUserAssignedQuestionsBySet');
  }
};