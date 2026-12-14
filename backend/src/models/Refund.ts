import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IRefund extends Document {
  businessId: Types.ObjectId;
  orderId: Types.ObjectId;
  returnRequestId?: Types.ObjectId;
  amountCents: number;
  reason: string;
  paymentMethod: string;
  transactionRef?: string;
  approvedBy: Types.ObjectId;
  processedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const RefundSchema = new Schema<IRefund>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    returnRequestId: { type: Schema.Types.ObjectId, ref: 'ReturnRequest' },
    amountCents: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true },
    paymentMethod: { type: String, default: 'original_payment_method' },
    transactionRef: { type: String },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    processedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Refund = mongoose.model<IRefund>('Refund', RefundSchema);
