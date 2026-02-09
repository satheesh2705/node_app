import sequelize from "../config/database.js";
import Question from "../models/question.model.js";
import QuestionOption from "../models/options.model.js";
import { handleSuccess } from "../common/util.js";
import { CONSTANT_MESSAGE } from "../common/constants.js";
import { StatusCodes as HttpStatus } from "http-status-codes";
import Category from "../models/category.model.js";
import { HttpError } from "../common/response-handler.js";
import { col, fn, literal, Op, Sequelize } from "sequelize";
import { handleServiceError, handleTransactionError } from "../common/error-utils.js";
import { calculateOffset, createPaginationResponse } from "../common/pagination-utils.js";
import { QUESTION_ATTRIBUTES, createInclude } from "../common/query-utils.js";
import User from "../models/user.model.js";
import UserAnswer from "../models/user-answer.model.js";
import Post from "../models/post.model.js";                                                   


export const createQuestionnaire = async (payload, userInfo) => {
  const transaction = await sequelize.transaction();

  try {
    const { questions, categoryId } = payload;
    const { organizationId } = userInfo;


     const category = await Category.findOne({
      where: { categoryId, status:1 },
    });
    
    if(!category){
        throw new HttpError(CONSTANT_MESSAGE.MESSAGE.NOT_FOUND, HttpStatus.NOT_FOUND);
    }

    const createdQuestions = await Question.bulkCreate(
      questions.map(q => ({
        organizationId,
        categoryId,
        questionText: q.question,
      })),
      { transaction, returning: true } 
    );

    const optionsData = [];
    createdQuestions.forEach((question, i) => {
      const q = questions[i];
      q.options.forEach(opt => {
        optionsData.push({
          organizationId,
          questionId: question.questionId,
          optionText: opt.value,
        });
      });
    });

    await QuestionOption.bulkCreate(optionsData, { transaction });

    await transaction.commit();

    return handleSuccess({}, CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_CREATED, HttpStatus.CREATED)
  } catch (error) {
    await handleTransactionError(transaction, error, "createQuestionnaire");
  }
};

export const getAllQuestionnairesList = async (paginationInfo, userInfo) => {
  try {
    let { page, limit, search } = paginationInfo;
    const { organizationId } = userInfo;

    const offset = calculateOffset(page, limit);

    const where = { status : 1 };
    if (search) {
      where.categoryName = { [Op.iLike]: `%${search}%` };
    }

    const { rows: categories, count } = await Category.findAndCountAll({
      where, 
      attributes: [
        "categoryId",
        "categoryName",
        "iconUrl",
        "description",
        "status",
        [
          Sequelize.fn("COUNT", Sequelize.col("Questions.question_id")),
          "questionCount",
        ],
      ],
      include: [
        {
          model: Question,
          attributes: [],
          required: false,
          where: { organizationId },
        },
      ],
      group: ["Category.category_id"],
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      subQuery: false,
    });

    const paginationResponse = createPaginationResponse(categories, count.length, page, limit);
    
    return handleSuccess(
      paginationResponse,
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED
    );
  } catch (error) {
    handleServiceError(error, "getAllQuestionnairesList");
  }
};

export const getQuestionsByCategory = async (categoryId, userInfo) => {
  try {
    if (!categoryId) {
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.CATEGORY_NOT_FOUND, HttpStatus.BAD_REQUEST);
      
    }
    const { organizationId } = userInfo;
    
    const questions = await Question.findAll({
      where: { organizationId, categoryId },
      attributes: QUESTION_ATTRIBUTES,
      include: [
        createInclude(QuestionOption, ["optionId", "optionText"]),
      ],
      order: [["createdAt", "DESC"]],
    });

    return handleSuccess(
      questions,
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED
    );
  } catch (error) {
    handleServiceError(error, "getQuestionsByCategory");
  }
};


export const getUserSavedQuestionsInfo = async (payload, userInfo) => {
  try {
    const { organizationId } = userInfo;
    const { categoryId, page = 1, limit = 10 } = payload;
    const offset = (page - 1) * limit;

    const questions = await Question.findAll({
      where: { 
        organizationId, 
        categoryId, 
        isActive: true 
      },
      attributes: ["questionId", "questionText", "isActive", "createdAt"],
      include: [
        {
          model: QuestionOption,
          attributes: ["optionId", "optionText"],
          include: [
            {
              model: UserAnswer,
              attributes: ["answerId"],
              where: { organizationId },
              required: false,
            },
          ],
        },
      ],
      order: [["createdAt", "ASC"]],
      limit,
      offset,
    });

      const formatted = questions.map(q => {
        const questionData = q.get({ plain: true });

        let totalSelected = 0;

        const optionsWithCount = questionData?.Options.map(opt => {
          const selectedCount = opt.UserAnswers.length;
          totalSelected += selectedCount;
          return {
            ...opt,
            selectedCount,
            UserAnswers: undefined, 
          };
        });

        questionData.QuestionOptions = optionsWithCount;
        questionData.totalSelected = totalSelected; 
        delete questionData?.Options;

        return questionData;
      });


    return handleSuccess(formatted, CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED);

  } catch (error) {
    handleServiceError(error, 'getUserSavedQuestionsInfo');
  }
};


