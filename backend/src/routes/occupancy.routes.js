import { Router } from 'express';
import * as controller from '../controllers/occupancy.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { listQuerySchema, occupancyCheckInSchema, occupancyCheckOutSchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate);
const admin = authorize(ROLES.ADMIN);

router.get('/', validateRequest({ query: listQuerySchema }), controller.listOccupancy);
router.post('/check-in', admin, validateRequest({ body: occupancyCheckInSchema }), controller.checkIn);
router.post('/check-out', admin, validateRequest({ body: occupancyCheckOutSchema }), controller.checkOut);

export default router;
