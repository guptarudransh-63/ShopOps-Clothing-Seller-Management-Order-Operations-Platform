import mongoose, { Document, Schema, Types } from 'mongoose';
import { Address, OrderChannel } from '../types';

export interface ICustomer extends Document {
  businessId: Types.ObjectId;
  name: string;
  phone: string;
  email?: string;
  defaultAddress?: Address;
  additionalAddresses: Address[];
  tags: string[];
  preferredChannel: OrderChannel;
  notes?: string;
  totalOrders: number;
  totalSpentCents: number;
  totalRefundsCents: number;
  lastOrderDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AddressSchema = new Schema(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    street1: { type: String, required: true },
    street2: { type: String },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, default: 'India' },
  },
  { _id: false }
);

const CustomerSchema = new Schema<ICustomer>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true, index: true },
    email: { type: String, lowercase: true, trim: true },
    defaultAddress: AddressSchema,
    additionalAddresses: [AddressSchema],
    tags: [{ type: String, trim: true }],
    preferredChannel: {
      type: String,
      enum: ['instagram', 'whatsapp', 'website', 'marketplace', 'walk_in', 'phone', 'other'],
      default: 'instagram',
    },
    notes: { type: String },
    totalOrders: { type: Number, default: 0 },
    totalSpentCents: { type: Number, default: 0 },
    totalRefundsCents: { type: Number, default: 0 },
    lastOrderDate: { type: Date },
  },
  { timestamps: true }
);

CustomerSchema.index({ businessId: 1, phone: 1 });
CustomerSchema.index({ businessId: 1, email: 1 });

export const Customer = mongoose.model<ICustomer>('Customer', CustomerSchema);
