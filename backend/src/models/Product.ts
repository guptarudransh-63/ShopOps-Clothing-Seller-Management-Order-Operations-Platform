import mongoose, { Document, Schema, Types } from 'mongoose';
import { ProductStatus } from '../types';

export interface IProduct extends Document {
  businessId: Types.ObjectId;
  name: string;
  description: string;
  category: string;
  brand?: string;
  season?: string;
  tags: string[];
  images: string[];
  basePriceCents: number;
  costPriceCents: number;
  status: ProductStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: { type: String, required: true, trim: true, index: true },
    brand: { type: String, trim: true },
    season: { type: String, trim: true },
    tags: [{ type: String, trim: true }],
    images: [{ type: String }],
    basePriceCents: { type: Number, required: true, min: 0 },
    costPriceCents: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'published',
      index: true,
    },
  },
  { timestamps: true }
);

ProductSchema.index({ businessId: 1, name: 1 });
ProductSchema.index({ businessId: 1, category: 1 });

export const Product = mongoose.model<IProduct>('Product', ProductSchema);
