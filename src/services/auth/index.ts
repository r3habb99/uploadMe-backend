import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '@/models';
import { IUser } from '@/types/database';
import { UserRole } from '@/types/common';
import { authConfig } from '@/config';
import { CustomError } from '@/middleware/error';

export interface RegisterData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  // Note: role is not included as public registration only creates USER accounts
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    role: UserRole;
    profile: any;
  };
}

export interface ChangePasswordData {
  oldPassword: string;
  newPassword: string;
}

export class AuthService {
  /**
   * Register a new user (Only allows USER role)
   */
  static async register(userData: RegisterData): Promise<AuthTokens> {
    const { email, password, firstName, lastName, phoneNumber } = userData;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new CustomError('User already exists with this email', 409);
    }

    // Validate password strength
    if (!this.isValidPassword(password)) {
      throw new CustomError(
        'Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character',
        400
      );
    }

    // Create user with USER role only (admins cannot be created through registration)
    const user = new User({
      email,
      password,
      role: UserRole.USER, // Force USER role for public registration
      profile: {
        firstName,
        lastName,
        phoneNumber,
      },
      emailVerificationToken: this.generateEmailVerificationToken(),
    });

    await user.save();

    // Generate tokens
    const tokens = await user.generateAuthTokens();

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        profile: user.profile,
      },
    };
  }

  /**
   * Login user
   */
  static async login(loginData: LoginData): Promise<AuthTokens> {
    const { email, password } = loginData;

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      throw new CustomError('Invalid email or password', 401);
    }

    // Check if user is active
    if (!user.isActive) {
      throw new CustomError('Account is deactivated', 401);
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new CustomError('Invalid email or password', 401);
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate tokens
    const tokens = await user.generateAuthTokens();

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        profile: user.profile,
      },
    };
  }

  /**
   * Refresh access token
   */
  static async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const decoded = jwt.verify(refreshToken, authConfig.jwt.refreshSecret) as any;

      const user = await User.findById(decoded.id);
      if (!user || !user.refreshTokens.includes(refreshToken)) {
        throw new CustomError('Invalid refresh token', 401);
      }

      // Generate new access token
      const payload = {
        id: user._id.toString(),
        email: user.email,
        role: user.role
      };
      const accessToken = (jwt.sign as any)(
        payload,
        authConfig.jwt.secret,
        { expiresIn: authConfig.jwt.expiresIn }
      );

      return { accessToken };
    } catch (error) {
      throw new CustomError('Invalid refresh token', 401);
    }
  }

  /**
   * Logout user
   */
  static async logout(userId: string, refreshToken?: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    if (refreshToken) {
      // Remove specific refresh token
      user.refreshTokens = user.refreshTokens.filter(token => token !== refreshToken);
    } else {
      // Remove all refresh tokens (logout from all devices)
      user.refreshTokens = [];
    }

    await user.save();
  }

  /**
   * Verify email
   */
  static async verifyEmail(token: string): Promise<void> {
    const user = await User.findOne({ emailVerificationToken: token });
    if (!user) {
      throw new CustomError('Invalid verification token', 400);
    }

    user.emailVerified = true;
    delete user.emailVerificationToken;
    await user.save();
  }

  /**
   * Request password reset
   */
  static async requestPasswordReset(email: string): Promise<void> {
    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal if email exists
      return;
    }

    const resetToken = this.generatePasswordResetToken();
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();

    // TODO: Send password reset email
    // await EmailService.sendPasswordResetEmail(user.email, resetToken);
  }

  /**
   * Reset password
   */
  static async resetPassword(token: string, newPassword: string): Promise<void> {
    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      throw new CustomError('Invalid or expired reset token', 400);
    }

    if (!this.isValidPassword(newPassword)) {
      throw new CustomError(
        'Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character',
        400
      );
    }

    user.password = newPassword;
    delete user.passwordResetToken;
    delete user.passwordResetExpires;
    user.refreshTokens = []; // Logout from all devices
    await user.save();
  }

  /**
   * Change password
   */
  static async changePassword(userId: string, changePasswordData: ChangePasswordData): Promise<void> {
    const { oldPassword, newPassword } = changePasswordData;

    const user = await User.findById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    // Verify old password
    const isOldPasswordValid = await user.comparePassword(oldPassword);
    if (!isOldPasswordValid) {
      throw new CustomError('Current password is incorrect', 400);
    }

    if (!this.isValidPassword(newPassword)) {
      throw new CustomError(
        'Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character',
        400
      );
    }

    user.password = newPassword;
    user.refreshTokens = []; // Logout from all devices
    await user.save();
  }

  /**
   * Get user profile
   */
  static async getProfile(userId: string): Promise<IUser> {
    const user = await User.findById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    return user;
  }

  /**
   * Validate password strength
   */
  private static isValidPassword(password: string): boolean {
    const minLength = authConfig.password.minLength;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    return (
      password.length >= minLength &&
      (!authConfig.password.requireUppercase || hasUppercase) &&
      (!authConfig.password.requireLowercase || hasLowercase) &&
      (!authConfig.password.requireNumbers || hasNumbers) &&
      (!authConfig.password.requireSpecialChars || hasSpecialChar)
    );
  }

  /**
   * Generate email verification token
   */
  private static generateEmailVerificationToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Generate password reset token
   */
  private static generatePasswordResetToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Verify JWT token
   */
  static verifyToken(token: string): any {
    try {
      return jwt.verify(token, authConfig.jwt.secret);
    } catch (error) {
      throw new CustomError('Invalid token', 401);
    }
  }

  /**
   * Check if user has required role
   */
  static hasRole(userRole: UserRole, requiredRoles: UserRole[]): boolean {
    return requiredRoles.includes(userRole);
  }

  /**
   * Check if user is admin
   */
  static isAdmin(userRole: UserRole): boolean {
    return userRole === UserRole.ADMIN;
  }
}