import { Request, Response } from 'express';
import { MediaService } from '@/services/file';
import { AuthenticatedRequest } from '@/middleware/auth';
import { asyncHandler } from '@/middleware/error';
import { MediaPrivacy, MediaType, UserRole } from '@/types/common';

export class MediaController {
  /**
   * Upload media
   * POST /api/v1/media/upload
   */
  static uploadMedia = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const file = req.file;
    const { privacy = MediaPrivacy.PRIVATE, description, tags } = req.body;

    if (!file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded',
      });
    }

    const fileData = {
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path,
      privacy,
      description,
      tags: tags ? JSON.parse(tags) : [],
    };

    const result = await MediaService.uploadMedia(fileData, userId);

    return res.status(201).json({
      success: true,
      message: 'Media uploaded successfully',
      data: result,
    });
  });

  /**
   * Get media by ID
   * GET /api/v1/media/:mediaId
   */
  static getMediaById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { mediaId } = req.params;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    const media = await MediaService.getMediaById(mediaId, userId, userRole);

    res.status(200).json({
      success: true,
      data: { media },
    });
  });

  /**
   * Get media list
   * GET /api/v1/media
   */
  static getMediaList = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    const {
      page,
      limit,
      sort,
      order,
      uploadedBy,
      privacy,
      approvalStatus,
      mediaType,
      tags,
      search,
      createdAfter,
      createdBefore,
    } = req.query;

    const filters: any = {
      uploadedBy: uploadedBy as string,
      privacy: privacy as MediaPrivacy,
      approvalStatus: approvalStatus as any,
      mediaType: mediaType as MediaType,
      search: search as string,
    };

    if (tags) filters.tags = (tags as string).split(',');
    if (createdAfter) filters.createdAfter = new Date(createdAfter as string);
    if (createdBefore) filters.createdBefore = new Date(createdBefore as string);

    const options: any = {
      sort: sort as string,
      order: order as 'asc' | 'desc',
    };

    if (page) options.page = parseInt(page as string);
    if (limit) options.limit = parseInt(limit as string);

    const result = await MediaService.getMediaList(filters, options, userId, userRole);

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  /**
   * Get user's own media
   * GET /api/v1/media/my-media
   */
  static getMyMedia = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const {
      page,
      limit,
      sort,
      order,
      privacy,
      mediaType,
      tags,
      search,
    } = req.query;

    const filters: any = {
      uploadedBy: userId,
      privacy: privacy as MediaPrivacy,
      mediaType: mediaType as MediaType,
      search: search as string,
    };

    if (tags) filters.tags = (tags as string).split(',');

    const options: any = {
      sort: sort as string,
      order: order as 'asc' | 'desc',
    };

    if (page) options.page = parseInt(page as string);
    if (limit) options.limit = parseInt(limit as string);

    const result = await MediaService.getMediaList(filters, options, userId, userRole);

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  /**
   * Get public feed
   * GET /api/v1/media/feed
   */
  static getPublicFeed = asyncHandler(async (req: Request, res: Response) => {
    const { page, limit, sort, order } = req.query;

    const options: any = {
      sort: sort as string,
      order: order as 'asc' | 'desc',
    };

    if (page) options.page = parseInt(page as string);
    if (limit) options.limit = parseInt(limit as string);

    const result = await MediaService.getPublicFeed(options);

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  /**
   * Update media
   * PUT /api/v1/media/:mediaId
   */
  static updateMedia = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { mediaId } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;
    const updateData = req.body;

    const result = await MediaService.updateMedia(mediaId, updateData, userId, userRole);

    res.status(200).json({
      success: true,
      message: 'Media updated successfully',
      data: result,
    });
  });

  /**
   * Delete media
   * DELETE /api/v1/media/:mediaId
   */
  static deleteMedia = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { mediaId } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    await MediaService.deleteMedia(mediaId, userId, userRole);

    res.status(200).json({
      success: true,
      message: 'Media deleted successfully',
    });
  });

  /**
   * Download media
   * GET /api/v1/media/:mediaId/download
   */
  static downloadMedia = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { mediaId } = req.params;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    const { filePath, filename, mimetype } = await MediaService.downloadMedia(mediaId, userId, userRole);

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', mimetype);
    res.sendFile(filePath);
  });

  /**
   * Like media
   * POST /api/v1/media/:mediaId/like
   */
  static likeMedia = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { mediaId } = req.params;
    const userId = req.user!.id;

    const media = await MediaService.likeMedia(mediaId, userId);

    res.status(200).json({
      success: true,
      message: 'Media liked successfully',
      data: { 
        likesCount: media.likesCount,
        dislikesCount: media.dislikesCount,
        hasUserLiked: media.hasUserLiked(userId),
        hasUserDisliked: media.hasUserDisliked(userId),
      },
    });
  });

  /**
   * Unlike media
   * DELETE /api/v1/media/:mediaId/like
   */
  static unlikeMedia = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { mediaId } = req.params;
    const userId = req.user!.id;

    const media = await MediaService.unlikeMedia(mediaId, userId);

    res.status(200).json({
      success: true,
      message: 'Media unliked successfully',
      data: { 
        likesCount: media.likesCount,
        dislikesCount: media.dislikesCount,
        hasUserLiked: media.hasUserLiked(userId),
        hasUserDisliked: media.hasUserDisliked(userId),
      },
    });
  });

  /**
   * Dislike media
   * POST /api/v1/media/:mediaId/dislike
   */
  static dislikeMedia = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { mediaId } = req.params;
    const userId = req.user!.id;

    const media = await MediaService.dislikeMedia(mediaId, userId);

    res.status(200).json({
      success: true,
      message: 'Media disliked successfully',
      data: { 
        likesCount: media.likesCount,
        dislikesCount: media.dislikesCount,
        hasUserLiked: media.hasUserLiked(userId),
        hasUserDisliked: media.hasUserDisliked(userId),
      },
    });
  });

  /**
   * Remove dislike from media
   * DELETE /api/v1/media/:mediaId/dislike
   */
  static removeDislikeMedia = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { mediaId } = req.params;
    const userId = req.user!.id;

    const media = await MediaService.removeDislikeMedia(mediaId, userId);

    res.status(200).json({
      success: true,
      message: 'Dislike removed successfully',
      data: {
        likesCount: media.likesCount,
        dislikesCount: media.dislikesCount,
        hasUserLiked: media.hasUserLiked(userId),
        hasUserDisliked: media.hasUserDisliked(userId),
      },
    });
  });

  /**
   * Add comment to media
   * POST /api/v1/media/:mediaId/comments
   */
  static addComment = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { mediaId } = req.params;
    const userId = req.user!.id;
    const { content, parentCommentId } = req.body;

    const comment = await MediaService.addComment(
      mediaId,
      { content, parentCommentId },
      userId
    );

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: { comment },
    });
  });

  /**
   * Get comments for media
   * GET /api/v1/media/:mediaId/comments
   */
  static getMediaComments = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { mediaId } = req.params;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    const { page, limit, sort, order } = req.query;

    const options: any = {
      sort: sort as string,
      order: order as 'asc' | 'desc',
    };

    if (page) options.page = parseInt(page as string);
    if (limit) options.limit = parseInt(limit as string);

    const result = await MediaService.getMediaComments(mediaId, options, userId, userRole);

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  /**
   * Update comment
   * PUT /api/v1/media/comments/:commentId
   */
  static updateComment = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { commentId } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;
    const { content } = req.body;

    const comment = await MediaService.updateComment(commentId, content, userId, userRole);

    res.status(200).json({
      success: true,
      message: 'Comment updated successfully',
      data: { comment },
    });
  });

  /**
   * Delete comment
   * DELETE /api/v1/media/comments/:commentId
   */
  static deleteComment = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { commentId } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    await MediaService.deleteComment(commentId, userId, userRole);

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully',
    });
  });

  /**
   * Get media statistics
   * GET /api/v1/media/stats
   */
  static getMediaStats = asyncHandler(async (req: Request, res: Response) => {
    const stats = await MediaService.getMediaStats();

    res.status(200).json({
      success: true,
      data: { stats },
    });
  });
}
