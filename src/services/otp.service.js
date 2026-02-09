import twilio from "twilio";
import { CONSTANT_MESSAGE } from "../common/constants.js";
import dotenv from "dotenv";
import { HttpError } from "../common/response-handler.js";
import { logger } from "../common/logger.js";
import { handleServiceError } from "../common/error-utils.js";

dotenv.config();

const { Twilio } = twilio;
const client = new Twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);
const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

/**
 * Send OTP to identifier
 * @param {string} identifier - phone or email
 * @param {string} channel - "sms" or "email"
 */

export const sendOtpService = async (identifier, channel = "sms") => {
  try {

    const result = await client.verify.v2
      .services(verifyServiceSid)
      .verifications.create({
        to: identifier,
        channel,
      });

    logger.info(`sent verification code to ${identifier} via ${channel}...`);
    if (result.status !== "pending") {
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.OTP_SENT_FAILED, 400);
    }

    return "sent";
  } catch (error) {
      handleServiceError(error, 'sendOtp');
  }
};

/**
 * Verify OTP for identifier
 * @param {string} identifier - phone or email
 * @param {string} code - OTP code to verify
 */

export const verifyOtpService = async (identifier, code) => {
  try {
    const result = await client.verify.v2
      .services(verifyServiceSid)
      .verificationChecks.create({
        to: identifier,
        code,
      });

    if (result.status !== "approved") {
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.INVALID_OTP, 400);
    }
    
    return "verified";
  } catch (error) {
    logger.error("[OTP SERVICE ERROR] verifyOtp:", error?.message);
    if (error?.status === 404 || error?.message?.includes("not found")) {
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.EMAIL_NOT_FOUND, 404);
    }
    throw error;
  }
};
