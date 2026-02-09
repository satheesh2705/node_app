import { CONSTANT_MESSAGE } from "../common/constants.js";
import {
  generateEncryptedToken,
  handleSuccess,
  hashPassword,
  isEmailFromDomain,
  removeUndefined,
} from "../common/util.js";
import Organization from "../models/organization.model.js";
import { StatusCodes as HttpStatus } from "http-status-codes";
import { checkValidDomain, createPartitions, sendActivateEmail, sendAdminActivationEmail } from "./public.service.js";
import dotenv from "dotenv";
import User from "../models/user.model.js";
import { HttpError } from "../common/response-handler.js";
import { Op, fn, col, literal } from "sequelize";
import Category from "../models/category.model.js";
import Post from "../models/post.model.js";
import { v4 as uuidv4 } from "uuid";
import { uploadToS3 } from "../common/media-handler.js";
import sequelize from "../config/database.js";
import OrganizationDomain from "../models/organization-domain.model.js";
import { handleServiceError, handleTransactionError } from "../common/error-utils.js";

dotenv.config();


export const createOrganization = async (
  adminEmail,
  adminName,
  orgInfo,
  file,
  origin
) => {
  const transaction = await sequelize.transaction();

  try {
    const domains = orgInfo.domains || [];

      const results = await Promise.all(domains.map(d => checkValidDomain(d)));
      results.forEach((valid, idx) => {
        if (!valid) {
          throw new HttpError(
            CONSTANT_MESSAGE.MESSAGE.ORGANIZATION_DOMAIN_UNAUTHORIZED + `: ${domains[idx]}`,
            HttpStatus.BAD_REQUEST
          );
        }
      });


    const existingDomains = await OrganizationDomain.findAll({
      where: {
        domainName: domains
      },
      transaction
    });

    if (existingDomains?.length) {
      const dupDomains = existingDomains.map(d => d.domainName).join(", ");
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.DOMAIN_ALREADY_EXIST + `: ${dupDomains}`,
        HttpStatus.BAD_REQUEST
      );
    }

    let logoUrl;
    const orgId = uuidv4();
    if (file) {
      logoUrl = await uploadToS3(file, orgId);
    }

    const organization = await Organization.create(
      {
        ...orgInfo,
        organizationId: orgId,
        logoUrl: logoUrl,
        status: 0,
      },
      { transaction }
    );

    const domainRecords = domains.map(domain => ({
      domainName: domain,
      organizationId: orgId
    }));

    await OrganizationDomain.bulkCreate(domainRecords, { transaction });

    const existingUser = await User.findOne({
      where: { email: adminEmail, isDeleted: false },
      transaction,
    });
    if (existingUser) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.USER_WITH_EMAIL_EXISTS,
        HttpStatus.BAD_REQUEST
      );
    }

    const user = await User.create(
      {
        name: adminName,
        email: adminEmail,
        roleId: 549,
        organizationId: organization.organizationId,
      },
      { transaction }
    );

    await createPartitions(organization.organizationId, transaction);

    const { email, organizationId, name, userId, isActive } = user.dataValues;
    const payload = { name, email, userId, organizationId, isActive };

    const activationToken = generateEncryptedToken(
      payload,
      process.env.WORKSPACE_ACTIVATION_TOKEN_SECRET,
      process.env.ENCRYPTION_SECRET,
      process.env.WORKSPACE_ACTIVATION_TOKEN_EXPIRE_TIME
    );

    const templateId = process.env.EMAIL_TEMPLATE;
    const emailResponse = await sendActivateEmail({
      to: adminEmail,
      dynamicData: {
        org_name: orgInfo?.name,
        verify_url: `${origin}/verify?token=${activationToken}`,
      },
      templateId,
    });

    if (!emailResponse?.success) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.SOMETHING_WENT_WRONG,
        HttpStatus.BAD_REQUEST
      );
    }

    await transaction.commit();

    return handleSuccess(
      organization,
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_CREATED,
      HttpStatus.CREATED
    );

  } catch (err) {
    await handleTransactionError(transaction, err, "createOrganization");  
  }
};

