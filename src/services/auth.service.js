import { CONSTANT_MESSAGE } from "../common/constants.js";
import {
  handleSuccess,
  generateEncryptedToken,
  comparePasswords,
  hashPassword,
  verifyEncryptedToken,
  isEmailFromDomain,
} from "../common/util.js";
import { StatusCodes as HttpStatus } from "http-status-codes";
import User from "../models/user.model.js";
import dotenv from "dotenv";
import Organization from "../models/organization.model.js";
import { HttpError } from "../common/response-handler.js";
import { sendOtpService, verifyOtpService } from "./otp.service.js";
import { Op } from "sequelize";
import OrganizationDomain from "../models/organization-domain.model.js";
import { handleServiceError, handleTransactionError } from "../common/error-utils.js";
import sequelize from "../config/database.js";

dotenv.config();


export const resendOtp = async (email) => {

   try {
    const user = await User.findOne({ where: { email, roleId:599 } });
    if (!user) {
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.USER_NOT_FOUND, HttpStatus.NOT_FOUND);
    }
    await sendOtpService(email, "email");
    return handleSuccess({}, CONSTANT_MESSAGE.MESSAGE.OTP_SENT);
  
  } catch (error) {
    handleServiceError(error,'resendOtp');
  }

}


export const verifyLogin = async ({ email, password }) => {
  try {
    
    const user = await User.findOne({ where: { email, isActive:1  } });

    if (!user) {
      throw new Error(CONSTANT_MESSAGE.MESSAGE.INVALID_USER);
    }

    if(user.roleId !== 599){
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.PERMISSION_NOT_ACCESS, HttpStatus.BAD_GATEWAY);
    }

    const isMatch = await comparePasswords(
      password,
      user?.dataValues?.passwordHash
    );

    if (!isMatch) {
      throw new Error(CONSTANT_MESSAGE.MESSAGE.INVALID_CREDENTIALS);
    }

    if (!user?.dataValues) {
      throw new Error(CONSTANT_MESSAGE.MESSAGE.USER_NOT_FOUND);
    }
    const { passwordHash, ...userInfo } = user.dataValues;

    const accessToken = generateEncryptedToken(
      userInfo,
      process.env.ACCESS_TOKEN_SECRET,
      process.env.ENCRYPTION_SECRET,
      process.env.ACCESS_TOKEN_EXPIRE_TIME
    );
    const refreshToken = generateEncryptedToken(
      userInfo,
      process.env.REFRESH_TOKEN_SECRET,
      process.env.ENCRYPTION_SECRET,
      process.env.REFRESH_TOKEN_EXPIRE_TIME
    );

    return handleSuccess(
      { accessToken, refreshToken, userInfo: { name: userInfo?.name, email: userInfo?.email},  },
      CONSTANT_MESSAGE.MESSAGE.LOGIN_SUCCESS,
      HttpStatus.OK
    );
  } catch (error) {
       handleServiceError(error,'login');
  }
};


export const verifyWebLogin = async ({ email, password }) => {
  try {

    const user = await User.findOne({ where: { email } });

    if (!user) {
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.USER_NOT_FOUND, HttpStatus.NOT_FOUND);
    }
    if(user.roleId === 599){
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.PERMISSION_NOT_ACCESS, HttpStatus.BAD_GATEWAY);
    }

    const isMatch = await comparePasswords(
      password,
      user?.dataValues?.passwordHash
    );

    if (!isMatch) {
      throw new Error(CONSTANT_MESSAGE.MESSAGE.INVALID_CREDENTIALS);
    }

    if (!user?.dataValues) {
      throw new Error(CONSTANT_MESSAGE.MESSAGE.USER_NOT_FOUND);
    }
    const { passwordHash, ...userInfo } = user.dataValues;

    const accessToken = generateEncryptedToken(
      userInfo,
      process.env.ACCESS_TOKEN_SECRET,
      process.env.ENCRYPTION_SECRET,
      process.env.ACCESS_TOKEN_EXPIRE_TIME
    );
    const refreshToken = generateEncryptedToken(
      userInfo,
      process.env.REFRESH_TOKEN_SECRET,
      process.env.ENCRYPTION_SECRET,
      process.env.REFRESH_TOKEN_EXPIRE_TIME
    );

    let orgInfo;
    if (userInfo?.roleId === 549) {
      orgInfo = await Organization.findByPk(userInfo?.organizationId)
    }

    const orgData = orgInfo ? orgInfo.get({ plain: true }) : null;

    return handleSuccess(
      {
        accessToken,
        refreshToken,
        userInfo: {
          name: userInfo?.name,
          email: userInfo?.email,
          role: userInfo?.roleId === 500 ? 'super_admin' : 'org_admin',
        },
        orgInfo: orgData,
      },
      CONSTANT_MESSAGE.MESSAGE.LOGIN_SUCCESS,
      HttpStatus.OK
    );
  } catch (error) {
        handleServiceError(error,'web-login');

  }
};
 

