import { Router } from 'express';
import * as controller from '../controllers/maintenance.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { listQuerySchema, maintenanceCreateSchema, maintenanceUpdateSchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate);
const admin = authorize(ROLES.ADMIN);

router.get('/', validateRequest({ query: listQuerySchema }), controller.listRequests);
router.post('/', validateRequest({ body: maintenanceCreateSchema }), controller.createRequest);
router.get('/:id/updates', controller.listUpdates);
router.patch('/:id/status', admin, validateRequest({ body: maintenanceUpdateSchema }), controller.updateStatus);

export default router;
