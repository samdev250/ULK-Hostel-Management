import { Router } from 'express';
import { getSplash } from '../controllers/splash.controller.js';

const router = Router();

router.get('/splash', getSplash);

export default router;
