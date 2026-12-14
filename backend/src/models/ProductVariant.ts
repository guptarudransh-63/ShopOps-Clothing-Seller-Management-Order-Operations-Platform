import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IProductVariant extends Document {
  businessId: Types.ObjectId;
  productId: Types.ObjectId;
  sku: string;
  barcode?: string;
  size: string;
  color: string;
  priceOverrideCents?: number;
  costPriceCents?: number;
  onHandStock: number;
  reservedStock: number;
  lowStockThreshold: number;
  status: 'active' | 'archived';
  availableStock: number;
  createdAt: Date;
  updatedAt: Date;
}

const ProductVariantSchema = new Schema<IProductVariant>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    sku: { type: String, required: true, uppercase: true, trim: true },
    barcode: { type: String, trim: true },
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    priceOverrideCents: { type: Number, min: 0 },
    costPriceCents: { type: Number, min: 0 },
    onHandStock: { type: Number, required: true, default: 0, min: 0 },
    reservedStock: { type: Number, required: true, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    status: { type: String, enum: ['active', 'archived'], default: 'active', index: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

ProductVariantSchema.virtual('availableStock').get(function () {
  return Math.max(0, this.onHandStock - this.reservedStock);
});

// Compound unique index: SKU is unique per business
ProductVariantSchema.index({ businessId: 1, sku: 1 }, { unique: true });
ProductVariantSchema.index({ businessId: 1, productId: 1, size: 1, color: 1 });

export const ProductVariant = mongoose.model<IProductVariant>('ProductVariant', ProductVariantSchema);
