import fs from 'fs/promises';
import path from 'path';
import { Media, Comment, UploadRequest } from '@/models';
import { IMedia, IComment, IUploadRequest } from '@/types/database';
import { MediaPrivacy, MediaApprovalStatus, MediaType, UserRole, PaginationInfo } from '@/types/common';
import { CustomError } from '@/middleware/error';
import { serverConfig } from '@/config';

export interface UploadFileData {
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  path: string;
  privacy: MediaPrivacy;
  description?: string;
  tags?: string[];
}

export interface UpdateMediaData {
  description?: string;
  tags?: string[];
  privacy?: MediaPrivacy;
}

export interface MediaFilter {
  uploadedBy?: string;
  privacy?: MediaPrivacy;
  approvalStatus?: MediaApprovalStatus;
  mediaType?: MediaType;
  tags?: string[];
  search?: string;
  createdAfter?: Date;
  createdBefore?: Date;
}

export interface FilePaginationOptions {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface MediaListResponse {
  media: IMedia[];
  pagination: PaginationInfo;
}

export interface CommentData {
  content: string;
  parentCommentId?: string;
}

export class MediaService {
  /**
   * Upload media file
   */
  static async uploadMedia(
    fileData: UploadFileData,
    userId: string
  ): Promise<{ media: IMedia; uploadRequest?: IUploadRequest }> {
    const {
      filename,
      originalName,
      mimetype,
      size,
      path: filePath,
      privacy,
      description,
      tags = [],
    } = fileData;

    // Generate URL
    const url = `${serverConfig.apiPrefix}/${serverConfig.apiVersion}/media/${filename}/download`;

    // Create media document
    const media = new Media({
      filename,
      originalName,
      mimetype,
      size,
      path: filePath,
      url,
      uploadedBy: userId,
      privacy,
      description,
      tags,
      approvalStatus: privacy === MediaPrivacy.PRIVATE
        ? MediaApprovalStatus.APPROVED
        : MediaApprovalStatus.PENDING,
    });

    await media.save();

    let uploadRequest: IUploadRequest | undefined;

    // Create upload request for public media
    if (privacy === MediaPrivacy.PUBLIC) {
      uploadRequest = new UploadRequest({
        media: media._id,
        requestedBy: userId,
        requestType: 'new_upload',
        newPrivacy: privacy,
        status: MediaApprovalStatus.PENDING,
      });

      await uploadRequest.save();
    }

    if (uploadRequest) {
      return { media, uploadRequest };
    } else {
      return { media };
    }
  }

  /**
   * Get media by ID
   */
  static async getMediaById(
    mediaId: string,
    userId?: string,
    userRole?: UserRole
  ): Promise<IMedia> {
    const media = await Media.findById(mediaId)
      .populate('uploadedBy', 'email profile.firstName profile.lastName')
      .populate({
        path: 'comments',
        populate: {
          path: 'author',
          select: 'email profile.firstName profile.lastName',
        },
      });

    if (!media) {
      throw new CustomError('Media not found', 404);
    }

    // Check access permissions
    const canAccess = this.canAccessMedia(media, userId, userRole);
    if (!canAccess) {
      throw new CustomError('Access denied', 403);
    }

    return media;
  }

  /**
   * Get media list with filtering and pagination
   */
  static async getMediaList(
    filters: MediaFilter = {},
    options: FilePaginationOptions = {},
    userId?: string,
    userRole?: UserRole
  ): Promise<MediaListResponse> {
    const {
      uploadedBy,
      privacy,
      approvalStatus,
      mediaType,
      tags,
      search,
      createdAfter,
      createdBefore,
    } = filters;

    const {
      page = 1,
      limit = 10,
      sort = 'createdAt',
      order = 'desc',
    } = options;

    // Build query
    const query: any = {};

    // Access control
    if (userRole !== UserRole.ADMIN) {
      if (userId) {
        // User can see their own media + approved public media
        query.$or = [
          { uploadedBy: userId },
          { privacy: MediaPrivacy.PUBLIC, approvalStatus: MediaApprovalStatus.APPROVED },
        ];
      } else {
        // Anonymous users can only see approved public media
        query.privacy = MediaPrivacy.PUBLIC;
        query.approvalStatus = MediaApprovalStatus.APPROVED;
      }
    }

    // Apply filters
    if (uploadedBy) {
      query.uploadedBy = uploadedBy;
    }

    if (privacy) {
      query.privacy = privacy;
    }

    if (approvalStatus) {
      query.approvalStatus = approvalStatus;
    }

    if (mediaType) {
      query.mediaType = mediaType;
    }

    if (tags && tags.length > 0) {
      query.tags = { $in: tags };
    }

    if (createdAfter || createdBefore) {
      query.createdAt = {};
      if (createdAfter) query.createdAt.$gte = createdAfter;
      if (createdBefore) query.createdAt.$lte = createdBefore;
    }

    if (search) {
      query.$or = [
        { originalName: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } },
      ];
    }