export const activateOrganization = async (orgInfo, { password }) => {
  const transaction = await sequelize.transaction();
  try {
    const { userId, organizationId, isVerifiedOrg } = orgInfo; 

    const organization = await Organization.findOne({
      where: { organizationId },
      transaction, 
    });

    if (!organization) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.ORG_NOT_FOUND,
        HttpStatus.NOT_FOUND
      );
    }

    let user = await User.findOne({
      where: { userId, organizationId, roleId: 549, isDeleted: false },
      transaction,
    });

    if (!user) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.USER_NOT_FOUND,
        HttpStatus.NOT_FOUND
      );
    }

    user.passwordHash = await hashPassword(password);
    user.isActive = 1;
    await user.save({ transaction });

    if (!organization.status || isVerifiedOrg) {
      organization.status = 1;
      await organization.save({ transaction });
    }

    const { passwordHash, ...userInfo } = user.dataValues;

    // Generate tokens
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

    let orgDetails;
    if (userInfo?.roleId === 549) {
      orgDetails = organization ? organization.get({ plain: true }) : null;
    }

    await transaction.commit();

    return handleSuccess(
      {
        accessToken,
        refreshToken,
        userInfo: {
          name: userInfo?.name,
          email: userInfo?.email,
          role: userInfo?.roleId === 500 ? 'super_admin' : 'org_admin',
        },
        orgInfo: orgDetails,
      },
      CONSTANT_MESSAGE.MESSAGE.LOGIN_SUCCESS,
      HttpStatus.OK
    );

  } catch (error) {
    await handleTransactionError(transaction, err, "activateOrganization");
  }
};

export const getAdminWorkspaceList = async ({
  page,
  limit,
  search = "",
  status,
}) => {
  try {
    page = Number(page) > 0 ? Number(page) : 1;
    limit = Number(limit) > 0 ? Number(limit) : 10;
    const offset = (page - 1) * limit;

    const where = {};
    if (status) {
      where.status = status;
    }
    if (search && search.trim() !== "") {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
      ];
    }

    const { count, rows } = await Organization.findAndCountAll({
        where,
        attributes: [
          "organizationId",
          "name",
          "description",
          "status",
          "logoUrl",

          [fn("COUNT", col("Users.user_id")), "totalUsers"],
          [
            fn(
              "SUM",
              literal(`CASE WHEN "Users"."is_active" = 1 THEN 1 ELSE 0 END`)
            ),
            "activeUsers",
          ],
          [
            fn(
              "SUM",
              literal(`CASE WHEN "Users"."is_active" = 0 THEN 1 ELSE 0 END`)
            ),
            "inactiveUsers",
          ],


        ],
        include: [
          {
            model: User,
            attributes: [], 
            required: false,
            where: { roleId: 549 },
          },
           {
            model: OrganizationDomain,
            attributes: ["domainName"],
            required: false,
          },
        ],
        group: ["Organization.organization_id", "OrganizationDomains.domain_id"],
        limit,
        offset,
        subQuery: false,
        order: [["createdAt", "DESC"]],
      });


    return handleSuccess(
      {
        data: rows,
        pagination: {
          total: count.length,
          page,
          limit,
          totalPages: Math.ceil(count.length / limit),
        },
      },
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED
    );
  } catch (error) {
    handleServiceError(error, 'getAdminWorkspaceList');
  }
};

export const getOrganizationById = async (data) => {
  try {
  
     const orgData = await Organization.findOne({
    attributes: [
      [col("Organization.name"), "orgName"],
      [col("Organization.status"), "status"],
      [col("Organization.logo_url"), "logoUrl"],
    ],
    include: [
      {
        model: User,
        attributes: ["userId", "name", "email", "profileUrl"],
        where: { roleId: 549 },
        required: false,
      },
      {
        model: OrganizationDomain,
        attributes: ["domainId", "domainName"],
        required: false,
      },
    ],
    where: {
      organizationId: data?.id,
    },
    distinct: true, 
  });

    if (!orgData) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NOT_FOUND,
        HttpStatus.CONFLICT
      );
    }

    return handleSuccess(
      {
        data: orgData,
      },
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED
    );
  } catch (error) {
    handleServiceError(error, 'getOrganizationById');
  }
};

