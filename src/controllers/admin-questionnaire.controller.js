
import { Router } from "express";
import { createQuestionnaire, getAllQuestionnairesList, getAssignedUsers, getQuestionsByCategory, getSelectedAnswerInfo, getUserSavedQuestionsInfo, getUsersWithStats } from "../services/admin-questionnaire.service.js";
import { validationFilter } from "../middlewares/validation-filter.middleware.js";
import { getAllQuestionnaires, getUserAnswerInfo, getUserStatesSchema, quizSchema } from "../validators/admin-questionnaire.validator.js";
import { handleControllerError } from "../common/error-utils.js";
const router = Router();

router.post('/create', validationFilter(quizSchema, 'body'), async (req, res)=>{
    try {
    const response = await createQuestionnaire(req?.body, req?.user);
    return res.status(response?.code).json(response);
    } catch (error) {
     return handleControllerError(error, 'create-question', res);
    }
})


router.get('/list', validationFilter(getAllQuestionnaires, 'query'), async (req, res)=>{
    try {
    const response = await getAllQuestionnairesList(req.query, req?.user);
    return res.status(response?.code).json(response);
    } catch (error) {
    return handleControllerError(error, 'question-list', res);
    }
})

router.get('/questions/:categoryId',  async (req, res)=>{
    try {
    const response = await getQuestionsByCategory(req?.params.categoryId, req?.user);
    return res.status(response?.code).json(response);
    } catch (error) {
    return handleControllerError(error, 'questions', res);
    }
})


router.get('/saved-states',  async (req, res)=>{
    try {
        const response = await getUserSavedQuestionsInfo(req?.query, req?.user);
        return res. status(response?.code || response?.statusCode).json(response);
    } catch (error) {
        return handleControllerError(error, 'saved-question-list', res);
    }
})

router.get("/users-states", validationFilter(getUserStatesSchema, 'query'), async (req, res) => {
  try {
    const response = await getUsersWithStats(req?.user, req?.query);
    return res.status(response.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'user-states', res);
  }
});

router.get("/solved-states", validationFilter(getAllQuestionnaires, 'query'), async (req, res) => {
  try {
    const response = await getAssignedUsers(req?.user, req?.query);
    return res.status(response.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'solved-states', res);
  }
});

router.post("/solved-questions", validationFilter(getUserAnswerInfo, 'body'), async (req, res) => {
  try {
    const response = await getSelectedAnswerInfo(req?.user, req?.body);
    return res.status(response.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'solved-questions', res);
  }
});


export default router;
