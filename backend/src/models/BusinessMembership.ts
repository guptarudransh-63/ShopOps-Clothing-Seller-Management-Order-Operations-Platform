import mongoose, { Document, Schema, Types } from 'mongoose';
import { Role } from '../types';

export interface IBusinessMembership extends Document {
  businessId: Types.ObjectId;
  userId: Types.ObjectId;
  role: Role;
  status: 'active' | 'invited' | 'disabled';
  createdAt: Date;
  updatedAt: Date;
}

const BusinessMembershipSchema = new Schema<IBusinessMembership>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: {
      type: String,
      enum: ['Owner', 'Manager', 'Order Staff', 'Inventory Staff'],
      default: 'Order Staff',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'invited', 'disabled'],
      default: 'active',
    },
  },
  { timestamps: true }
);

BusinessMembershipSchema.index({ businessId: 1, userId: 1 }, { unique: true });

export const BusinessMembership = mongoose.model<IBusinessMembership>('BusinessMembership', BusinessMembershipSchema);
