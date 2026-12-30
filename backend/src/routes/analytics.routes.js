import { Router } from 'express';
import * as controller from '../controllers/analytics.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';

const router = Router();
router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/overview', controller.getOverview);
router.get('/semester-comparison', controller.getSemesterComparison);

export default router;
