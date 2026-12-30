import * as service from '../services/allocation.service.js';
import { getRecommendedBedsForBooking } from '../services/recommendation.service.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getClient, getByIdOrThrow } from '../utils/query.js';
import { parseFilters } from '../validators/domain.validator.js';

export const listAllocations = asyncHandler(async (req, res) => {
  const result = await service.listAllocations(req, {
    ...req.query,
    filters: parseFilters(req.query, ['status', 'academic_period_id']),
  });
  return sendSuccess(res, result.items, 'Allocations retrieved', 200, result.meta);
});

export const allocateBed = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.allocateBed(req, req.body), 'Bed allocated', 201);
});

export const releaseAllocation = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.releaseAllocation(req, req.params.id, req.body.reason), 'Allocation released');
});

export const suggestBeds = asyncHandler(async (req, res) => {
  const booking = await getByIdOrThrow(getClient(req), 'bookings', req.params.bookingId, 'Booking');
  return sendSuccess(res, await getRecommendedBedsForBooking(req, booking), 'Suggested available beds');
});
