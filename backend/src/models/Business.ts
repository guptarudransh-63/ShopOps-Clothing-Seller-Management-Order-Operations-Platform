import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IBusiness extends Document {
  name: string;
  slug: string;
  ownerId: Types.ObjectId;
  currency: string;
  timezone: string;
  address?: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  contactEmail: string;
  contactPhone?: string;
  settings: {
    backordersEnabled: boolean;
    defaultTaxRatePercent: number;
    autoReserveOnOrder: boolean;
    lowStockThresholdDefault: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const BusinessSchema = new Schema<IBusiness>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    currency: { type: String, default: 'INR' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    address: {
      street: { type: String },
      city: { type: String },
      state: { type: String },
      postalCode: { type: String },
      country: { type: String, default: 'India' },
    },
    contactEmail: { type: String, required: true },
    contactPhone: { type: String },
    settings: {
      backordersEnabled: { type: Boolean, default: false },
      defaultTaxRatePercent: { type: Number, default: 5 }, // apparel 5% GST
      autoReserveOnOrder: { type: Boolean, default: true },
      lowStockThresholdDefault: { type: Number, default: 5 },
    },
  },
  { timestamps: true }
);

export const Business = mongoose.model<IBusiness>('Business', BusinessSchema);
