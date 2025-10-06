import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain } from 'express-validator';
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
      field: error.param,
      message: error.msg,
      value: error.value,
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
