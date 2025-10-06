import { User, EmailCampaign } from '@/models';
import { IUser } from '@/types/database';
import { UserRole, PaginationInfo } from '@/types/common';
import { CustomError } from '@/middleware/error';

export interface CreateUserData {
  email: string;
  password: string;
  role?: UserRole;
  profile?: {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    bio?: string;
    dateOfBirth?: Date;
    location?: string;
  };
}

export interface UpdateUserData {
  email?: string;
  role?: UserRole;
  profile?: {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    bio?: string;
    dateOfBirth?: Date;
    location?: string;
    profilePicture?: string;
  };
  isActive?: boolean;
}

export interface UserFilter {
  email?: string;
  role?: UserRole;
  isActive?: boolean;
  createdAfter?: Date;
  createdBefore?: Date;
  search?: string;
}

export interface UserPaginationOptions {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface UserListResponse {
  users: IUser[];
  pagination: PaginationInfo;
}

export interface EmailCampaignData {
  title: string;
  subject: string;
  content: string;
  htmlContent?: string;
  recipientUserIds?: string[];
  sendToAllUsers?: boolean;
  scheduledAt?: Date;
}

export class UserService {
  /**
   * Create a new user (Admin only)
   */
  static async createUser(userData: CreateUserData): Promise<IUser> {
    const { email, password, role = UserRole.USER, profile } = userData;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new CustomError('User already exists with this email', 409);
    }

    // Create user
    const user = new User({
      email,
      password,
      role,
      profile: profile || {},
    });

    await user.save();
    return user;
  }

  /**
   * Get user by ID
   */
  static async getUserById(userId: string): Promise<IUser> {
    const user = await User.findById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    return user;
  }

  /**
   * Get user by email
   */
  static async getUserByEmail(email: string): Promise<IUser> {
    const user = await User.findOne({ email });
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    return user;
  }

