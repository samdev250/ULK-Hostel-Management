import * as service from '../services/room.service.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseFilters } from '../validators/domain.validator.js';

export const listRooms = asyncHandler(async (req, res) => {
  const result = await service.listRooms(req, {
    ...req.query,
    hostelId: req.query.hostelId,
    filters: parseFilters(req.query, ['room_type']),
  });
  return sendSuccess(res, result.items, 'Rooms retrieved', 200, result.meta);
});

export const getRoom = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.getRoom(req, req.params.id), 'Room details');
});

export const createRoom = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.createRoom(req, req.body), 'Room created', 201);
});

export const updateRoom = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.updateRoom(req, req.params.id, req.body), 'Room updated');
});

export const deleteRoom = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.deleteRoom(req, req.params.id), 'Room deleted');
});
