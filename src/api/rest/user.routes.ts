import { Router } from 'express';
import { UserController } from '@/controllers/rest';
import { authenticate, requireAdmin, requireUser } from '@/middleware/auth';
import { validateBody, validateQuery, validateMongoId } from '@/middleware/validation';
import {
  createUserSchema,
  updateUserSchema,
  updateProfileSchema,
  emailCampaignSchema,
  getUsersQuerySchema,
} from '@/schemas/validation/user.schema';

const router: Router = Router();

/**
 * @route   GET /api/v1/users/stats
 * @desc    Get user statistics
 * @access  Admin only
 */
router.get('/stats', authenticate, requireAdmin, UserController.getUserStats);

/**
 * @route   PUT /api/v1/users/profile
 * @desc    Update own profile
 * @access  Private (User/Admin)
 */
router.put('/profile', authenticate, requireUser, validateBody(updateProfileSchema), UserController.updateProfile);

/**
 * @route   GET /api/v1/users
 * @desc    Get all users with filtering and pagination
 * @access  Admin only
 */
router.get('/', authenticate, requireAdmin, validateQuery(getUsersQuerySchema), UserController.getUsers);

/**
 * @route   POST /api/v1/users
 * @desc    Create a new user
 * @access  Admin only
 */
router.post('/', authenticate, requireAdmin, validateBody(createUserSchema), UserController.createUser);

/**
 * @route   GET /api/v1/users/:userId
 * @desc    Get user by ID
 * @access  Admin only
 */
router.get('/:userId', authenticate, requireAdmin, validateMongoId('userId'), UserController.getUserById);

/**
 * @route   PUT /api/v1/users/:userId
 * @desc    Update user
 * @access  Admin only
 */
router.put('/:userId', authenticate, requireAdmin, validateMongoId('userId'), validateBody(updateUserSchema), UserController.updateUser);

/**
 * @route   DELETE /api/v1/users/:userId
 * @desc    Delete user
 * @access  Admin only
 */
router.delete('/:userId', authenticate, requireAdmin, validateMongoId('userId'), UserController.deleteUser);

/**
 * @route   PUT /api/v1/users/:userId/activate
 * @desc    Activate user
 * @access  Admin only
 */
router.put('/:userId/activate', authenticate, requireAdmin, validateMongoId('userId'), UserController.activateUser);

/**
 * @route   PUT /api/v1/users/:userId/deactivate
 * @desc    Deactivate user
 * @access  Admin only
 */
router.put('/:userId/deactivate', authenticate, requireAdmin, validateMongoId('userId'), UserController.deactivateUser);

/**
 * @route   POST /api/v1/users/email-campaign
 * @desc    Create email campaign
 * @access  Admin only
 */
router.post('/email-campaign', authenticate, requireAdmin, validateBody(emailCampaignSchema), UserController.createEmailCampaign);

/**
 * @route   GET /api/v1/users/email-campaigns
 * @desc    Get email campaigns
 * @access  Admin only
 */
router.get('/email-campaigns', authenticate, requireAdmin, UserController.getEmailCampaigns);

/**
 * @route   POST /api/v1/users/email-campaigns/:campaignId/send
 * @desc    Send email campaign
 * @access  Admin only
 */
router.post('/email-campaigns/:campaignId/send', authenticate, requireAdmin, validateMongoId('campaignId'), UserController.sendEmailCampaign);

/**
 * @route   GET /api/v1/users/email-campaigns/:campaignId/stats
 * @desc    Get campaign statistics
 * @access  Admin only
 */
router.get('/email-campaigns/:campaignId/stats', authenticate, requireAdmin, validateMongoId('campaignId'), UserController.getCampaignStats);

export default router;
