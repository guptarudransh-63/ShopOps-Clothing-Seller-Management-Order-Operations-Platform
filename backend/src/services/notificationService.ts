import { Types } from 'mongoose';
import { Notification, INotification } from '../models/Notification';

export class NotificationService {
  static async createNotification(data: {
    businessId: string;
    userId?: string;
    title: string;
    message: string;
    type: 'order' | 'stock' | 'payment' | 'shipping' | 'return';
    link?: string;
  }) {
    return Notification.create({
      businessId: new Types.ObjectId(data.businessId),
      userId: data.userId ? new Types.ObjectId(data.userId) : undefined,
      title: data.title,
      message: data.message,
      type: data.type,
      link: data.link,
      read: false,
    });
  }

  static async listNotifications(businessId: string, limit: number = 20) {
    return Notification.find({ businessId: new Types.ObjectId(businessId) })
      .sort({ createdAt: -1 })
      .limit(limit);
  }

  static async markAsRead(businessId: string, notificationId: string) {
    return Notification.findOneAndUpdate(
      {
        _id: new Types.ObjectId(notificationId),
        businessId: new Types.ObjectId(businessId),
      },
      { read: true },
      { new: true }
    );
  }

  static async markAllAsRead(businessId: string) {
    return Notification.updateMany(
      { businessId: new Types.ObjectId(businessId), read: false },
      { read: true }
    );
  }
}
