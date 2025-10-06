import Joi from 'joi';
import { UserRole } from '@/types/common';

export const createUserSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required',
    }),
  
  password: Joi.string()
    .min(8)
    .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]'))
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'any.required': 'Password is required',
    }),
  
  role: Joi.number()
    .valid(...Object.values(UserRole))
    .optional()
    .messages({
      'any.only': 'Invalid user role',
    }),
  
  profile: Joi.object({
    firstName: Joi.string()
      .trim()
      .min(1)
      .max(50)
      .optional(),
    
    lastName: Joi.string()
      .trim()
      .min(1)
      .max(50)
      .optional(),
    
    phoneNumber: Joi.string()
      .pattern(/^[\+]?[1-9][\d]{0,15}$/)
      .optional()
      .messages({
        'string.pattern.base': 'Please provide a valid phone number',
      }),
    
    bio: Joi.string()
      .trim()
      .max(500)
      .optional()
      .messages({
        'string.max': 'Bio cannot exceed 500 characters',
      }),
    
    dateOfBirth: Joi.date()
      .max('now')
      .optional()
      .messages({
        'date.max': 'Date of birth cannot be in the future',
      }),
    
    location: Joi.string()
      .trim()
      .max(100)
      .optional()
      .messages({
        'string.max': 'Location cannot exceed 100 characters',
      }),
  }).optional(),
});

export const updateUserSchema = Joi.object({
  email: Joi.string()
    .email()
    .optional()
    .messages({
      'string.email': 'Please provide a valid email address',
    }),
  
  role: Joi.number()
    .valid(...Object.values(UserRole))
    .optional()
    .messages({
      'any.only': 'Invalid user role',
    }),
  
  isActive: Joi.boolean()
    .optional(),
  
  profile: Joi.object({
    firstName: Joi.string()
      .trim()
      .min(1)
      .max(50)
      .optional(),
    
    lastName: Joi.string()
      .trim()
      .min(1)
      .max(50)
      .optional(),
    
    phoneNumber: Joi.string()
      .pattern(/^[\+]?[1-9][\d]{0,15}$/)
      .optional()
      .messages({
        'string.pattern.base': 'Please provide a valid phone number',
      }),
    
    bio: Joi.string()
      .trim()
      .max(500)
      .optional()
      .messages({
        'string.max': 'Bio cannot exceed 500 characters',
      }),
    
    dateOfBirth: Joi.date()
      .max('now')
      .optional()
      .messages({
        'date.max': 'Date of birth cannot be in the future',
      }),
    
    location: Joi.string()
      .trim()
      .max(100)
      .optional()
      .messages({
        'string.max': 'Location cannot exceed 100 characters',
      }),
    
    profilePicture: Joi.string()
      .uri()
      .optional()
      .messages({
        'string.uri': 'Profile picture must be a valid URL',
      }),
  }).optional(),
});

export const updateProfileSchema = Joi.object({
  firstName: Joi.string()
    .trim()
    .min(1)
    .max(50)
    .optional(),
  
  lastName: Joi.string()
    .trim()
    .min(1)
    .max(50)
    .optional(),
  
  phoneNumber: Joi.string()
    .pattern(/^[\+]?[1-9][\d]{0,15}$/)
    .optional()
    .messages({
      'string.pattern.base': 'Please provide a valid phone number',
    }),
  
  bio: Joi.string()
    .trim()
    .max(500)
    .optional()
    .messages({
      'string.max': 'Bio cannot exceed 500 characters',
    }),
  
  dateOfBirth: Joi.date()
    .max('now')
    .optional()
    .messages({
      'date.max': 'Date of birth cannot be in the future',
    }),
  
  location: Joi.string()
    .trim()
    .max(100)
    .optional()
    .messages({
      'string.max': 'Location cannot exceed 100 characters',
    }),
  
  profilePicture: Joi.string()
    .uri()
    .optional()
    .messages({
      'string.uri': 'Profile picture must be a valid URL',
    }),
});

export const emailCampaignSchema = Joi.object({
  title: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .required()
    .messages({
      'string.min': 'Title cannot be empty',
      'string.max': 'Title cannot exceed 200 characters',
      'any.required': 'Title is required',
    }),
  
  subject: Joi.string()
    .trim()
    .min(1)
    .max(300)
    .required()
    .messages({
      'string.min': 'Subject cannot be empty',
      'string.max': 'Subject cannot exceed 300 characters',
      'any.required': 'Subject is required',
    }),
  
  content: Joi.string()
    .trim()
    .min(1)
    .required()
    .messages({
      'string.min': 'Content cannot be empty',
      'any.required': 'Content is required',
    }),
  
  htmlContent: Joi.string()
    .optional(),
  
  recipientUserIds: Joi.array()
    .items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/))
    .optional()
    .messages({
      'string.pattern.base': 'Invalid user ID format',
    }),
  
  sendToAllUsers: Joi.boolean()
    .optional(),
  
  scheduledAt: Joi.date()
    .min('now')
    .optional()
    .messages({
      'date.min': 'Scheduled time cannot be in the past',
    }),
});

export const getUsersQuerySchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .optional(),
  
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .optional(),
  
  sort: Joi.string()
    .valid('createdAt', 'email', 'role', 'lastLogin')
    .optional(),
  
  order: Joi.string()
    .valid('asc', 'desc')
    .optional(),
  
  email: Joi.string()
    .optional(),
  
  role: Joi.number()
    .valid(...Object.values(UserRole))
    .optional(),
  
  isActive: Joi.boolean()
    .optional(),
  
  search: Joi.string()
    .optional(),
  
  createdAfter: Joi.date()
    .optional(),
  
  createdBefore: Joi.date()
    .optional(),
});
