import { Router } from 'express';
import { exportReport } from '../controllers/analytics.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';

const router = Router();
router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/export', exportReport);

export default router;
