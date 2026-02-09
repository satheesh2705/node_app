import multer from "multer";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import dotenv from "dotenv";
import { logger } from "./logger.js";

dotenv.config();

const storage = multer.memoryStorage();

/**
 * Create upload middleware for file handling
 * @param {string} fieldName - The name of the file field
 * @param {Object} options - Upload configuration options
 * @param {Array<string>} options.fileTypes - Allowed file types
 * @param {number} options.maxSizeMB - Maximum file size in MB
 * @returns {Function} Express middleware function
 */
export const uploadMiddleware = (fieldName, options = {}) => {
  const allowedTypes = options.fileTypes || [
    "jpeg", "jpg", "png", "gif", "mp4", "mp3", "wav", "mov", "svg",
  ];
  const maxSize = (options.maxSizeMB || 100) * 1024 * 1024;

  const upload = multer({
    storage,
    limits: { fileSize: maxSize },
    fileFilter: (req, file, cb) => {
      const mimetype = file.mimetype.toLowerCase();
      const isAllowed = allowedTypes.some((type) => mimetype.includes(type));
      if (isAllowed) {
        cb(null, true);
      } else {
        cb(new Error(`Unsupported file type: ${file.mimetype}`), false);
      }
    },
  }).single(fieldName);

  return (req, res, next) => {
    upload(req, res, (error) => {
      if (error) {
        logger.error("File upload error:", error);

        let message = "File upload failed";
        if (error.code === "LIMIT_FILE_SIZE") {
          message = `File too large. Max size allowed is ${options.maxSizeMB || 100}MB`;
        } else if (error.message) {
          message = error.message;
        }

        return res.status(400).json({
          statusCode: 400,
          status: "error",
          message,
          data: null,
        });
      }
      next(); 
    });
  };
};


const s3 = new S3Client({
  region: process.env.S3_REGION,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
  },
});

/**
 * Upload file to AWS S3 bucket
 * @param {Object} file - File object with buffer and mimetype
 * @param {string} id - Unique identifier for the file
 * @returns {Promise<string>} S3 URL of uploaded file
 */
export const uploadToS3 = async (file, id) => {
  try {
    const params = {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: `${id}`, 
      Body: file.buffer, 
      ContentType: file.mimetype,
    };
    await s3.send(new PutObjectCommand(params));
    return `https://${params.Bucket}.s3.amazonaws.com/${params.Key}`;
  } catch (error) {
    logger.error("s3 catch" + JSON.stringify(error));
    return undefined;
  }
};


export const  handleFileUploads = async (fileList, organizationId) => {
  if (!fileList) return [];
  return Promise.all(
    fileList.map(async (file) => {
      const safeName = sanitizeFileName(file.originalname, 15);
      const key = `${organizationId}/post/${Date.now()}/${safeName}`;
      const url = await uploadToS3(file, key);

      return { media_url: url, media_type: file.mimetype };
    })
  );
};



export function sanitizeFileName(name, maxLength = 20) {
  const parts = name.split(".");
  const ext = parts.length > 1 ? "." + parts.pop() : "";
  let base = parts.join(".");

  base = base.replace(/[^a-zA-Z0-9._-]/g, "_");

  if (base.length > maxLength) {
    base = base.slice(0, maxLength);
  }

  return base + ext;
}