    // Calculate pagination
    const skip = (page - 1) * limit;
    const sortOrder = order === 'asc' ? 1 : -1;

    // Execute query
    const [media, total] = await Promise.all([
      Media.find(query)
        .populate('uploadedBy', 'email profile.firstName profile.lastName')
        .sort({ [sort]: sortOrder })
        .skip(skip)
        .limit(limit),
      Media.countDocuments(query),
    ]);

    const pages = Math.ceil(total / limit);

    return {
      media,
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
   * Update media
   */
  static async updateMedia(
    mediaId: string,
    updateData: UpdateMediaData,
    userId: string,
    userRole: UserRole
  ): Promise<{ media: IMedia; uploadRequest?: IUploadRequest }> {
    const media = await Media.findById(mediaId);
    if (!media) {
      throw new CustomError('Media not found', 404);
    }

    // Check permissions
    if (userRole !== UserRole.ADMIN && media.uploadedBy.toString() !== userId) {
      throw new CustomError('Access denied', 403);
    }

    let uploadRequest: IUploadRequest | undefined;

    // Handle privacy change
    if (updateData.privacy && updateData.privacy !== media.privacy) {
      if (updateData.privacy === MediaPrivacy.PUBLIC) {
        // Request approval for making media public
        uploadRequest = new UploadRequest({
          media: media._id,
          requestedBy: userId,
          requestType: 'privacy_change',
          previousPrivacy: media.privacy,
          newPrivacy: updateData.privacy,
          status: MediaApprovalStatus.PENDING,
        });

        await uploadRequest.save();
      } else {
        // Can change to private immediately
        media.privacy = updateData.privacy;
        media.approvalStatus = MediaApprovalStatus.APPROVED;
      }
    }

    // Update other fields
    if (updateData.description !== undefined) {
      media.description = updateData.description;
    }

    if (updateData.tags) {
      media.tags = updateData.tags;
    }

    await media.save();

    if (uploadRequest) {
      return { media, uploadRequest };
    } else {
      return { media };
    }
  }

  /**
   * Delete media
   */
  static async deleteMedia(
    mediaId: string,
    userId: string,
    userRole: UserRole
  ): Promise<void> {
    const media = await Media.findById(mediaId);
    if (!media) {
      throw new CustomError('Media not found', 404);
    }

    // Check permissions
    if (userRole !== UserRole.ADMIN && media.uploadedBy.toString() !== userId) {
      throw new CustomError('Access denied', 403);
    }

    // Delete physical file
    try {
      await fs.unlink(media.path);
    } catch (error) {
      // File might not exist, continue with database cleanup
    }

    // Delete from database
    await Media.findByIdAndDelete(mediaId);

    // Clean up related data
    await Comment.deleteMany({ media: mediaId });
    await UploadRequest.deleteMany({ media: mediaId });
  }

  /**
   * Download media file
   */
  static async downloadMedia(
    mediaId: string,
    userId?: string,
    userRole?: UserRole
  ): Promise<{ filePath: string; filename: string; mimetype: string }> {
    const media = await Media.findById(mediaId);
    if (!media) {
      throw new CustomError('Media not found', 404);
    }

    // Check access permissions
    const canAccess = this.canAccessMedia(media, userId, userRole);
    if (!canAccess) {
      throw new CustomError('Access denied', 403);
    }

    // Increment download count
    await media.incrementDownloadCount();

    return {
      filePath: media.path,
      filename: media.originalName,
      mimetype: media.mimetype,
    };
  }

  /**
   * Get public feed
   */
  static async getPublicFeed(
    options: FilePaginationOptions = {}
  ): Promise<MediaListResponse> {
    return this.getMediaList(
      {
        privacy: MediaPrivacy.PUBLIC,
        approvalStatus: MediaApprovalStatus.APPROVED,
      },
      options
    );
  }

  /**
   * Like media
   */
  static async likeMedia(mediaId: string, userId: string): Promise<IMedia> {
    const media = await Media.findById(mediaId);
    if (!media) {
      throw new CustomError('Media not found', 404);
    }

    // Check if media is accessible
    const canAccess = this.canAccessMedia(media, userId);
    if (!canAccess) {
      throw new CustomError('Access denied', 403);
    }

    await media.addLike(userId);
    return media;
  }

  /**
   * Unlike media
   */
  static async unlikeMedia(mediaId: string, userId: string): Promise<IMedia> {
    const media = await Media.findById(mediaId);
    if (!media) {
      throw new CustomError('Media not found', 404);
    }

    await media.removeLike(userId);
    return media;
  }

  /**
   * Dislike media
   */
  static async dislikeMedia(mediaId: string, userId: string): Promise<IMedia> {
    const media = await Media.findById(mediaId);
    if (!media) {
      throw new CustomError('Media not found', 404);
    }

    // Check if media is accessible
    const canAccess = this.canAccessMedia(media, userId);
    if (!canAccess) {
      throw new CustomError('Access denied', 403);
    }

    await media.addDislike(userId);
    return media;
  }

  /**
   * Remove dislike from media
   */
  static async removeDislikeMedia(mediaId: string, userId: string): Promise<IMedia> {
    const media = await Media.findById(mediaId);
    if (!media) {
      throw new CustomError('Media not found', 404);
    }

    await media.removeDislike(userId);
    return media;
  }

  /**
   * Add comment to media
   */
  static async addComment(
    mediaId: string,
    commentData: CommentData,
    userId: string
  ): Promise<IComment> {
    const media = await Media.findById(mediaId);
    if (!media) {
      throw new CustomError('Media not found', 404);
    }

    // Check if media is accessible
    const canAccess = this.canAccessMedia(media, userId);
    if (!canAccess) {
      throw new CustomError('Access denied', 403);
    }

    const comment = new Comment({
      content: commentData.content,
      author: userId,
      media: mediaId,
      parentComment: commentData.parentCommentId,
    });

    await comment.save();

    // Add comment to media
    (media.comments as any).push(comment._id);
    await media.save();

    return comment;
  }

  /**
   * Get comments for media
   */
  static async getMediaComments(
    mediaId: string,
    options: FilePaginationOptions = {},
    userId?: string,
    userRole?: UserRole
  ): Promise<{
    comments: IComment[];
    pagination: PaginationInfo;
  }> {
    const media = await Media.findById(mediaId);
    if (!media) {
      throw new CustomError('Media not found', 404);
    }

    // Check if media is accessible
    const canAccess = this.canAccessMedia(media, userId, userRole);
    if (!canAccess) {
      throw new CustomError('Access denied', 403);
    }

    const {
      page = 1,
      limit = 20,
      sort = 'createdAt',
      order = 'asc',
    } = options;

    const skip = (page - 1) * limit;
    const sortOrder = order === 'asc' ? 1 : -1;

    // Get top-level comments (no parent)
    const [comments, total] = await Promise.all([
      Comment.find({ media: mediaId, parentComment: { $exists: false } })
        .populate('author', 'email profile.firstName profile.lastName')
        .populate({
          path: 'replies',
          populate: {
            path: 'author',
            select: 'email profile.firstName profile.lastName',
          },
        })
        .sort({ [sort]: sortOrder })
        .skip(skip)
        .limit(limit),
      Comment.countDocuments({ media: mediaId, parentComment: { $exists: false } }),
    ]);

    const pages = Math.ceil(total / limit);

    return {
      comments,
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
   * Update comment
   */
  static async updateComment(
    commentId: string,
    content: string,
    userId: string,
    userRole: UserRole
  ): Promise<IComment> {
    const comment = await Comment.findById(commentId);
    if (!comment) {
      throw new CustomError('Comment not found', 404);
    }

    // Check permissions
    if (userRole !== UserRole.ADMIN && comment.author.toString() !== userId) {
      throw new CustomError('Access denied', 403);
    }

    comment.content = content;
    await comment.save();

    return comment;
  }

  /**
   * Delete comment
   */
  static async deleteComment(
    commentId: string,
    userId: string,
    userRole: UserRole
  ): Promise<void> {
    const comment = await Comment.findById(commentId);
    if (!comment) {
      throw new CustomError('Comment not found', 404);
    }

    // Check permissions
    if (userRole !== UserRole.ADMIN && comment.author.toString() !== userId) {
      throw new CustomError('Access denied', 403);
    }

    await comment.deleteOne();
  }

  /**
   * Get upload requests (Admin only)
   */
  static async getUploadRequests(
    options: FilePaginationOptions = {}
  ): Promise<{
    requests: IUploadRequest[];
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

    const [requests, total] = await Promise.all([
      UploadRequest.find({ status: MediaApprovalStatus.PENDING })
        .populate('media')
        .populate('requestedBy', 'email profile.firstName profile.lastName')
        .sort({ [sort]: sortOrder })
        .skip(skip)
        .limit(limit),
      UploadRequest.countDocuments({ status: MediaApprovalStatus.PENDING }),
    ]);

    const pages = Math.ceil(total / limit);

    return {
      requests,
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
   * Approve upload request (Admin only)
   */
  static async approveUploadRequest(
    requestId: string,
    adminId: string,
    notes?: string
  ): Promise<IUploadRequest> {
    const request = await UploadRequest.findById(requestId);
    if (!request) {
      throw new CustomError('Upload request not found', 404);
    }

    if (request.status !== MediaApprovalStatus.PENDING) {
      throw new CustomError('Request has already been processed', 400);
    }

    await request.approve(adminId, notes);
    return request;
  }

  /**
   * Reject upload request (Admin only)
   */
  static async rejectUploadRequest(
    requestId: string,
    adminId: string,
    reason: string
  ): Promise<IUploadRequest> {
    const request = await UploadRequest.findById(requestId);
    if (!request) {
      throw new CustomError('Upload request not found', 404);
    }

    if (request.status !== MediaApprovalStatus.PENDING) {
      throw new CustomError('Request has already been processed', 400);
    }

    await request.reject(adminId, reason);
    return request;
  }

  /**
   * Check if user can access media
   */
  private static canAccessMedia(
    media: IMedia,
    userId?: string,
    userRole?: UserRole
  ): boolean {
    // Admin can access everything
    if (userRole === UserRole.ADMIN) {
      return true;
    }

    // Owner can access their own media
    if (userId && media.uploadedBy.toString() === userId) {
      return true;
    }

    // Public approved media is accessible to everyone
    if (media.privacy === MediaPrivacy.PUBLIC && media.approvalStatus === MediaApprovalStatus.APPROVED) {
      return true;
    }

    return false;
  }

  /**
   * Get media statistics
   */
  static async getMediaStats(): Promise<{
    totalMedia: number;
    publicMedia: number;
    privateMedia: number;
    pendingApproval: number;
    approvedMedia: number;
    rejectedMedia: number;
    totalDownloads: number;
    totalLikes: number;
    totalComments: number;
  }> {
    const [
      totalMedia,
      publicMedia,
      privateMedia,
      pendingApproval,
      approvedMedia,
      rejectedMedia,
      downloadStats,
      totalComments,
    ] = await Promise.all([
      Media.countDocuments(),
      Media.countDocuments({ privacy: MediaPrivacy.PUBLIC }),
      Media.countDocuments({ privacy: MediaPrivacy.PRIVATE }),
      Media.countDocuments({ approvalStatus: MediaApprovalStatus.PENDING }),
      Media.countDocuments({ approvalStatus: MediaApprovalStatus.APPROVED }),
      Media.countDocuments({ approvalStatus: MediaApprovalStatus.REJECTED }),
      Media.aggregate([
        { $group: { _id: null, totalDownloads: { $sum: '$downloadCount' }, totalLikes: { $sum: { $size: '$likes' } } } }
      ]),
      Comment.countDocuments(),
    ]);

    const stats = downloadStats[0] || { totalDownloads: 0, totalLikes: 0 };

    return {
      totalMedia,
      publicMedia,
      privateMedia,
      pendingApproval,
      approvedMedia,
      rejectedMedia,
      totalDownloads: stats.totalDownloads,
      totalLikes: stats.totalLikes,
      totalComments,
    };
  }
}

// Keep FileService for backward compatibility
export const FileService = MediaService;