import multer from 'multer';
import path from 'path';
import { Request, RequestHandler } from 'express';
import { serverConfig } from '@/config';
import { generateUniqueFilename, ensureDirectoryExists, isAllowedFileType } from '@/utils/file';
import { CustomError } from '@/middleware/error';

// Configure multer storage
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    try {
      await ensureDirectoryExists(serverConfig.upload.uploadPath);
      cb(null, serverConfig.upload.uploadPath);
    } catch (error) {
      cb(error as Error, '');
    }
  },
  filename: (req, file, cb) => {
    const uniqueName = generateUniqueFilename(file.originalname);
    cb(null, uniqueName);
  },
});

// File filter function
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (isAllowedFileType(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new CustomError(`File type ${file.mimetype} is not allowed`, 400));
  }
};

// Configure multer
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: serverConfig.upload.maxFileSize,
    files: serverConfig.upload.maxFilesPerRequest,
  },
});

// Middleware for single file upload
export const uploadSingle = (fieldName: string = 'file'): RequestHandler => {
  return upload.single(fieldName);
};

// Middleware for multiple file upload
export const uploadMultiple = (fieldName: string = 'files', maxCount?: number): RequestHandler => {
  return upload.array(fieldName, maxCount || serverConfig.upload.maxFilesPerRequest);
};

// Middleware for multiple fields with files
export const uploadFields = (fields: { name: string; maxCount?: number }[]): RequestHandler => {
  return upload.fields(fields);
};

// Error handling middleware for multer errors
export const handleUploadError = (error: any, req: Request, res: any, next: any) => {
  if (error instanceof multer.MulterError) {
    let message = 'File upload error';
    let statusCode = 400;
    
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        message = `File too large. Maximum size is ${serverConfig.upload.maxFileSize} bytes`;
        break;
      case 'LIMIT_FILE_COUNT':
        message = `Too many files. Maximum is ${serverConfig.upload.maxFilesPerRequest} files`;
        break;
      case 'LIMIT_UNEXPECTED_FILE':
        message = 'Unexpected file field';
        break;
      case 'LIMIT_PART_COUNT':
        message = 'Too many parts';
        break;
      case 'LIMIT_FIELD_KEY':
        message = 'Field name too long';
        break;
      case 'LIMIT_FIELD_VALUE':
        message = 'Field value too long';
        break;
      case 'LIMIT_FIELD_COUNT':
        message = 'Too many fields';
        break;
      default:
        message = error.message;
    }
    
    return res.status(statusCode).json({
      error: 'Upload Error',
      message,
    });
  }
  
  next(error);
};
