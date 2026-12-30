import { Router } from 'express';
import * as controller from '../controllers/hostel.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { facilitySchema, hostelCreateSchema, hostelImageSchema, hostelUpdateSchema, listQuerySchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate);

const admin = authorize(ROLES.ADMIN);

router.get('/', validateRequest({ query: listQuerySchema }), controller.listHostels);
router.get('/:id', controller.getHostel);
router.post('/', admin, validateRequest({ body: hostelCreateSchema }), controller.createHostel);
router.patch('/:id', admin, validateRequest({ body: hostelUpdateSchema }), controller.updateHostel);
router.post('/:id/facilities', admin, validateRequest({ body: facilitySchema }), controller.addFacility);
router.delete('/:id/facilities/:facilityId', admin, controller.removeFacility);
router.post('/:id/images', admin, validateRequest({ body: hostelImageSchema }), controller.addImage);
router.delete('/:id/images/:imageId', admin, controller.deleteImage);

export default router;
