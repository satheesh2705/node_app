import dotenv from "dotenv";
import nodemailer from "nodemailer";
import { logger } from "../common/logger.js";
dotenv.config();

export const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SENDER_EMAIL,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
});


export const sendEmail = async ({ to, subject, html }) => {
  try {
    const info = await transporter.sendMail({
      from: process.env.SENDER_EMAIL,
      to,
      subject,
      html,
    });

    if(info?.messageId){
        logger.info("Email sent Successfully")
        return info.messageId
    }
    
  } catch (error) {
    console.error("Email send failed:", error);
    throw error;
  }
};


export const getTemplateForInviteOrgAdmin = (dynamicData) => {
    logger.info("Verify link", dynamicData?.verify_url )
    const   html = `
<div style="font-family: Arial, Helvetica, sans-serif; background:#f9fafb; padding:24px;">
  <div style="max-width:520px; margin:0 auto; background:#ffffff; padding:24px; border-radius:8px;">

    <!-- App Name -->
    <h2 style="color:#111827; margin-bottom:8px;">LFB</h2>

    <!-- Title -->
    <h3 style="color:#2563eb; margin-top:0;">
      You’re invited as an Organization Admin
    </h3>

    <!-- Message -->
    <p style="color:#374151; font-size:14px; line-height:1.6;">
      You have been invited to join 
      <strong>${dynamicData?.org_name}</strong> 
      on LFB as an Organization Admin.
    </p>

    <p style="color:#374151; font-size:14px; line-height:1.6;">
      Click the button below to verify your email and get started.
    </p>

    <!-- Button -->
    <div style="text-align:center; margin:32px 0;">
      <a href="${dynamicData?.verify_url}"
         style="
           background:#2563eb;
           color:#ffffff;
           text-decoration:none;
           padding:12px 24px;
           border-radius:6px;
           font-size:14px;
           font-weight:600;
           display:inline-block;
         ">
        Verify & Join LFB
      </a>
    </div>

    <!-- Footer -->
    <p style="color:#6b7280; font-size:12px; text-align:center;">
      This link is valid for 24 hours.
    </p>

    <hr style="border:none; border-top:1px solid #e5e7eb; margin:24px 0;" />

    <p style="color:#9ca3af; font-size:11px; text-align:center;">
      If you did not expect this invitation, you can safely ignore this email.
      <br />
      © 2025 LFB Inc.
    </p>

  </div>
</div>
`;


return html
}
