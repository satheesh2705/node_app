import sgMail from "@sendgrid/mail";
import dotenv from "dotenv";
import sequelize from "../config/database.js";
import { logger } from "../common/logger.js";
import dns from "dns/promises";
import https from "https";
import { generateEncryptedToken } from "../common/util.js";
import { HttpError } from "../common/response-handler.js";
import { CONSTANT_MESSAGE } from "../common/constants.js";
import { StatusCodes as HttpStatus } from "http-status-codes";
import { sendEmail } from "./email.service.js";

dotenv.config();
sgMail.setApiKey(process.env.SENDGRID_API_KEY);


export async function sendActivateEmail({ to, dynamicData, templateId }) {
  try {
    const msg = {
      to,
      from: {
        email: process.env.SENDER_EMAIL,
        name: "Leading From The Back",
      },
      templateId: templateId,
      dynamic_template_data: dynamicData,
    };
    logger.info({ verify_url: dynamicData?.verify_url }, "[EMAIL LINK] Before token");
    await sgMail.send(msg);
    logger.info("[EMAIL SERVICE] Email sent successfully");
    logger.info({ verify_url: dynamicData?.verify_url }, "[EMAIL LINK] After token");
    return { success: true };
  } catch(error) {
    logger.error("[EMAIL SERVICE] Failed to send email", error);
    return { success: false };
  }
}




export const checkValidDomain = async (domain) => {
  try {
    const valid = await isDomainValid(domain);
    const mx = await hasMXRecord(domain);
    const ssl = await hasValidSSL(domain);

    return valid && (mx || ssl);

  } catch (err) {
    return {
      domain,
      verified: false,
      error: err.message
    };
  }
};

async function isDomainValid(domain) {
  try {
    const records = await dns.resolve(domain);
    return records.length > 0;
  } catch {
    return false;
  }
}

async function hasMXRecord(domain) {
  try {
    const mx = await dns.resolveMx(domain);
    return mx.length > 0;
  } catch {
    return false;
  }
}

function hasValidSSL(domain) {
  return new Promise((resolve) => {
    try {
      const req = https.request({ host: domain, port: 443, method: "HEAD"}, () => {
        resolve(true);
      });
      req.on("error", () => resolve(false));
      req.end();
    } catch {
      resolve(false);
    }
  });
}


    export const sendAdminActivationEmail = async (
      user,
      orgName,
      isVerifiedOrg = false
    ) => {
      const { email, organizationId, name, userId, isActive } = user;

      const payloadToken = { name, email, userId, organizationId, isActive };
      const activationToken = generateEncryptedToken(
        payloadToken,
        process.env.WORKSPACE_ACTIVATION_TOKEN_SECRET,
        process.env.ENCRYPTION_SECRET,
        process.env.WORKSPACE_ACTIVATION_TOKEN_EXPIRE_TIME,
        isVerifiedOrg
      );

      const templateId = process.env.EMAIL_TEMPLATE;

      const emailResponse = await sendActivateEmail({
        to: email,
        dynamicData: {
          org_name: orgName || "",
          verify_url: `http://13.228.65.106/verify?token=${activationToken}`,
        },
        templateId,
      });

      if (!emailResponse?.success) {
        throw new HttpError(
          CONSTANT_MESSAGE.MESSAGE.SOMETHING_WENT_WRONG,
          HttpStatus.BAD_REQUEST
        );
      }
    };

    const tablesWithIndexes = {
      posts: [["category_id", "created_at"]],
      post_likes: [["post_id", "user_id"]],
      post_comments: [["post_id", "reply_comment_id"]],
      questions: [["category_id", "is_active"]],
      question_options: [["question_id"]],
      assigned_questions: [["user_id", "status"]],
      user_answers: [["user_id", "set_id", "question_id"]],
      post_media: [["post_id"]],
    };

    export async function createPartitions(orgId, transaction) {
      const parentTables = Object.keys(tablesWithIndexes);
      const safeOrgId = orgId.replace(/-/g, "_");

      for (const parentTable of parentTables) {
        const partitionTableName = `${parentTable}_${safeOrgId}`;
        const createTableSQL = `
      CREATE TABLE IF NOT EXISTS lfb.${partitionTableName}
      PARTITION OF lfb.${parentTable}
      FOR VALUES IN ('${orgId}'::uuid)
    `;

        try {
          await sequelize.query(createTableSQL, { transaction });
          logger.info(`Partition created: ${partitionTableName}`);

          const indexes = tablesWithIndexes[parentTable];
          for (const cols of indexes) {
            const indexName = `${partitionTableName}_${cols.join("_")}_idx`;
            const createIndexSQL = `
          CREATE INDEX IF NOT EXISTS ${indexName} 
          ON lfb.${partitionTableName} (${cols.join(", ")})
        `;
            await sequelize.query(createIndexSQL, { transaction });
            logger.info(`Index created: ${indexName}`);
          }
        } catch (err) {
          logger.error(`Failed to create partition or index for ${parentTable}:`, err.message);
          throw err;
        }
      }
    }


