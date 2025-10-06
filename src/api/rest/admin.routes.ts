import { Router } from 'express';
import { AdminController } from '@/controllers/rest';
import { authenticate, requireAdmin } from '@/middleware/auth';
import { validateBody, validateQuery, validateMongoId } from '@/middleware/validation';
import {
  getMediaQuerySchema,
  approveRequestSchema,
  rejectRequestSchema,
  bulkApproveSchema,
  bulkRejectSchema,
} from '@/schemas/validation/media.schema';

const router: Router = Router();

// All admin routes require authentication and admin role
router.use(authenticate, requireAdmin);

/**
 * @route   GET /api/v1/admin/dashboard
 * @desc    Get dashboard statistics
 * @access  Admin only
 */
router.get('/dashboard', AdminController.getDashboardStats);

/**
 * @route   GET /api/v1/admin/upload-requests
 * @desc    Get upload requests pending approval
 * @access  Admin only
 */
router.get('/upload-requests', AdminController.getUploadRequests);

/**
 * @route   PUT /api/v1/admin/upload-requests/:requestId/approve
 * @desc    Approve upload request
 * @access  Admin only
 */
router.put('/upload-requests/:requestId/approve', 
  validateMongoId('requestId'), 
  validateBody(approveRequestSchema), 
  AdminController.approveUploadRequest
);

/**
 * @route   PUT /api/v1/admin/upload-requests/:requestId/reject
 * @desc    Reject upload request
 * @access  Admin only
 */
router.put('/upload-requests/:requestId/reject', 
  validateMongoId('requestId'), 
  validateBody(rejectRequestSchema), 
  AdminController.rejectUploadRequest
);

/**
 * @route   GET /api/v1/admin/media
 * @desc    Get all media (admin view)
 * @access  Admin only
 */
router.get('/media', validateQuery(getMediaQuerySchema), AdminController.getAllMedia);

/**
 * @route   PUT /api/v1/admin/media/bulk-approve
 * @desc    Bulk approve media
 * @access  Admin only
 */
router.put('/media/bulk-approve', validateBody(bulkApproveSchema), AdminController.bulkApproveMedia);

/**
 * @route   PUT /api/v1/admin/media/bulk-reject
 * @desc    Bulk reject media
 * @access  Admin only
 */
router.put('/media/bulk-reject', validateBody(bulkRejectSchema), AdminController.bulkRejectMedia);

/**
 * @route   DELETE /api/v1/admin/media/:mediaId
 * @desc    Delete media (admin)
 * @access  Admin only
 */
router.delete('/media/:mediaId', validateMongoId('mediaId'), AdminController.deleteMedia);

export default router;
