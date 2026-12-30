import * as service from '../services/inquiry.service.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseFilters } from '../validators/domain.validator.js';

export const createInquiry = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.createInquiry(req, req.body), 'Inquiry created', 201);
});

export const listInquiries = asyncHandler(async (req, res) => {
  const result = await service.listInquiries(req, {
    ...req.query,
    filters: parseFilters(req.query, ['status', 'hostel_id']),
  });
  return sendSuccess(res, result.items, 'Inquiries retrieved', 200, result.meta);
});

export const getInquiry = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.getInquiry(req, req.params.id), 'Inquiry details');
});

export const addMessage = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.addMessage(req, req.params.id, req.body.body), 'Message added', 201);
});

export const updateStatus = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.updateInquiryStatus(req, req.params.id, req.body.status), 'Inquiry status updated');
});
