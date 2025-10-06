import { Request, Response } from 'express';
import { AuthService } from '@/services/auth';
import { AuthenticatedRequest } from '@/middleware/auth';
import { asyncHandler } from '@/middleware/error';
import { UserRole } from '@/types/common';

export class AuthController {
  /**
   * Register a new user
   * POST /api/v1/auth/register
   */
  static register = asyncHandler(async (req: Request, res: Response) => {
    const { email, password, firstName, lastName, phoneNumber } = req.body;

    const result = await AuthService.register({
      email,
      password,
      firstName,
      lastName,
      phoneNumber,
      role: UserRole.USER, // Default to user role
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: result,
    });
  });

  /**
   * Login user
   * POST /api/v1/auth/login
   */
  static login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    const result = await AuthService.login({ email, password });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  });

  /**
   * Refresh access token
   * POST /api/v1/auth/refresh
   */
  static refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    const result = await AuthService.refreshToken(refreshToken);

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: result,
    });
  });

  /**
   * Logout user
   * POST /api/v1/auth/logout
   */
  static logout = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const { refreshToken } = req.body;

    await AuthService.logout(userId, refreshToken);

    res.status(200).json({
      success: true,
      message: 'Logout successful',
    });
  });

  /**
   * Logout from all devices
   * POST /api/v1/auth/logout-all
   */
  static logoutAll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;

    await AuthService.logout(userId);

    res.status(200).json({
      success: true,
      message: 'Logged out from all devices',
    });
  });

  /**
   * Get current user profile
   * GET /api/v1/auth/profile
   */
  static getProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;

    const user = await AuthService.getProfile(userId);

    res.status(200).json({
      success: true,
      data: { user },
    });
  });

  /**
   * Change password
   * PUT /api/v1/auth/change-password
   */
  static changePassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const { oldPassword, newPassword } = req.body;

    await AuthService.changePassword(userId, { oldPassword, newPassword });

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  });

  /**
   * Request password reset
   * POST /api/v1/auth/forgot-password
   */
  static forgotPassword = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;

    await AuthService.requestPasswordReset(email);

    res.status(200).json({
      success: true,
      message: 'Password reset email sent if account exists',
    });
  });

  /**
   * Reset password
   * POST /api/v1/auth/reset-password
   */
  static resetPassword = asyncHandler(async (req: Request, res: Response) => {
    const { token, newPassword } = req.body;

    await AuthService.resetPassword(token, newPassword);

    res.status(200).json({
      success: true,
      message: 'Password reset successfully',
    });
  });

  /**
   * Verify email
   * POST /api/v1/auth/verify-email
   */
  static verifyEmail = asyncHandler(async (req: Request, res: Response) => {
    const { token } = req.body;

    await AuthService.verifyEmail(token);

    res.status(200).json({
      success: true,
      message: 'Email verified successfully',
    });
  });
}
