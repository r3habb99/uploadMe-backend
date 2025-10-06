import { Request, Response } from 'express';
import { MediaService } from '@/services/file';
import { UserService } from '@/services/user';
import { AuthenticatedRequest } from '@/middleware/auth';
import { asyncHandler } from '@/middleware/error';

export class AdminController {
  /**
   * Get upload requests (Admin only)
   * GET /api/v1/admin/upload-requests
   */
  static getUploadRequests = asyncHandler(async (req: Request, res: Response) => {
    const { page, limit, sort, order } = req.query;

    const options: any = {
      sort: sort as string,
      order: order as 'asc' | 'desc',
    };

    if (page) options.page = parseInt(page as string);
    if (limit) options.limit = parseInt(limit as string);

    const result = await MediaService.getUploadRequests(options);

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  /**
   * Approve upload request (Admin only)
   * PUT /api/v1/admin/upload-requests/:requestId/approve
   */
  static approveUploadRequest = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { requestId } = req.params;
    const adminId = req.user!.id;
    const { notes } = req.body;

    const request = await MediaService.approveUploadRequest(requestId, adminId, notes);

    res.status(200).json({
      success: true,
      message: 'Upload request approved successfully',
      data: { request },
    });
  });

  /**
   * Reject upload request (Admin only)
   * PUT /api/v1/admin/upload-requests/:requestId/reject
   */
  static rejectUploadRequest = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { requestId } = req.params;
    const adminId = req.user!.id;
    const { reason } = req.body;

    const request = await MediaService.rejectUploadRequest(requestId, adminId, reason);

    res.status(200).json({
      success: true,
      message: 'Upload request rejected successfully',
      data: { request },
    });
  });

  /**
   * Get dashboard statistics (Admin only)
   * GET /api/v1/admin/dashboard
   */
  static getDashboardStats = asyncHandler(async (req: Request, res: Response) => {
    const [userStats, mediaStats] = await Promise.all([
      UserService.getUserStats(),
      MediaService.getMediaStats(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        users: userStats,
        media: mediaStats,
      },
    });
  });

  /**
   * Get all media (Admin only)
   * GET /api/v1/admin/media
   */
  static getAllMedia = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const userRole = req.user!.role;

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
      privacy: privacy as any,
      approvalStatus: approvalStatus as any,
      mediaType: mediaType as any,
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
   * Bulk approve media (Admin only)
   * PUT /api/v1/admin/media/bulk-approve
   */
  static bulkApproveMedia = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { mediaIds, notes } = req.body;
    const adminId = req.user!.id;

    if (!Array.isArray(mediaIds) || mediaIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Media IDs array is required',
      });
    }

    const results = [];
    for (const mediaId of mediaIds) {
      try {
        // Find pending upload request for this media
        const requests = await MediaService.getUploadRequests({ limit: 1000 });
        const request = requests.requests.find(r => r.media.toString() === mediaId);
        
        if (request) {
          const approvedRequest = await MediaService.approveUploadRequest(request.id, adminId, notes);
          results.push({ mediaId, status: 'approved', request: approvedRequest });
        } else {
          results.push({ mediaId, status: 'not_found', error: 'No pending request found' });
        }
      } catch (error) {
        results.push({ mediaId, status: 'error', error: (error as Error).message });
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Bulk approval completed',
      data: { results },
    });
  });

  /**
   * Bulk reject media (Admin only)
   * PUT /api/v1/admin/media/bulk-reject
   */
  static bulkRejectMedia = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { mediaIds, reason } = req.body;
    const adminId = req.user!.id;

    if (!Array.isArray(mediaIds) || mediaIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Media IDs array is required',
      });
    }

    if (!reason) {
      return res.status(400).json({
        success: false,
        error: 'Rejection reason is required',
      });
    }

    const results = [];
    for (const mediaId of mediaIds) {
      try {
        // Find pending upload request for this media
        const requests = await MediaService.getUploadRequests({ limit: 1000 });
        const request = requests.requests.find(r => r.media.toString() === mediaId);
        
        if (request) {
          const rejectedRequest = await MediaService.rejectUploadRequest(request.id, adminId, reason);
          results.push({ mediaId, status: 'rejected', request: rejectedRequest });
        } else {
          results.push({ mediaId, status: 'not_found', error: 'No pending request found' });
        }
      } catch (error) {
        results.push({ mediaId, status: 'error', error: (error as Error).message });
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Bulk rejection completed',
      data: { results },
    });
  });

  /**
   * Delete media (Admin only)
   * DELETE /api/v1/admin/media/:mediaId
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
}
