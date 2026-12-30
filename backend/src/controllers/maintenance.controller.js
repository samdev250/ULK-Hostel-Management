import * as service from '../services/maintenance.service.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseFilters } from '../validators/domain.validator.js';

export const createRequest = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.createMaintenanceRequest(req, req.body), 'Maintenance report submitted', 201);
});

export const listRequests = asyncHandler(async (req, res) => {
  const result = await service.listMaintenanceRequests(req, {
    ...req.query,
    filters: parseFilters(req.query, ['status', 'category', 'priority']),
  });
  return sendSuccess(res, result.items, 'Maintenance requests retrieved', 200, result.meta);
});

export const updateStatus = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.updateMaintenanceStatus(req, req.params.id, req.body), 'Maintenance status updated');
});

export const listUpdates = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.listMaintenanceUpdates(req, req.params.id), 'Maintenance updates retrieved');
});
