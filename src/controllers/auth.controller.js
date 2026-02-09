import { Router } from "express";
import {
  activateUser,
  getAuthOrganizationList,
  refreshAuthToken,
  registerUser,
  resendOtp,
  verifyWebLogin,
  verifyEmailSendOTP,
  verifyLogin,
  verifyOtp,
  verifyOtpAndUpdatePass,
} from "../services/auth.service.js";
import { validationFilter } from "../middlewares/validation-filter.middleware.js";
import {
  loginSchema,
  createUserSchema,
  activateUserSchema,
  authHeaderSchema,
  updatePasswordSchema,
  sendOtpShema,
  verifyOtpSchema,
  getOrganizationList,
} from "../validators/auth.validator.js";
import dotenv from 'dotenv';
import { handleControllerError } from "../common/error-utils.js";
// import { sampleQueue } from "../queue/sample.queue.js";
// import { emitter } from "../events/custom.events.js"

dotenv.config();

const router = Router();

router.post('/resend-otp', validationFilter(sendOtpShema, 'body'), async (req, res) =>{
try {
    const response = await resendOtp(req.body?.email);
    return res.status(response?.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'resend-otp', res);
  }
})


router.post(
  "/login",
  validationFilter(loginSchema, "body"),
  async (req, res) => {
    try {
      const response = await verifyLogin(req.body);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'login', res);
    }
  }
);

router.post(
  "/web-login",
  validationFilter(loginSchema, "body"),
  async (req, res) => {
    try {
      const response = await verifyWebLogin(req.body);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'web-login', res);
    }
  }
);


router.post(
  "/register",
  validationFilter(createUserSchema, "body"),
  async (req, res) => {
    try {
      const response = await registerUser(req.body);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'register', res);
    }
  }
);

router.post(
  "/activate",
  validationFilter(activateUserSchema, "body"),
  async (req, res) => {
    try {
      const response = await activateUser(req.body);
      return res.status(response.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'activate user', res);
    }
  }
);

router.get(
  "/refresh-token",
  validationFilter(authHeaderSchema, "headers"),
  async (req, res) => {
    try {
      const token = req?.headers?.authorization;
      const response = await refreshAuthToken(token);
      return res.status(response.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'refresh-token', res);
    }
  }
);

router.get("/organization-list", validationFilter(getOrganizationList, 'query'), async (req, res) => {
  try {
    const response = await getAuthOrganizationList({ ...req?.query });
    return res.status(response?.code || 200).json(response);
  } catch (error) {
    return handleControllerError(error, 'organization-list', res);
  }
});

router.post("/forget-password", validationFilter(sendOtpShema, 'body'), async (req, res) => {
  try {
    const response = await verifyEmailSendOTP(req?.body?.email);
    return res.status(response?.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'forget-password', res);
  }
});

router.post(
  "/update-password",
  validationFilter(updatePasswordSchema, "body"),
  async (req, res) => {
    try {
      const response = await verifyOtpAndUpdatePass(req.body);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'update-password', res);
    }
  }
);

router.post(
  "/verify-otp",
  validationFilter(verifyOtpSchema, "body"),
  async (req, res) => {
    try {
      const response = await verifyOtp(req.body);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'verify-otp', res);
    }
  }
);

router.post("/trigger-queue", async (req, res) => {
    try {
      sampleQueue.add("test-process", req.body);
      res.status(200).send({ code:200, message:"Success", data:[] })
    } catch (error) {
      console.error("[ERROR] while adding Job..", error?.message || error);
      res.status(400).json({code:400, message:"Failed", data:[] })
    }
  }
);


router.post("/custom-event", async (req, res) => {
    try {
      // emitter.emit('sendPush', req.body);
      res.status(200).send({ code:200, message:"Success", data:[] })
    } catch (error) {
      console.error("[ERROR] while sending custom-event..", error?.message || error);
      res.status(400).json({code:400, message:"Failed", data:[] })
    }
  }
);



export default router;
