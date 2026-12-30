import { Router } from 'express';
import * as controller from '../controllers/allocation.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { allocationSchema, listQuerySchema, releaseAllocationSchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate);
const admin = authorize(ROLES.ADMIN);

router.get('/', validateRequest({ query: listQuerySchema }), controller.listAllocations);
router.get('/suggest/:bookingId', admin, controller.suggestBeds);
router.post('/', admin, validateRequest({ body: allocationSchema }), controller.allocateBed);
router.patch('/:id/release', admin, validateRequest({ body: releaseAllocationSchema }), controller.releaseAllocation);

export default router;
