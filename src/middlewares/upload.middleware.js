import multer from 'multer';
import path from 'path';
import { ALLOWED_FILE, MAX_SIZE } from '../common/constants.js';
import { HttpError } from '../common/response-handler.js';
import { StatusCodes as HttpStatus } from "http-status-codes";



const storage = multer.memoryStorage();

export const uploadWithValidation = (req, res, next) => {
  const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const allowed = ALLOWED_FILE[file.fieldname] || [];

      if (!allowed.includes(ext)) {
        return cb(
          new HttpError(
            `Invalid file type for ${file.fieldname}. Allowed: ${allowed.join(", ")}`, HttpStatus.BAD_REQUEST
          )
        );
      }

      cb(null, true);
    },
  }).fields([
    { name: "imageFile", maxCount: 5 },
    { name: "videoFile", maxCount: 3 },
    { name: "audioFile", maxCount: 3 },
  ]);

  upload(req, res, (err) => {
    if (err) {
      return res.status(400).json({ statusCode:400, message: err?.message });
    }

    if (req.files) {
      for (const field in req.files) {
        for (const file of req.files[field]) {
          if (file.size > MAX_SIZE[field]) {
            return res.status(400).json({
              error: `One of the ${field.replace("File", "").toLowerCase()} files exceeds the allowed limit (${Math.floor(
                MAX_SIZE[field] / 1024 / 1024
              )}MB).`,
            });
          }
        }
      }
    }

    next();
  });
};

