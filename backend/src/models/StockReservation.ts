import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IStockReservation extends Document {
  businessId: Types.ObjectId;
  orderId: Types.ObjectId;
  variantId: Types.ObjectId;
  quantity: number;
  status: 'reserved' | 'committed' | 'released';
  createdAt: Date;
  updatedAt: Date;
}

const StockReservationSchema = new Schema<IStockReservation>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    variantId: { type: Schema.Types.ObjectId, ref: 'ProductVariant', required: true, index: true },
    quantity: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['reserved', 'committed', 'released'],
      default: 'reserved',
      index: true,
    },
  },
  { timestamps: true }
);

export const StockReservation = mongoose.model<IStockReservation>('StockReservation', StockReservationSchema);
