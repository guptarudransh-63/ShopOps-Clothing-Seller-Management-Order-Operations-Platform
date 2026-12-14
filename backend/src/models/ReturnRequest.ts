import mongoose, { Document, Schema, Types } from 'mongoose';
import { InspectionResult, ReturnResolution, ReturnStatus } from '../types';

export interface IReturnRequest extends Document {
  businessId: Types.ObjectId;
  orderId: Types.ObjectId;
  orderItemId: Types.ObjectId;
  variantId: Types.ObjectId;
  quantity: number;
  reason: string;
  customerComments?: string;
  status: ReturnStatus;
  inspectionResult: InspectionResult;
  resolutionType?: ReturnResolution;
  restockedQuantity: number;
  refundAmountCents?: number;
  exchangeVariantId?: Types.ObjectId;
  exchangePriceDifferenceCents?: number;
  createdAt: Date;
  updatedAt: Date;
}

const ReturnRequestSchema = new Schema<IReturnRequest>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    orderItemId: { type: Schema.Types.ObjectId, required: true },
    variantId: { type: Schema.Types.ObjectId, ref: 'ProductVariant', required: true },
    quantity: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true },
    customerComments: { type: String },
    status: {
      type: String,
      enum: ['requested', 'approved', 'rejected', 'received', 'inspected', 'resolved'],
      default: 'requested',
      index: true,
    },
    inspectionResult: {
      type: String,
      enum: ['pending', 'reusable', 'damaged', 'scrapped'],
      default: 'pending',
    },
    resolutionType: {
      type: String,
      enum: ['refund', 'exchange', 'store_credit', 'rejected'],
    },
    restockedQuantity: { type: Number, default: 0 },
    refundAmountCents: { type: Number },
    exchangeVariantId: { type: Schema.Types.ObjectId, ref: 'ProductVariant' },
    exchangePriceDifferenceCents: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ReturnRequestSchema.index({ businessId: 1, status: 1 });

export const ReturnRequest = mongoose.model<IReturnRequest>('ReturnRequest', ReturnRequestSchema);
