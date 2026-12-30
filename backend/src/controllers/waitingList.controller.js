import * as service from '../services/waitingList.service.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseFilters } from '../validators/domain.validator.js';

export const joinWaitingList = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.joinWaitingList(req, req.body), 'Joined waiting list', 201);
});

export const listWaitingList = asyncHandler(async (req, res) => {
  const result = await service.listWaitingList(req, {
    ...req.query,
    filters: parseFilters(req.query, ['status', 'academic_period_id']),
  });
  return sendSuccess(res, result.items, 'Waiting list retrieved', 200, result.meta);
});

export const offerVacancy = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.offerVacancy(req, req.params.id, req.body), 'Vacancy offer created');
});

export const respondToOffer = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.respondToOffer(req, req.params.id, req.body.accept), 'Offer response recorded');
});

export const removeFromWaitingList = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.removeFromWaitingList(req, req.params.id), 'Removed from waiting list');
});
