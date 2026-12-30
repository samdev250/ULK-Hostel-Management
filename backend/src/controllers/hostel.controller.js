import * as service from '../services/hostel.service.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseFilters } from '../validators/domain.validator.js';

export const listHostels = asyncHandler(async (req, res) => {
  const result = await service.listHostels(req, {
    ...req.query,
    filters: parseFilters(req.query, ['gender_policy', 'campus_zone', 'is_active']),
  });
  return sendSuccess(res, result.items, 'Hostels retrieved', 200, result.meta);
});

export const getHostel = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.getHostel(req, req.params.id), 'Hostel details');
});

export const createHostel = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.createHostel(req, req.body), 'Hostel created', 201);
});

export const updateHostel = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.updateHostel(req, req.params.id, req.body), 'Hostel updated');
});

export const addFacility = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.addHostelFacility(req, req.params.id, req.body.facility), 'Facility added', 201);
});

export const removeFacility = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.removeHostelFacility(req, req.params.id, req.params.facilityId), 'Facility removed');
});

export const addImage = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.addHostelImage(req, req.params.id, req.body), 'Image recorded', 201);
});

export const deleteImage = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.deleteHostelImage(req, req.params.id, req.params.imageId), 'Image removed');
});
