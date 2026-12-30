import { Router } from 'express';
import * as controller from '../controllers/room.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { listQuerySchema, roomCreateSchema, roomUpdateSchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate);
const admin = authorize(ROLES.ADMIN);

router.get('/', validateRequest({ query: listQuerySchema }), controller.listRooms);
router.get('/:id', controller.getRoom);
router.post('/', admin, validateRequest({ body: roomCreateSchema }), controller.createRoom);
router.patch('/:id', admin, validateRequest({ body: roomUpdateSchema }), controller.updateRoom);
router.delete('/:id', admin, controller.deleteRoom);

export default router;
