import { Request, Response } from 'express';
import { UserService } from '@/services/user';
import { AuthenticatedRequest } from '@/middleware/auth';
import { asyncHandler } from '@/middleware/error';
import { UserRole } from '@/types/common';

export class UserController {
  /**
   * Get all users (Admin only)
   * GET /api/v1/users
   */
  static getUsers = asyncHandler(async (req: Request, res: Response) => {
    const {
      page,
      limit,
      sort,
      order,
      email,
      role,
      isActive,
      search,
      createdAfter,
      createdBefore,
    } = req.query;

    const filters: any = {
      email: email as string,
      search: search as string,
    };

    if (role) filters.role = parseInt(role as string);
    if (isActive !== undefined) filters.isActive = isActive === 'true';
    if (createdAfter) filters.createdAfter = new Date(createdAfter as string);
    if (createdBefore) filters.createdBefore = new Date(createdBefore as string);

    const options: any = {
      sort: sort as string,
      order: order as 'asc' | 'desc',
    };

    if (page) options.page = parseInt(page as string);
    if (limit) options.limit = parseInt(limit as string);

    const result = await UserService.getUsers(filters, options);

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  /**
   * Get user by ID (Admin only)
   * GET /api/v1/users/:userId
   */
  static getUserById = asyncHandler(async (req: Request, res: Response) => {
    const { userId } = req.params;

    const user = await UserService.getUserById(userId);

    res.status(200).json({
      success: true,
      data: { user },
    });
  });

  /**
   * Create user (Admin only)
   * POST /api/v1/users
   */
  static createUser = asyncHandler(async (req: Request, res: Response) => {
    const userData = req.body;

    const user = await UserService.createUser(userData);

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: { user },
    });
  });

  /**
   * Update user (Admin only)
   * PUT /api/v1/users/:userId
   */
  static updateUser = asyncHandler(async (req: Request, res: Response) => {
    const { userId } = req.params;
    const updateData = req.body;

    const user = await UserService.updateUser(userId, updateData);

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: { user },
    });
  });

  /**
   * Delete user (Admin only)
   * DELETE /api/v1/users/:userId
   */
  static deleteUser = asyncHandler(async (req: Request, res: Response) => {
    const { userId } = req.params;

    await UserService.deleteUser(userId);

    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  });

  /**
   * Activate user (Admin only)
   * PUT /api/v1/users/:userId/activate
   */
  static activateUser = asyncHandler(async (req: Request, res: Response) => {
    const { userId } = req.params;

    const user = await UserService.activateUser(userId);

    res.status(200).json({
      success: true,
      message: 'User activated successfully',
      data: { user },
    });
  });

  /**
   * Deactivate user (Admin only)
   * PUT /api/v1/users/:userId/deactivate
   */
  static deactivateUser = asyncHandler(async (req: Request, res: Response) => {
    const { userId } = req.params;

    const user = await UserService.deactivateUser(userId);

    res.status(200).json({
      success: true,
      message: 'User deactivated successfully',
      data: { user },
    });
  });

  /**
   * Update own profile
   * PUT /api/v1/users/profile
   */
  static updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const profileData = req.body;

    const user = await UserService.updateProfile(userId, profileData);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user },
    });
  });

  /**
   * Get user statistics (Admin only)
   * GET /api/v1/users/stats
   */
  static getUserStats = asyncHandler(async (req: Request, res: Response) => {
    const stats = await UserService.getUserStats();

    res.status(200).json({
      success: true,
      data: { stats },
    });
  });

  /**
   * Create email campaign (Admin only)
   * POST /api/v1/users/email-campaign
   */
  static createEmailCampaign = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const adminId = req.user!.id;
    const campaignData = req.body;

    const campaign = await UserService.createEmailCampaign(adminId, campaignData);

    res.status(201).json({
      success: true,
      message: 'Email campaign created successfully',
      data: { campaign },
    });
  });

  /**
   * Get email campaigns (Admin only)
   * GET /api/v1/users/email-campaigns
   */
  static getEmailCampaigns = asyncHandler(async (req: Request, res: Response) => {
    const { page, limit, sort, order } = req.query;

    const options: any = {
      sort: sort as string,
      order: order as 'asc' | 'desc',
    };

    if (page) options.page = parseInt(page as string);
    if (limit) options.limit = parseInt(limit as string);

    const result = await UserService.getEmailCampaigns(options);

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  /**
   * Send email campaign (Admin only)
   * POST /api/v1/users/email-campaigns/:campaignId/send
   */
  static sendEmailCampaign = asyncHandler(async (req: Request, res: Response) => {
    const { campaignId } = req.params;

    await UserService.sendEmailCampaign(campaignId);

    res.status(200).json({
      success: true,
      message: 'Email campaign sent successfully',
    });
  });

  /**
   * Get campaign statistics (Admin only)
   * GET /api/v1/users/email-campaigns/:campaignId/stats
   */
  static getCampaignStats = asyncHandler(async (req: Request, res: Response) => {
    const { campaignId } = req.params;

    const stats = await UserService.getCampaignStats(campaignId);

    res.status(200).json({
      success: true,
      data: { stats },
    });
  });
}
