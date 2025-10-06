import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import mediaRoutes from './media.routes';
import adminRoutes from './admin.routes';

const router: Router = Router();

// Mount route modules
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/media', mediaRoutes);
router.use('/admin', adminRoutes);

// Health check for API
router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'REST API is healthy',
    timestamp: new Date().toISOString(),
  });
});

export default router;