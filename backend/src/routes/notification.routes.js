import { Router } from 'express';
import * as controller from '../controllers/notification.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { listQuerySchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', validateRequest({ query: listQuerySchema }), controller.listNotifications);
router.get('/unread-count', controller.getUnreadCount);
router.patch('/read-all', controller.markAllRead);
router.patch('/:id/read', controller.markRead);

export default router;
