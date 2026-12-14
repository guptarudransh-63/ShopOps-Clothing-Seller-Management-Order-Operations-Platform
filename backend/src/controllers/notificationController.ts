import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { NotificationService } from '../services/notificationService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class NotificationController {
  static async listNotifications(req: AuthenticatedRequest, res: Response) {
    try {
      const notifications = await NotificationService.listNotifications(req.business!._id.toString());
      return sendSuccess(res, notifications);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async markAsRead(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const updated = await NotificationService.markAsRead(req.business!._id.toString(), id);
      return sendSuccess(res, updated, 'Notification marked as read');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async markAllAsRead(req: AuthenticatedRequest, res: Response) {
    try {
      await NotificationService.markAllAsRead(req.business!._id.toString());
      return sendSuccess(res, { success: true }, 'All notifications marked as read');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }
}
