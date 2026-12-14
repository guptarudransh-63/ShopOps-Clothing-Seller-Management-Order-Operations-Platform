import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IShipment extends Document {
  businessId: Types.ObjectId;
  orderId: Types.ObjectId;
  courierName: string;
  trackingNumber: string;
  shippingCostCents: number;
  dispatchDate: Date;
  expectedDeliveryDate?: Date;
  deliveredAt?: Date;
  status: 'created' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'rto' | 'failed';
  failureReason?: string;
  deliveryNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ShipmentSchema = new Schema<IShipment>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    courierName: { type: String, required: true, trim: true },
    trackingNumber: { type: String, required: true, trim: true },
    shippingCostCents: { type: Number, default: 0 },
    dispatchDate: { type: Date, default: Date.now },
    expectedDeliveryDate: { type: Date },
    deliveredAt: { type: Date },
    status: {
      type: String,
      enum: ['created', 'in_transit', 'out_for_delivery', 'delivered', 'rto', 'failed'],
      default: 'created',
      index: true,
    },
    failureReason: { type: String },
    deliveryNotes: { type: String },
  },
  { timestamps: true }
);

ShipmentSchema.index({ businessId: 1, trackingNumber: 1 });

export const Shipment = mongoose.model<IShipment>('Shipment', ShipmentSchema);
