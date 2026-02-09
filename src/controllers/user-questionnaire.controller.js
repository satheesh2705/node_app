
import { Router } from "express";
import { validationFilter } from "../middlewares/validation-filter.middleware.js";
import { logger } from "../common/logger.js";
import { getUserAssignedQuestionsBySet, getUserQuestionnairesList, saveUserQuestions } from "../services/user-questionnaire.service.js";
import { getUserCateGories, getUserQuestionnaires, saveUserQuestionsValidator } from "../validators/user-questionnaire.validator.js";
import { handleControllerError } from "../common/error-utils.js";
const router = Router();


router.get('/categories',validationFilter(getUserCateGories, "query"),  async (req, res)=>{
    try {
        const response = await getUserQuestionnairesList(req?.query, req?.user);
        return res.status(response?.code || response?.statusCode).json(response);
    } catch (error) {
        return handleControllerError(error, 'user-question-categories', res);
    }
})


router.post('/submit', validationFilter(saveUserQuestionsValidator, "body"), async (req, res)=>{
    try {
        const response = await saveUserQuestions(req?.body, req?.user);
        return res.status(response?.code).json(response);
    } catch (error) {
        return handleControllerError(error, 'submit-question', res);
    }
})


router.get('/list',validationFilter(getUserQuestionnaires, "query"),  async (req, res)=>{
    try {
        const response = await getUserAssignedQuestionsBySet(req?.query, req?.user);
        return res. status(response?.code || response?.statusCode).json(response);
    } catch (error) {
        return handleControllerError(error, 'user-question-list', res);
    }
})



export default router;