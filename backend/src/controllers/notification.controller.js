import * as service from '../services/notification.service.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const result = await service.listNotifications(req, req.query);
  return sendSuccess(res, result.items, 'Notifications retrieved', 200, result.meta);
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.getUnreadCount(req), 'Unread notification count');
});

export const markRead = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.markNotificationRead(req, req.params.id), 'Notification marked as read');
});

export const markAllRead = asyncHandler(async (req, res) => {
  return sendSuccess(res, await service.markAllNotificationsRead(req), 'All notifications marked as read');
});
