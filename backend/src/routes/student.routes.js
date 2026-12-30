import { Router } from 'express';
import * as controller from '../controllers/student.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { listQuerySchema, studentCreateSchema, studentUpdateSchema, verifyStudentSchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate);

router.get('/me', controller.getMyProfile);
router.post('/', validateRequest({ body: studentCreateSchema }), controller.createMyProfile);
router.patch('/me', validateRequest({ body: studentUpdateSchema }), controller.updateMyProfile);
router.get('/', authorize(ROLES.ADMIN), validateRequest({ query: listQuerySchema }), controller.listStudents);
router.patch('/:id/verify', authorize(ROLES.ADMIN), validateRequest({ body: verifyStudentSchema }), controller.verifyStudent);

export default router;
