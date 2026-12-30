import { Router } from 'express';
import { register, login, me, logout } from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { registerSchema, loginSchema } from '../validators/auth.validator.js';

const router = Router();

router.post('/register', validateRequest({ body: registerSchema }), register);
router.post('/login', validateRequest({ body: loginSchema }), login);
router.get('/me', authenticate, me);
router.post('/logout', authenticate, logout);

export default router;
