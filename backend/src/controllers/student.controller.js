import * as service from '../services/student.service.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseFilters } from '../validators/domain.validator.js';
import { getClient } from '../utils/query.js';

export const listStudents = asyncHandler(async (req, res) => {
  const result = await service.listStudents(req, { ...req.query, filters: parseFilters(req.query, ['enrollment_status', 'year_of_study']) });
  return sendSuccess(res, result.items, 'Students retrieved', 200, result.meta);
});

export const getMyProfile = asyncHandler(async (req, res) => {
  const data = await service.getStudentForUser(getClient(req), req.user.id);
  return sendSuccess(res, data, 'Student profile');
});

export const createMyProfile = asyncHandler(async (req, res) => {
  const data = await service.createStudentRecord(req, req.body);
  return sendSuccess(res, data, 'Student profile created', 201);
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const data = await service.updateOwnProfile(req, req.body);
  return sendSuccess(res, data, 'Profile updated');
});

export const verifyStudent = asyncHandler(async (req, res) => {
  const data = await service.verifyStudent(req, req.params.id, req.body.isVerified);
  return sendSuccess(res, data, 'Student verification updated');
});