export const getUsersWithStats = async (userInfo, payload) => {
  try {
    const { organizationId } = userInfo;
    let { isActive, search, page = 1, limit = 10 } = payload;

    const offset = (page - 1) * limit;

    const userAnswerTable = UserAnswer.getTableName();
    const postsTable = Post.getTableName();

    const where = {
      organizationId,
      isDeleted: false,
      roleId: 599,
    };

    if (isActive) {
      if (isActive === "active") where.isActive = 1;
      else if (isActive === "inactive") where.isActive = 0;
    }

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { rows: users, count: total } = await User.findAndCountAll({
      attributes: [
        "userId",
        "name",
        "email",
        "createdAt",
        "isActive",
        "profileUrl",
        [
          Sequelize.literal(`(
            SELECT COUNT(p.post_id)
            FROM ${postsTable} p
            WHERE p.user_id = "User"."user_id"
              AND p.organization_id = :organizationId
          )`),
          "totalPosts",
        ],
        [
          Sequelize.literal(`(
            SELECT COUNT(DISTINCT ua.question_id)
            FROM ${userAnswerTable} ua
            WHERE ua.user_id = "User"."user_id"
              AND ua.organization_id = :organizationId
          )`),
          "questionnairesCompleted",
        ],
      ],
      where,
      order: [["createdAt", "DESC"]],
      limit,
      offset,
      replacements: { organizationId },
    });

    return handleSuccess(
      {
        data: users,
        pagination: {
          page,
          limit,
          totalPages: Math.ceil(total / limit),
          totalRecords: total,
        },
      },
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED
    );
  } catch (error) {
    handleServiceError(error, 'getUsersWithStats');
  }
}

 
export const getAssignedUsers = async (userInfo, payload) => {

    try {
      
        const {
          page = 1,
          limit = 10,
          search,
          categoryId,
          startDate,
          endDate,
        } = payload;

        const { organizationId } = userInfo

        const offset = (page - 1) * limit;

          const whereUser = {organizationId };
          if (search) {
            whereUser[Op.or] = [
              { name: { [Op.iLike]: `%${search}%` } },
              { email: { [Op.iLike]: `%${search}%` } },
            ];
          }
          const whereCategory = { status: 1};
          if (categoryId) {
            whereCategory.categoryId = categoryId;
          }

          const whereAnswer = { organizationId };
          if (startDate && endDate) {
            whereAnswer.answeredAt = {
              [Op.between]: [new Date(startDate), new Date(endDate)],
            };
          }


        const results = await UserAnswer.findAndCountAll({
          attributes: [
            "setId",
            [fn("MIN", col("answered_at")), "assignedAt"],
            [col("User.user_id"), "userId"],
            [col("User.name"), "name"],
            [col("User.email"), "email"],
            [col("User.profile_url"), "profileUrl"],
            [col("Question.Category.category_id"), "categoryId"],
            [col("Question.Category.category_name"), "categoryName"],
          ],
          include: [
            {
              model: User,
              attributes: [], 
              where: whereUser,
              required: true,
            },
            {
              model: Question,
              attributes: [],
              include: [
                {
                  model: Category,
                  attributes: [],
                  where: whereCategory,
                  required: !!categoryId,
                }
              ]
            }
          ],
          where: whereAnswer,
          group: [
            "setId",
            "User.user_id",
            "User.name",
            "User.email",
            "User.profile_url",
            "Question.Category.category_id",
            "Question.Category.category_name",
          ],
          order: [[col("assignedAt"), "DESC"]],
          limit,
          offset,
          raw: true,
        });



        return handleSuccess(
          {
            pagination:{
                totalItems: results.count?.length,
                page,
                limit,
            },
            data: results?.rows,
          },
          CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED
        )

    } catch (error) {
      handleServiceError(error, 'getAssignedUsers');
    }
};


export const getSelectedAnswerInfo = async (userInfo, payload) => {
  try {
    const { organizationId } = userInfo;
    const { categoryId, setId, userId } = payload;



    const questionWhere = {
      organizationId,
      categoryId
    };

    
    const questions = await Question.findAll({
      where: questionWhere, 
      attributes: ["questionId", "questionText"],
      include: [
        {
          model: QuestionOption,
          as: "Options",
          attributes: [
            "optionId",
            "optionText",
            [
              literal(`EXISTS (
                SELECT 1
                FROM "lfb"."user_answers" AS ua
                WHERE ua."option_id" = "Options"."option_id"
                  ${userId ? `AND ua."user_id" = '${userId}'` : ''}
                  ${setId ? `AND ua."set_id" = '${setId}'` : ''}
              )`),
              "selected",
            ],
          ],
          required: true,
        },
         {
          model: UserAnswer,
          as: "UserAnswers",
          where: {
            userId,
            setId
          },
          attributes: [],
          required: true, 
        },
      ],
      order: [["createdAt", "ASC"]],
      raw: false, 
      nest: true,
    });

    return handleSuccess(
      { data: questions },
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED
    );
  } catch (error) {
    handleServiceError(error, 'getSelectedAnswerInfo');
  }
};

