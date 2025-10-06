import Joi from 'joi';
import { MediaPrivacy, MediaType, MediaApprovalStatus } from '@/types/common';

export const uploadMediaSchema = Joi.object({
  privacy: Joi.string()
    .valid(...Object.values(MediaPrivacy))
    .optional()
    .messages({
      'any.only': 'Invalid privacy setting',
    }),

  description: Joi.string()
    .trim()
    .max(1000)
    .optional()
    .messages({
      'string.max': 'Description cannot exceed 1000 characters',
    }),

  tags: Joi.string()
    .optional(), // Will be parsed as JSON array

  // Allow title field but ignore it (for backward compatibility)
  title: Joi.string()
    .optional(),
}).options({ allowUnknown: false });

export const updateMediaSchema = Joi.object({
  privacy: Joi.string()
    .valid(...Object.values(MediaPrivacy))
    .optional()
    .messages({
      'any.only': 'Invalid privacy setting',
    }),
  
  description: Joi.string()
    .trim()
    .max(1000)
    .optional()
    .messages({
      'string.max': 'Description cannot exceed 1000 characters',
    }),
  
  tags: Joi.array()
    .items(Joi.string().trim().min(1).max(50))
    .max(10)
    .optional()
    .messages({
      'array.max': 'Cannot have more than 10 tags',
      'string.min': 'Tag cannot be empty',
      'string.max': 'Tag cannot exceed 50 characters',
    }),
});

export const getMediaQuerySchema = Joi.object({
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
    .valid('createdAt', 'originalName', 'size', 'downloadCount', 'likesCount')
    .optional(),
  
  order: Joi.string()
    .valid('asc', 'desc')
    .optional(),
  
  uploadedBy: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional()
    .messages({
      'string.pattern.base': 'Invalid user ID format',
    }),
  
  privacy: Joi.string()
    .valid(...Object.values(MediaPrivacy))
    .optional(),
  
  approvalStatus: Joi.string()
    .valid(...Object.values(MediaApprovalStatus))
    .optional(),
  
  mediaType: Joi.string()
    .valid(...Object.values(MediaType))
    .optional(),
  
  tags: Joi.string()
    .optional(), // Comma-separated string
  
  search: Joi.string()
    .optional(),
  
  createdAfter: Joi.date()
    .optional(),
  
  createdBefore: Joi.date()
    .optional(),
});

export const addCommentSchema = Joi.object({
  content: Joi.string()
    .trim()
    .min(1)
    .max(1000)
    .required()
    .messages({
      'string.min': 'Comment cannot be empty',
      'string.max': 'Comment cannot exceed 1000 characters',
      'any.required': 'Comment content is required',
    }),
  
  parentCommentId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .optional()
    .messages({
      'string.pattern.base': 'Invalid comment ID format',
    }),
});

export const updateCommentSchema = Joi.object({
  content: Joi.string()
    .trim()
    .min(1)
    .max(1000)
    .required()
    .messages({
      'string.min': 'Comment cannot be empty',
      'string.max': 'Comment cannot exceed 1000 characters',
      'any.required': 'Comment content is required',
    }),
});

export const getCommentsQuerySchema = Joi.object({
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
    .valid('createdAt', 'updatedAt')
    .optional(),
  
  order: Joi.string()
    .valid('asc', 'desc')
    .optional(),
});

export const approveRequestSchema = Joi.object({
  notes: Joi.string()
    .trim()
    .max(500)
    .optional()
    .messages({
      'string.max': 'Notes cannot exceed 500 characters',
    }),
});

export const rejectRequestSchema = Joi.object({
  reason: Joi.string()
    .trim()
    .min(1)
    .max(500)
    .required()
    .messages({
      'string.min': 'Rejection reason cannot be empty',
      'string.max': 'Rejection reason cannot exceed 500 characters',
      'any.required': 'Rejection reason is required',
    }),
});

export const bulkApproveSchema = Joi.object({
  mediaIds: Joi.array()
    .items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/))
    .min(1)
    .max(50)
    .required()
    .messages({
      'array.min': 'At least one media ID is required',
      'array.max': 'Cannot process more than 50 media items at once',
      'string.pattern.base': 'Invalid media ID format',
      'any.required': 'Media IDs are required',
    }),
  
  notes: Joi.string()
    .trim()
    .max(500)
    .optional()
    .messages({
      'string.max': 'Notes cannot exceed 500 characters',
    }),
});

export const bulkRejectSchema = Joi.object({
  mediaIds: Joi.array()
    .items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/))
    .min(1)
    .max(50)
    .required()
    .messages({
      'array.min': 'At least one media ID is required',
      'array.max': 'Cannot process more than 50 media items at once',
      'string.pattern.base': 'Invalid media ID format',
      'any.required': 'Media IDs are required',
    }),
  
  reason: Joi.string()
    .trim()
    .min(1)
    .max(500)
    .required()
    .messages({
      'string.min': 'Rejection reason cannot be empty',
      'string.max': 'Rejection reason cannot exceed 500 characters',
      'any.required': 'Rejection reason is required',
    }),
});