export const createCategory = async (payload, file) => {
  try {
    const existing = await Category.findOne({
      where: { categoryName: payload?.categoryName},
    });

    if (existing) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NAME_ALREADY_EXIST,
        HttpStatus.CONFLICT
      );
    }

      let iconUrl,
      categoryId = uuidv4();

    if (file) {
      iconUrl = await uploadToS3(file, categoryId);
      if(!iconUrl){
        throw new HttpError(CONSTANT_MESSAGE.MESSAGE.FILE_UPLOAD_FAILED, HttpStatus.BAD_REQUEST)
      }
    }

    const categoryInfo = await Category.create(
      removeUndefined({
        categoryId: categoryId,
        categoryName: payload?.categoryName,
        description: payload?.description,
        status: payload?.status,
        iconUrl: iconUrl,
      })
    );

    return handleSuccess(
      categoryInfo,
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_CREATED,
      HttpStatus.CREATED
    );
  } catch (error) {
    handleServiceError(error, 'createCategory');
  }
};

export const updateCategory = async (payload, file) => {
  try {
    const existing = await Category.findOne({
      where: { categoryId: payload?.categoryId },
    });

    if (!existing) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NOT_FOUND,
        HttpStatus.CONFLICT
      );
    }

    let finalIconUrl = payload?.iconUrl;
    if (file) {
      const uploadedIconUrl  = await uploadToS3(file, payload?.categoryId);
      if(!uploadedIconUrl ){
        throw new HttpError(CONSTANT_MESSAGE.MESSAGE.FILE_UPLOAD_FAILED, HttpStatus.BAD_REQUEST)
      }
      finalIconUrl = uploadedIconUrl
    }

    const categoryInfo = await Category.update(
      removeUndefined({
        categoryName: payload?.categoryName,
        description: payload?.description,
        status: Number(payload?.status),
        iconUrl: finalIconUrl,
      }),
      {
        where: { categoryId: payload?.categoryId },
      }
    );

    return handleSuccess(
      categoryInfo,
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_UPDATED,
      HttpStatus.CREATED
    );
  } catch (error) {
    handleServiceError(error, 'createCategory');
  }
};

export const getTopCategory = async () => {
  try {

    const categoryInfo = await Post.findAll({
      attributes: [
        ["category_id", "categoryId" ],
        [col("Category.category_name"), "categoryName"], 
        [fn("COUNT", col("Post.post_id")), "postCount"],
      ],
      include: [
        {
          model: Category,
          attributes: [],
          required: true,
        },
      ],
      group: ["Post.category_id", "Category.category_id"],
      order: [[literal('"postCount"'), "DESC"]], 
      limit: 3,
    });


    return handleSuccess(
      categoryInfo,
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED,
      HttpStatus.CREATED
    );
  } catch (error) {
    handleServiceError(error, 'topCategory');
  }
};

