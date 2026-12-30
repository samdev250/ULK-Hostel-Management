import { Router } from 'express';
import * as controller from '../controllers/academicPeriod.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { academicPeriodSchema, listQuerySchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate);
const admin = authorize(ROLES.ADMIN);

router.get('/', validateRequest({ query: listQuerySchema }), controller.listAcademicPeriods);
router.get('/active', controller.getActivePeriod);
router.post('/', admin, validateRequest({ body: academicPeriodSchema }), controller.createAcademicPeriod);
router.patch('/:id', admin, validateRequest({ body: academicPeriodSchema.partial() }), controller.updateAcademicPeriod);

export default router;
