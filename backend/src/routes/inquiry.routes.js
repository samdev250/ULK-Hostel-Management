import { Router } from 'express';
import * as controller from '../controllers/inquiry.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { inquiryCreateSchema, inquiryMessageSchema, inquiryStatusSchema, listQuerySchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', validateRequest({ query: listQuerySchema }), controller.listInquiries);
router.post('/', validateRequest({ body: inquiryCreateSchema }), controller.createInquiry);
router.get('/:id', controller.getInquiry);
router.post('/:id/messages', validateRequest({ body: inquiryMessageSchema }), controller.addMessage);
router.patch('/:id/status', authorize(ROLES.ADMIN), validateRequest({ body: inquiryStatusSchema }), controller.updateStatus);

export default router;