export const updateOrganization = async (file, payload) => {

  const transaction = await sequelize.transaction();

  try {
    const { name, description, organizationId, adminEmail, adminName, iconUrl, domains, status } = payload;

    const organization = await Organization.findByPk(organizationId, { transaction });
    if (!organization) {
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.NOT_FOUND, HttpStatus.NOT_FOUND);
    }

    const existingOrgDomains = await OrganizationDomain.findAll({
      where: { organizationId },
      attributes: ["domainName"],
      transaction
    });
    const existingDomainNames = existingOrgDomains.map(d => d.domainName);
    const newDomains = domains.filter(d => !existingDomainNames.includes(d));

    if (existingDomainNames.length + newDomains.length > 2) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.MAX_TWO_DOMAINS_ALLOWED,
        HttpStatus.BAD_REQUEST
      );
    }

    if (newDomains.length) {
      const conflictingDomains = await OrganizationDomain.findAll({
        where: {
          domainName: newDomains,
          organizationId: { [Op.ne]: organizationId }
        },
        attributes: ["domainName"]
      });

      if (conflictingDomains.length) {
        const dupDomains = conflictingDomains.map(d => d.domainName).join(", ");
        throw new HttpError(
          CONSTANT_MESSAGE.MESSAGE.DOMAIN_ALREADY_EXIST + `: ${dupDomains}`,
          HttpStatus.BAD_REQUEST
        );
      }

      for (const domain of newDomains) {
        const valid = await checkValidDomain(domain);
        if (!valid) {
          throw new HttpError(
            CONSTANT_MESSAGE.MESSAGE.ORGANIZATION_DOMAIN_UNAUTHORIZED + `: ${domain}`,
            HttpStatus.BAD_REQUEST
          );
        }
      }

      const domainRecords = newDomains.map(domain => ({
        domainName: domain,
        organizationId
      }));
      await OrganizationDomain.bulkCreate(domainRecords, { transaction });
    }

    const oldAdmin = await User.findOne({
      where: { 
        organizationId, 
        roleId: 549, 
        isDeleted: { [Op.not]: true } 
      },
      transaction,
    });

    let isNewAdmin = false;
    if (adminEmail && oldAdmin?.email !== adminEmail) {
      const existingAdmin = await User.findOne({ where: { email: adminEmail }, transaction });
      if (existingAdmin) {
        throw new HttpError(CONSTANT_MESSAGE.MESSAGE.USER_WITH_EMAIL_EXISTS, HttpStatus.CONFLICT);
      }

      const domainList = [...existingDomainNames, ...newDomains];
      if (!domainList.some(d => isEmailFromDomain(adminEmail, d))) {
        throw new HttpError(
          CONSTANT_MESSAGE.MESSAGE.EMAIL_MUST_BELONG_DOMAIN,
          HttpStatus.BAD_REQUEST
        );
      }

      isNewAdmin = true;
    }

    let logoUrl = iconUrl;
    if (file) {
      logoUrl = await uploadToS3(file, organizationId);
    }

    await organization.update({ name, description, logoUrl, status:Number(status) }, { transaction });

    if (isNewAdmin) {
      let newAdmin;

      if (organization.status === 0) {
        if (oldAdmin) {
          oldAdmin.isDeleted = true;
          await oldAdmin.save({ transaction });
        }

        newAdmin = await User.create(
          {
            organizationId,
            roleId: 549,
            name: adminName || '',
            email: adminEmail,
            isActive: 0,
          },
          { transaction }
        );

        await sendAdminActivationEmail(newAdmin?.dataValues, organization.name);

      } else {
        const existingOrgUser = await User.findOne({
          where: { organizationId, email: adminEmail, isDeleted: false },
          transaction,
        });

        if (existingOrgUser) {
          await existingOrgUser.update({ roleId: 549, isActive: 0 }, { transaction });
          await sendAdminActivationEmail(existingOrgUser?.dataValues, organization.name, true);

        } else {
          newAdmin = await User.create(
            {
              organizationId,
              roleId: 549,
              name: adminName || '',
              email: adminEmail,
              isActive: 0,
            },
            { transaction }
          );

         await sendAdminActivationEmail(newAdmin?.dataValues, organization.name, true);
   
        }

        if (oldAdmin) {
          oldAdmin.isDeleted = true;
          await oldAdmin.save({ transaction });
        }
      }
    }

    await transaction.commit();
    return handleSuccess(
      { organization },
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_UPDATED,
      HttpStatus.OK
    );

  } catch (err) {
    await handleTransactionError(transaction, err, "updateOrganization");
  }
};

export const deleteCategory = async (categoryId) => {
  try {
    const category = await Category.findOne({
      where: { categoryId },
    });

    if (!category) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NOT_FOUND,
        HttpStatus.NOT_FOUND
      );
    }

    await category.destroy();

    return handleSuccess(
      null,
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_DELETED,
      HttpStatus.OK
    );
  } catch (error) {
    handleServiceError(error, 'deleteCategory');
  }
};

export const deleteOrganization = async (organizationId) => {
  const transaction = await sequelize.transaction();
  try {
    const organization = await Organization.findOne({
      where: { organizationId },
      transaction,
    });

    if (!organization) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NOT_FOUND,
        HttpStatus.NOT_FOUND
      );
    }

    await User.update(
      { isDeleted: true },
      {
        where: { organizationId, isDeleted: { [Op.not]: true } },
        transaction,
      }
    );

    await organization.destroy({ transaction });

    await transaction.commit();

    return handleSuccess(
      null,
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_DELETED,
      HttpStatus.OK
    );
  } catch (error) {
    await handleTransactionError(transaction, error, 'deleteOrganization' )
  }
};