  /**
   * Get users with filtering and pagination
   */
  static async getUsers(
    filters: UserFilter = {},
    options: UserPaginationOptions = {}
  ): Promise<UserListResponse> {
    const {
      email,
      role,
      isActive,
      createdAfter,
      createdBefore,
      search,
    } = filters;

    const {
      page = 1,
      limit = 10,
      sort = 'createdAt',
      order = 'desc',
    } = options;

    // Build query
    const query: any = {};

    if (email) {
      query.email = { $regex: email, $options: 'i' };
    }

    if (role !== undefined) {
      query.role = role;
    }

    if (isActive !== undefined) {
      query.isActive = isActive;
    }

    if (createdAfter || createdBefore) {
      query.createdAt = {};
      if (createdAfter) query.createdAt.$gte = createdAfter;
      if (createdBefore) query.createdAt.$lte = createdBefore;
    }

    if (search) {
      query.$or = [
        { email: { $regex: search, $options: 'i' } },
        { 'profile.firstName': { $regex: search, $options: 'i' } },
        { 'profile.lastName': { $regex: search, $options: 'i' } },
      ];
    }

    // Calculate pagination
    const skip = (page - 1) * limit;
    const sortOrder = order === 'asc' ? 1 : -1;

    // Execute query
    const sortObj: any = {};
    sortObj[sort] = sortOrder;

    const [users, total] = await Promise.all([
      User.find(query)
        .sort(sortObj)
        .skip(skip)
        .limit(limit),
      User.countDocuments(query),
    ]);

    const pages = Math.ceil(total / limit);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        pages,
        hasNext: page < pages,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Update user
   */
  static async updateUser(userId: string, updateData: UpdateUserData): Promise<IUser> {
    const user = await User.findById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    // Update fields
    if (updateData.email) {
      // Check if email is already taken by another user
      const existingUser = await User.findOne({
        email: updateData.email,
        _id: { $ne: userId }
      });
      if (existingUser) {
        throw new CustomError('Email already taken by another user', 409);
      }
      user.email = updateData.email;
    }

    if (updateData.role !== undefined) {
      user.role = updateData.role;
    }

    if (updateData.isActive !== undefined) {
      user.isActive = updateData.isActive;
    }

    if (updateData.profile) {
      user.profile = { ...user.profile, ...updateData.profile };
    }

    await user.save();
    return user;
  }

  /**
   * Update user profile (for users updating their own profile)
   */
  static async updateProfile(userId: string, profileData: UpdateUserData['profile']): Promise<IUser> {
    const user = await User.findById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    if (profileData) {
      user.profile = { ...user.profile, ...profileData };
      await user.save();
    }

    return user;
  }

  /**
   * Delete user (Admin only)
   */
  static async deleteUser(userId: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    // TODO: Handle cascading deletes (user's media, comments, etc.)
    await User.findByIdAndDelete(userId);
  }

  /**
   * Activate user
   */
  static async activateUser(userId: string): Promise<IUser> {
    const user = await User.findById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    user.isActive = true;
    await user.save();
    return user;
  }

  /**
   * Deactivate user
   */
  static async deactivateUser(userId: string): Promise<IUser> {
    const user = await User.findById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    user.isActive = false;
    await user.save();
    return user;
  }

  /**
   * Get user statistics (Admin only)
   */
  static async getUserStats(): Promise<{
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    adminUsers: number;
    regularUsers: number;
    recentUsers: number;
  }> {
    const [
      totalUsers,
      activeUsers,
      adminUsers,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: UserRole.ADMIN }),
      User.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
      }),
    ]);

    return {
      totalUsers,
      activeUsers,
      inactiveUsers: totalUsers - activeUsers,
      adminUsers,
      regularUsers: totalUsers - adminUsers,
      recentUsers,
    };
  }

  /**
   * Create email campaign (Admin only)
   */
  static async createEmailCampaign(
    adminId: string,
    campaignData: EmailCampaignData
  ): Promise<any> {
    const {
      title,
      subject,
      content,
      htmlContent,
      recipientUserIds,
      sendToAllUsers = false,
      scheduledAt,
    } = campaignData;

    let recipients: any[] = [];

    if (sendToAllUsers) {
      // Get all active users
      const users = await User.find({ isActive: true }, 'email');
      recipients = users.map(user => ({
        userId: user._id,
        email: user.email,
        status: 'pending',
      }));
    } else if (recipientUserIds && recipientUserIds.length > 0) {
      // Get specific users
      const users = await User.find(
        { _id: { $in: recipientUserIds }, isActive: true },
        'email'
      );
      recipients = users.map(user => ({
        userId: user._id,
        email: user.email,
        status: 'pending',
      }));
    } else {
      throw new CustomError('No recipients specified', 400);
    }

    if (recipients.length === 0) {
      throw new CustomError('No valid recipients found', 400);
    }

    const campaign = new EmailCampaign({
      title,
      subject,
      content,
      htmlContent,
      recipients,
      createdBy: adminId,
      scheduledAt,
      status: scheduledAt ? 'scheduled' : 'draft',
      totalRecipients: recipients.length,
    });

    await campaign.save();
    return campaign;
  }

  /**
   * Get email campaigns (Admin only)
   */
  static async getEmailCampaigns(
    options: UserPaginationOptions = {}
  ): Promise<{
    campaigns: any[];
    pagination: PaginationInfo;
  }> {
    const {
      page = 1,
      limit = 10,
      sort = 'createdAt',
      order = 'desc',
    } = options;

    const skip = (page - 1) * limit;
    const sortOrder = order === 'asc' ? 1 : -1;

    const sortObj: any = {};
    sortObj[sort] = sortOrder;

    const [campaigns, total] = await Promise.all([
      EmailCampaign.find()
        .populate('createdBy', 'email profile.firstName profile.lastName')
        .sort(sortObj)
        .skip(skip)
        .limit(limit),
      EmailCampaign.countDocuments(),
    ]);

    const pages = Math.ceil(total / limit);

    return {
      campaigns,
      pagination: {
        page,
        limit,
        total,
        pages,
        hasNext: page < pages,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Send email campaign (Admin only)
   */
  static async sendEmailCampaign(campaignId: string): Promise<void> {
    const campaign = await EmailCampaign.findById(campaignId);
    if (!campaign) {
      throw new CustomError('Campaign not found', 404);
    }

    if (campaign.status !== 'draft' && campaign.status !== 'scheduled') {
      throw new CustomError('Campaign cannot be sent in current status', 400);
    }

    // Update campaign status
    campaign.status = 'sending';
    await campaign.save();

    // TODO: Implement actual email sending logic
    // This would typically involve integrating with an email service like SendGrid, AWS SES, etc.
    // For now, we'll simulate the sending process

    try {
      // Simulate email sending
      for (const recipient of campaign.recipients) {
        // Simulate success/failure
        const success = Math.random() > 0.1; // 90% success rate

        if (success) {
          await campaign.updateRecipientStatus(recipient.userId.toString(), 'sent');
        } else {
          await campaign.updateRecipientStatus(
            recipient.userId.toString(),
            'failed',
            'Simulated failure'
          );
        }
      }

      // Mark campaign as sent
      await campaign.markAsSent();
    } catch (error) {
      campaign.status = 'failed';
      await campaign.save();
      throw new CustomError('Failed to send campaign', 500);
    }
  }

  /**
   * Get campaign statistics (Admin only)
   */
  static async getCampaignStats(campaignId: string): Promise<{
    totalRecipients: number;
    successfulSends: number;
    failedSends: number;
    deliveryRate: number;
    status: string;
  }> {
    const campaign = await EmailCampaign.findById(campaignId);
    if (!campaign) {
      throw new CustomError('Campaign not found', 404);
    }

    return {
      totalRecipients: campaign.totalRecipients,
      successfulSends: campaign.successfulSends,
      failedSends: campaign.failedSends,
      deliveryRate: campaign.deliveryRate,
      status: campaign.status,
    };
  }
}