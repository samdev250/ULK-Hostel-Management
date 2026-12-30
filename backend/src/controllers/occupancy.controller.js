import * as service from '../services/occupancy.service.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseFilters } from '../validators/domain.validator.js';

export const checkIn = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.checkIn(req, req.body), 'Check-in recorded', 201);
});

export const checkOut = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.checkOut(req, req.body), 'Check-out recorded');
});

export const listOccupancy = asyncHandler(async (req, res) => {
  const result = await service.listOccupancyRecords(req, {
    ...req.query,
    filters: parseFilters(req.query, ['status']),
  });
  return sendSuccess(res, result.items, 'Occupancy records retrieved', 200, result.meta);
});
