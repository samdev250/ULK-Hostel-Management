import { Router } from 'express';
import * as controller from '../controllers/waitingList.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize, ROLES } from '../middlewares/authorize.js';
import { validateRequest } from '../middlewares/validateRequest.js';
import { listQuerySchema, waitingListJoinSchema, waitingOfferSchema, waitingRespondSchema } from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate);
const admin = authorize(ROLES.ADMIN);

router.get('/', validateRequest({ query: listQuerySchema }), controller.listWaitingList);
router.post('/', authorize(ROLES.STUDENT), validateRequest({ body: waitingListJoinSchema }), controller.joinWaitingList);
router.patch('/:id/offer', admin, validateRequest({ body: waitingOfferSchema }), controller.offerVacancy);
router.patch('/:id/respond', authorize(ROLES.STUDENT), validateRequest({ body: waitingRespondSchema }), controller.respondToOffer);
router.delete('/:id', admin, controller.removeFromWaitingList);

export default router;
