import Joi from 'joi';

/**
 * Common validation schemas and utilities
 */

export const commonSchemas = {
  objectId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).message('Invalid ObjectId format'),
  email: Joi.string().email().lowercase().trim(),
  password: Joi.string().min(8).pattern(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/
  ).message('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  
  pagination: {
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
  },
};

export const validateSchema = (schema: Joi.Schema, data: any) => {
  const { error, value } = schema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
  
  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message,
    }));
    
    throw new Error(`Validation failed: ${JSON.stringify(errors)}`);
  }
  
  return value;
};

export const createValidationMiddleware = (schema: Joi.Schema, property: 'body' | 'query' | 'params' = 'body') => {
  return (req: any, res: any, next: any) => {
    try {
      const validated = validateSchema(schema, req[property]);
      req[property] = validated;
      next();
    } catch (error) {
      res.status(400).json({
        error: 'Validation Error',
        message: (error as Error).message,
      });
    }
  };
};
