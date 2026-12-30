import { Router } from 'express';
import * as controller from '../controllers/bed.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { bedCreateSchema, bedUpdateSchema, listQuerySchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate);
const admin = authorize(ROLES.ADMIN);

router.get('/availability', admin, controller.getAvailability);
router.get('/', validateRequest({ query: listQuerySchema }), controller.listBeds);
router.post('/', admin, validateRequest({ body: bedCreateSchema }), controller.createBed);
router.patch('/:id', admin, validateRequest({ body: bedUpdateSchema }), controller.updateBed);
router.delete('/:id', admin, controller.deleteBed);

export default router;
