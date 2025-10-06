import { Router } from 'express';
import { MediaController } from '@/controllers/rest';
import { authenticate, optionalAuth, requireUser } from '@/middleware/auth';
import { uploadSingle, handleUploadError } from '@/middleware/upload';
import { validateBody, validateQuery, validateMongoId, validateFile } from '@/middleware/validation';
import {
  uploadMediaSchema,
  updateMediaSchema,
  getMediaQuerySchema,
  addCommentSchema,
  updateCommentSchema,
  getCommentsQuerySchema,
} from '@/schemas/validation/media.schema';

const router: Router = Router();

/**
 * @route   GET /api/v1/media/feed
 * @desc    Get public media feed
 * @access  Public
 */
router.get('/feed', validateQuery(getMediaQuerySchema), MediaController.getPublicFeed);

/**
 * @route   GET /api/v1/media/stats
 * @desc    Get media statistics
 * @access  Public
 */
router.get('/stats', MediaController.getMediaStats);

/**
 * @route   GET /api/v1/media/my-media
 * @desc    Get user's own media
 * @access  Private (User/Admin)
 */
router.get('/my-media', authenticate, requireUser, validateQuery(getMediaQuerySchema), MediaController.getMyMedia);

/**
 * @route   POST /api/v1/media/upload
 * @desc    Upload media
 * @access  Private (User/Admin)
 */
router.post('/upload', 
  authenticate, 
  requireUser, 
  uploadSingle('file'),
  validateFile({
    required: true,
    maxSize: 50 * 1024 * 1024, // 50MB
    allowedTypes: [
      'image/jpeg',
      'image/png', 
      'image/gif',
      'image/webp',
      'video/mp4',
      'video/mpeg',
      'video/quicktime',
      'audio/mpeg',
      'audio/wav',
      'application/pdf',
      'text/plain',
    ],
  }),
  validateBody(uploadMediaSchema),
  handleUploadError,
  MediaController.uploadMedia
);

/**
 * @route   GET /api/v1/media
 * @desc    Get media list with filtering
 * @access  Public (with optional auth for personalized results)
 */
router.get('/', optionalAuth, validateQuery(getMediaQuerySchema), MediaController.getMediaList);

/**
 * @route   GET /api/v1/media/:mediaId
 * @desc    Get media by ID
 * @access  Public (with optional auth)
 */
router.get('/:mediaId', optionalAuth, validateMongoId('mediaId'), MediaController.getMediaById);

/**
 * @route   PUT /api/v1/media/:mediaId
 * @desc    Update media
 * @access  Private (Owner/Admin)
 */
router.put('/:mediaId', authenticate, requireUser, validateMongoId('mediaId'), validateBody(updateMediaSchema), MediaController.updateMedia);

/**
 * @route   DELETE /api/v1/media/:mediaId
 * @desc    Delete media
 * @access  Private (Owner/Admin)
 */
router.delete('/:mediaId', authenticate, requireUser, validateMongoId('mediaId'), MediaController.deleteMedia);

/**
 * @route   GET /api/v1/media/:mediaId/download
 * @desc    Download media file
 * @access  Public (with optional auth for access control)
 */
router.get('/:mediaId/download', optionalAuth, validateMongoId('mediaId'), MediaController.downloadMedia);

/**
 * @route   POST /api/v1/media/:mediaId/like
 * @desc    Like media
 * @access  Private (User/Admin)
 */
router.post('/:mediaId/like', authenticate, requireUser, validateMongoId('mediaId'), MediaController.likeMedia);

/**
 * @route   DELETE /api/v1/media/:mediaId/like
 * @desc    Unlike media
 * @access  Private (User/Admin)
 */
router.delete('/:mediaId/like', authenticate, requireUser, validateMongoId('mediaId'), MediaController.unlikeMedia);

/**
 * @route   POST /api/v1/media/:mediaId/dislike
 * @desc    Dislike media
 * @access  Private (User/Admin)
 */
router.post('/:mediaId/dislike', authenticate, requireUser, validateMongoId('mediaId'), MediaController.dislikeMedia);

/**
 * @route   DELETE /api/v1/media/:mediaId/dislike
 * @desc    Remove dislike from media
 * @access  Private (User/Admin)
 */
router.delete('/:mediaId/dislike', authenticate, requireUser, validateMongoId('mediaId'), MediaController.removeDislikeMedia);

/**
 * @route   POST /api/v1/media/:mediaId/comments
 * @desc    Add comment to media
 * @access  Private (User/Admin)
 */
router.post('/:mediaId/comments', authenticate, requireUser, validateMongoId('mediaId'), validateBody(addCommentSchema), MediaController.addComment);

/**
 * @route   GET /api/v1/media/:mediaId/comments
 * @desc    Get comments for media
 * @access  Public (with optional auth)
 */
router.get('/:mediaId/comments', optionalAuth, validateMongoId('mediaId'), validateQuery(getCommentsQuerySchema), MediaController.getMediaComments);

/**
 * @route   PUT /api/v1/media/comments/:commentId
 * @desc    Update comment
 * @access  Private (Owner/Admin)
 */
router.put('/comments/:commentId', authenticate, requireUser, validateMongoId('commentId'), validateBody(updateCommentSchema), MediaController.updateComment);

/**
 * @route   DELETE /api/v1/media/comments/:commentId
 * @desc    Delete comment
 * @access  Private (Owner/Admin)
 */
router.delete('/comments/:commentId', authenticate, requireUser, validateMongoId('commentId'), MediaController.deleteComment);

export default router;
