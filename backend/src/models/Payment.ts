import mongoose, { Document, Schema, Types } from 'mongoose';
import { PaymentMethod } from '../types';

export interface IPayment extends Document {
  businessId: Types.ObjectId;
  orderId: Types.ObjectId;
  amountCents: number;
  paymentMethod: PaymentMethod;
  status: 'pending' | 'successful' | 'failed' | 'reversed';
  referenceNumber?: string;
  paymentDate: Date;
  recordedBy: Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    amountCents: { type: Number, required: true, min: 1 },
    paymentMethod: {
      type: String,
      enum: ['upi', 'cash', 'bank_transfer', 'card', 'cod', 'other'],
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'successful', 'failed', 'reversed'],
      default: 'successful',
      index: true,
    },
    referenceNumber: { type: String, trim: true },
    paymentDate: { type: Date, default: Date.now },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    notes: { type: String },
  },
  { timestamps: true }
);

PaymentSchema.index({ businessId: 1, paymentDate: -1 });

export const Payment = mongoose.model<IPayment>('Payment', PaymentSchema);