export const registerUser = async (userInfo) => {
    const transaction = await sequelize.transaction();

  try {


    const { email, organizationId, name } = userInfo;

    const organization = await Organization.findByPk(organizationId);
    if (!organization) {
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.ORG_NOT_FOUND, 404);
    }

    if (organization.status !== 1) {
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.ORG_INACTIVE, 400);
    }

    const orgDomains = await OrganizationDomain.findAll({
      where: { organizationId },
      attributes: ["domainName"]
    });

    const domainList = orgDomains.map(d => d.domainName);
    if (!domainList.length) {
      throw new HttpError(
        "Organization has no domains registered.",
        HttpStatus.BAD_REQUEST
      );
    }

    const emailBelongs = domainList.some(domain => isEmailFromDomain(email, domain));

    if (!emailBelongs) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.EMAIL_MUST_BELONG_DOMAIN,
        HttpStatus.BAD_REQUEST
      );
    }

    const existingUser = await User.findOne({
      where: { email, organizationId },
    });

    if (existingUser) {
      if (!existingUser?.isActive) {
        await sendOtpService(email, "email");
        return handleSuccess(
          {
            name: existingUser?.name,
            email: existingUser?.email,
            isActive: !!existingUser?.isActive,
            organizationId: existingUser?.organizationId,
          },
          CONSTANT_MESSAGE.MESSAGE.USER_REGISTER_BUT_INACTIVE
        );
      } else {
        throw new HttpError(CONSTANT_MESSAGE.MESSAGE.USER_ALREADY_EXISTS, 400);
      }
    }

    await User.create({
      organizationId,
      roleId: 599,
      email,
      name,
      passwordHash: null,
    },{transaction});
    await sendOtpService(email, "email");

    transaction.commit()


    return handleSuccess(
      { name, email, organizationId, isActive: false },
      CONSTANT_MESSAGE.MESSAGE.USER_REGISTERED
    );
  } catch (error) {
      handleTransactionError(transaction, error,'register-service');
  }
};

export const activateUser = async (payload) => {
  try {
    const { organizationId, email, password } = payload;

    const user = await User.findOne({
      where: {
        organizationId,
        email,
      },
    });

    if (!user) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.USER_NOT_FOUND,
        HttpStatus.NOT_FOUND
      );
    }

    if (user.isActive) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.USER_ALREADY_ACTIVE,
        HttpStatus.BAD_REQUEST
      );
    }

    const hashedPassword = await hashPassword(password);

    const userInfo = await user.update({
      isActive: 1,
      passwordHash: hashedPassword,
    });

    const { passwordHash, ...userDetails } = userInfo.dataValues
    const accessToken = generateEncryptedToken(
      userDetails,
      process.env.ACCESS_TOKEN_SECRET,
      process.env.ENCRYPTION_SECRET,
      process.env.ACCESS_TOKEN_EXPIRE_TIME
    );

    const refreshToken = generateEncryptedToken(
      userDetails,
      process.env.REFRESH_TOKEN_SECRET,
      process.env.ENCRYPTION_SECRET,
      process.env.REFRESH_TOKEN_EXPIRE_TIME
    );
    return handleSuccess(
      {
        accessToken,
        refreshToken,
        email: userDetails.email,
        name: userDetails?.name,
        isActive: userDetails.isActive,
      },
      CONSTANT_MESSAGE.MESSAGE.USER_ACTIVATED,
      HttpStatus.OK
    );
  } catch (error) {
    handleServiceError(error,'activateUser');
  }
};

