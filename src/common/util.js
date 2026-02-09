import { StatusCodes as HttpStatus } from "http-status-codes";
import { CONSTANT_MESSAGE } from "./constants.js";
import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";

export async function hashPassword(password) {
  const saltRounds = 5;
  return bcrypt.hash(password, saltRounds);
}


export async function comparePasswords(plainPassword, hashedPassword) {
  return bcrypt.compare(plainPassword, hashedPassword);
}

export function generateEncryptedToken(
  payload,
  jwtSecret,
  encryptionSecret,
  expiresIn = "2h"
) {
  const IV_LENGTH = 16;
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(
    "aes-256-cbc",
    Buffer.from(encryptionSecret),
    iv
  );
  let encrypted = cipher.update(JSON.stringify(payload), "utf8", "hex");
  encrypted += cipher.final("hex");
  const encryptedPayload = iv.toString("hex") + ":" + encrypted;

  return jwt.sign({ data: encryptedPayload }, jwtSecret, {
    expiresIn: expiresIn,
  });
}

export function verifyEncryptedToken(token, jwtSecret, encryptionSecret) {
  const decoded = jwt.verify(token, jwtSecret);
  const textParts = decoded.data.split(":");
  const iv = Buffer.from(textParts.shift(), "hex");
  const encryptedText = textParts.join(":");

  const decipher = crypto.createDecipheriv(
    "aes-256-cbc",
    Buffer.from(encryptionSecret),
    iv
  );
  let decrypted = decipher.update(encryptedText, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return JSON.parse(decrypted);
}

export const handleSuccess = (
  data = {},
  message = "Success",
  code = HttpStatus.OK
) => {
  return {
    success: "success",
    code,
    message,
    data,
  };
};

export const handleError = (error) => {
  try {
     const baseResponse = {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      status: CONSTANT_MESSAGE.STATUS.ERROR,
      message: CONSTANT_MESSAGE.AUTH.INTERNAL_SERVER_ERROR,
      data: null,
    };

  if (error?.response) {
    return {
      ...baseResponse,
      statusCode: error?.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      message:
        error?.response?.data?.message ||
        error?.response?.data?.developerMessage ||
        CONSTANT_MESSAGE.MESSAGE.UNEXPECTED_MESSAGE,
    };
  }

    if (error?.name === "SequelizeUniqueConstraintError" || error?.code === "ER_DUP_ENTRY") {
    return {
      ...baseResponse,
      statusCode: HttpStatus.CONFLICT ,
      message: CONSTANT_MESSAGE.MESSAGE.ALREADY_EXIST, 
    };
  }

  if (error?.name === "SequelizeValidationError") {
    return {
      ...baseResponse,
      statusCode: HttpStatus.BAD_REQUEST,
      message: CONSTANT_MESSAGE.VALIDATION.ERROR,
    };
  }

  if (error?.name === "SequelizeDatabaseError") {
    return {
      ...baseResponse,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: CONSTANT_MESSAGE.MESSAGE.SOMETHING_WENT_WRONG,
    };
  }


  if (error?.message) {
    return {
      ...baseResponse,
      statusCode: error.status || HttpStatus.BAD_REQUEST,
      message: error?.message || CONSTANT_MESSAGE.MESSAGE.SOMETHING_WENT_WRONG,
    };
  }

  return baseResponse;  
  } catch {
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      status: "error",
      message: "Critical error in error handler",
      data: null,
    };
  }
};

export function removeUndefined(obj) {
  return Object.fromEntries(
    Object.entries(obj).filter(([, value]) => value !== undefined)
  );
}


export const isEmailFromDomain = (email, domain) => {
    if (!email || !domain) return false;

  const emailDomain = email.includes("@")
    ? email.split("@").pop().toLowerCase().trim()
    : null;

  return emailDomain === domain.toLowerCase().trim();
};


export const getJwtErrorMessage = (error) => {
  
  switch (error?.name) {
    case "TokenExpiredError":
      return "Session has expired!.";
    case "JsonWebTokenError":
      if (error?.message === "invalid signature") {
        return "Your login credentials are no longer valid. Please sign in again.";
      } else if (error?.message === "jwt malformed") {
        return "Something went wrong with your account access. Please sign in again.";
      } else if (error?.message === "jwt signature is required") {
        return "You need to sign in to access this feature.";
      } else {
        return "Your login has expired. Please sign in again.";
      }
    case "NotBeforeError":
      return "Your account access is being prepared. Please wait a moment.";
    default:
      return "You need to sign in to continue.";
  }
};


export const getBaseOrigin = async (req) => {
  return (
    req.get('origin') ||
    `${req.protocol}://${req.get('host')}`
  );
}
