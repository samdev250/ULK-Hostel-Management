import * as service from '../services/booking.service.js';
import { getRecommendedBedsForBooking, getRecommendations } from '../services/recommendation.service.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseFilters } from '../validators/domain.validator.js';

export const createBooking = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.createBooking(req, req.body), 'Application submitted', 201);
});

export const listBookings = asyncHandler(async (req, res) => {
  const result = await service.listBookings(req, {
    ...req.query,
    filters: parseFilters(req.query, ['status', 'academic_period_id']),
  });
  return sendSuccess(res, result.items, 'Bookings retrieved', 200, result.meta);
});

export const getBooking = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.getBooking(req, req.params.id), 'Booking details');
});

export const reviewBooking = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.reviewBooking(req, req.params.id, req.body), 'Booking decision recorded');
});

export const cancelBooking = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.cancelBooking(req, req.params.id, req.body.reason), 'Booking cancelled');
});

export const getBookingHistory = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.getBookingHistory(req, req.params.id), 'Booking status history');
});

export const savePreferences = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.getOrCreatePreferences(req, req.body), 'Preferences saved');
});

export const getRecommendationsForStudent = asyncHandler(async (req, res) => {
  return sendSuccess(res, await getRecommendations(req, req.query.periodId ?? null), 'Accommodation recommendations');
});

export const getRecommendedBeds = asyncHandler(async (req, res) => {
  const booking = await service.getBooking(req, req.params.id);
  const beds = await getRecommendedBedsForBooking(req, booking);
  return sendSuccess(res, beds, 'Recommended available beds');
});