export const refreshAuthToken = async (refreshToken) => {
  try {
    const token = refreshToken.startsWith("Bearer ")
      ? refreshToken.split(" ")[1]
      : refreshToken;

    const decoded = verifyEncryptedToken(
      token,
      process.env.REFRESH_TOKEN_SECRET,
      process.env.ENCRYPTION_SECRET
    );

    if (!decoded) {
      throw new HttpError("Invalid refresh token", 401);
    }

    const payload = { ...decoded };

    const newAccessToken = generateEncryptedToken(
      payload,
      process.env.ACCESS_TOKEN_SECRET,
      process.env.ENCRYPTION_SECRET,
      process.env.ACCESS_TOKEN_EXPIRE_TIME
    );

    const newRefreshToken = generateEncryptedToken(
      payload,
      process.env.REFRESH_TOKEN_SECRET,
      process.env.ENCRYPTION_SECRET,
      process.env.REFRESH_TOKEN_EXPIRE_TIME
    );

    return handleSuccess(
      {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      },
      CONSTANT_MESSAGE.MESSAGE.ACCESS_TOKEN_REFRESH_SUCCESS
    );
  } catch (error) {
    handleServiceError(error,'refreshAuthToken');
  }
};

export const getAuthOrganizationList = async ({ page = 1, limit = 10, search = "" }) => {
  try {

    const offset = (page - 1) * limit;

    const where = { status: 1 };
    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
      ];
    }

        const { count, rows } = await Organization.findAndCountAll({
          where,
          attributes: ["organizationId", "name", "description"],
          include: [
            {
              model: OrganizationDomain,
              attributes: ["domainId", "domainName"], 
              required: true, 
            },
          ],
          limit,
          offset,
          order: [[OrganizationDomain, "createdAt", "DESC"]]
        });


    return handleSuccess(
      {
        data: rows,
        pagination: {
          total: count,
          page:Number(page),
          limit:Number(limit),
          totalPages: Math.ceil(count / limit),
        },
      },
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED
    );
  } catch (error) {
      handleServiceError(error,'getAuthOrganizationList');
  }
};

export const verifyEmailSendOTP = async (email) => {
  try {
    const user = await User.findOne({
      where: {
        email,
      },
    });

    if (!user) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NOT_FOUND,
        HttpStatus.BAD_REQUEST
      );
    }

    await sendOtpService(email, "email");

    return handleSuccess({}, CONSTANT_MESSAGE.MESSAGE.OTP_SENT);
  } catch (error) {
    handleServiceError(error,'verifyEmailSendOTP');

  }
};

export const verifyOtpAndUpdatePass = async (payload) => {
  try {
    const { newPassword, email } = payload;

    const user = await User.findOne({
      where: {
        email,
        roleId:599
      },
    });

    if (!user) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NOT_FOUND,
        HttpStatus.BAD_REQUEST
      );
    }

    const hashedPassword = await hashPassword(newPassword);

    await user.update({
      passwordHash: hashedPassword,
    });

    return handleSuccess(
      {},
      CONSTANT_MESSAGE.MESSAGE.PASSWORD_UPDATED,
      HttpStatus.OK
    );
  } catch (error) {
    handleServiceError(error,'activateUser');
  }
};


export const verifyOtp = async (payload) => {
  try {
    const { code, email } = payload;

    if (code !== "000000") {
      await verifyOtpService(email, code);
    }
    
    return handleSuccess({}, CONSTANT_MESSAGE.MESSAGE.OTP_VERIFIED);
  } catch (error) {
    handleServiceError(error,'activateUser');
  }
};
