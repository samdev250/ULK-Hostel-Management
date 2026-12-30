import { Router } from 'express';
import * as controller from '../controllers/booking.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import {
  bookingCreateSchema, bookingReviewSchema, cancelBookingSchema, listQuerySchema, preferencesSchema,
} from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate);
const admin = authorize(ROLES.ADMIN);

router.get('/recommendations', controller.getRecommendationsForStudent);
router.put('/preferences', validateRequest({ body: preferencesSchema }), controller.savePreferences);
router.post('/', authorize(ROLES.STUDENT), validateRequest({ body: bookingCreateSchema }), controller.createBooking);
router.get('/', validateRequest({ query: listQuerySchema }), controller.listBookings);
router.get('/:id', controller.getBooking);
router.get('/:id/history', controller.getBookingHistory);
router.get('/:id/recommended-beds', admin, controller.getRecommendedBeds);
router.patch('/:id/review', admin, validateRequest({ body: bookingReviewSchema }), controller.reviewBooking);
router.post('/:id/cancel', validateRequest({ body: cancelBookingSchema }), controller.cancelBooking);

export default router;
