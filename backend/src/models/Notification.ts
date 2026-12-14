import mongoose, { Document, Schema, Types } from 'mongoose';

export interface INotification extends Document {
  businessId: Types.ObjectId;
  userId?: Types.ObjectId;
  title: string;
  message: string;
  type: 'order' | 'stock' | 'payment' | 'shipping' | 'return';
  link?: string;
  read: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['order', 'stock', 'payment', 'shipping', 'return'],
      default: 'order',
    },
    link: { type: String },
    read: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

NotificationSchema.index({ businessId: 1, read: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
