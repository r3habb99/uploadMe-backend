import { Router } from 'express';
import restRoutes from '@/api/rest';

const router: Router = Router();

// Mount REST API routes
router.use('/', restRoutes);

export default router;