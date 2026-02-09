import { Router } from "express";
import authController from "../controllers/auth.controller.js";
import organizationController from "../controllers/organization.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { superAdminGuardMiddleware } from "../middlewares/super-admin-guard.middleware.js";
import { workspaceActivationMiddleware } from "../middlewares/org-activate.middleware.js";
import postController from "../controllers/post.controller.js";
import questionnaireController from '../controllers/admin-questionnaire.controller.js'
import { adminGuardMiddleware } from "../middlewares/admin-guard-middleware.js";
import userQuestionnaireController from '../controllers/user-questionnaire.controller.js'

const router = Router();

router.use("/auth", authController);
router.use(
  "/organization",
  authMiddleware,
  superAdminGuardMiddleware,
  organizationController
);
router.use(
  "/workspaces",
  workspaceActivationMiddleware,
  organizationController
);
router.use("/post", authMiddleware, postController);
router.use("/update", authMiddleware, authController);

router.use('/questionnaire',authMiddleware, adminGuardMiddleware, questionnaireController);

router.use('/user/questionnaire', authMiddleware, userQuestionnaireController);

export default router;
