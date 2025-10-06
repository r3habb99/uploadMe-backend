import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain } from 'express-validator';
import Joi from 'joi';
import { CustomError } from '@/middleware/error';

/**
 * Middleware to handle express-validator validation results
 */
export const handleValidationErrors = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: (error as any).param,
      message: error.msg,
      value: (error as any).value,
    }));
    
    const error = new CustomError('Validation failed', 400);
    (error as any).details = formattedErrors;
    
    return next(error);
  }
  
  next();
};

/**
 * Utility function to run validation chains
 */
export const validate = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Run all validations
    await Promise.all(validations.map(validation => validation.run(req)));
    
    // Check for validation errors
    handleValidationErrors(req, res, next);
  };
};

/**
 * Common validation middleware for pagination
 */
export const validatePagination = validate([
  // Add express-validator chains here when implementing
]);

/**
 * Common validation middleware for ObjectId parameters
 */
export const validateObjectId = (paramName: string = 'id') => {
  return validate([
    // Add express-validator chain for ObjectId validation
  ]);
};

// Joi-based validation middleware
export interface ValidationOptions {
  allowUnknown?: boolean;
  stripUnknown?: boolean;
}

export const validateBody = (schema: Joi.ObjectSchema, options: ValidationOptions = {}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, {
      allowUnknown: options.allowUnknown || false,
      stripUnknown: options.stripUnknown || true,
      abortEarly: false,
    });

    if (error) {
      const errorMessage = error.details.map(detail => detail.message).join(', ');
      return next(new CustomError(errorMessage, 400));
    }

    req.body = value;
    next();
  };
};

export const validateQuery = (schema: Joi.ObjectSchema, options: ValidationOptions = {}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.query, {
      allowUnknown: options.allowUnknown || false,
      stripUnknown: options.stripUnknown || true,
      abortEarly: false,
    });

    if (error) {
      const errorMessage = error.details.map(detail => detail.message).join(', ');
      return next(new CustomError(errorMessage, 400));
    }

    req.query = value;
    next();
  };
};

export const validateParams = (schema: Joi.ObjectSchema, options: ValidationOptions = {}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.params, {
      allowUnknown: options.allowUnknown || false,
      stripUnknown: options.stripUnknown || true,
      abortEarly: false,
    });

    if (error) {
      const errorMessage = error.details.map(detail => detail.message).join(', ');
      return next(new CustomError(errorMessage, 400));
    }

    req.params = value;
    next();
  };
};

export const validateMongoId = (paramName: string = 'id') => {
  const schema = Joi.object({
    [paramName]: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        'string.pattern.base': `Invalid ${paramName} format`,
        'any.required': `${paramName} is required`,
      }),
  });

  return validateParams(schema);
};

export const validateFile = (options: {
  required?: boolean;
  maxSize?: number;
  allowedTypes?: string[];
  fieldName?: string;
} = {}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const {
      required = true,
      maxSize = 10 * 1024 * 1024, // 10MB
      allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'video/mp4', 'application/pdf'],
      fieldName = 'file',
    } = options;

    const file = req.file;

    if (required && !file) {
      return next(new CustomError(`${fieldName} is required`, 400));
    }

    if (file) {
      // Check file size
      if (file.size > maxSize) {
        return next(new CustomError(`File size cannot exceed ${maxSize / (1024 * 1024)}MB`, 400));
      }

      // Check file type
      if (!allowedTypes.includes(file.mimetype)) {
        return next(new CustomError(`File type ${file.mimetype} is not allowed`, 400));
      }
    }

    next();
  };
};
