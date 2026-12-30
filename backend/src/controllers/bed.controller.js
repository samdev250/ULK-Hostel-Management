import * as service from '../services/bed.service.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseFilters } from '../validators/domain.validator.js';

export const listBeds = asyncHandler(async (req, res) => {
  const result = await service.listBeds(req, {
    ...req.query,
    roomId: req.query.roomId,
    filters: parseFilters(req.query, ['status']),
  });
  return sendSuccess(res, result.items, 'Beds retrieved', 200, result.meta);
});

export const getAvailability = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.getBedAvailability(req, req.query.periodId ?? null), 'Bed availability');
});

export const createBed = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.createBed(req, req.body), 'Bed created', 201);
});

export const updateBed = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.updateBed(req, req.params.id, req.body), 'Bed updated');
});

export const deleteBed = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.deleteBed(req, req.params.id), 'Bed deleted');
});
