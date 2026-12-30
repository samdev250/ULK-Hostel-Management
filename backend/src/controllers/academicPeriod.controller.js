import * as service from '../services/academicPeriod.service.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listAcademicPeriods = asyncHandler(async (req, res) => {
  const result = await service.listAcademicPeriods(req, req.query);
  return sendSuccess(res, result.items, 'Academic periods retrieved', 200, result.meta);
});

export const getActivePeriod = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.getActivePeriod(req), 'Active academic period');
});

export const createAcademicPeriod = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.createAcademicPeriod(req, req.body), 'Academic period created', 201);
});

export const updateAcademicPeriod = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.updateAcademicPeriod(req, req.params.id, req.body), 'Academic period updated');
});
