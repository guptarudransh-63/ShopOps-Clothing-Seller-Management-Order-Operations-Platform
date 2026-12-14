import mongoose, { Document, Schema, Types } from 'mongoose';
import { InventoryMovementType } from '../types';

export interface IInventoryLedger extends Document {
  businessId: Types.ObjectId;
  variantId: Types.ObjectId;
  quantityChange: number;
  previousOnHand: number;
  newOnHand: number;
  previousReserved?: number;
  newReserved?: number;
  movementType: InventoryMovementType;
  referenceType?: 'Order' | 'ReturnRequest' | 'ManualAdjustment' | 'Initial' | 'Receipt';
  referenceId?: Types.ObjectId;
  reason?: string;
  actorId?: Types.ObjectId;
  createdAt: Date;
}

const InventoryLedgerSchema = new Schema<IInventoryLedger>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    variantId: { type: Schema.Types.ObjectId, ref: 'ProductVariant', required: true, index: true },
    quantityChange: { type: Number, required: true },
    previousOnHand: { type: Number, required: true },
    newOnHand: { type: Number, required: true },
    previousReserved: { type: Number },
    newReserved: { type: Number },
    movementType: {
      type: String,
      enum: [
        'initial',
        'receipt',
        'adjustment',
        'order_reservation',
        'order_fulfillment',
        'reservation_release',
        'return_restock',
        'damaged',
      ],
      required: true,
      index: true,
    },
    referenceType: { type: String, enum: ['Order', 'ReturnRequest', 'ManualAdjustment', 'Initial', 'Receipt'] },
    referenceId: { type: Schema.Types.ObjectId },
    reason: { type: String },
    actorId: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

InventoryLedgerSchema.index({ businessId: 1, variantId: 1, createdAt: -1 });

export const InventoryLedger = mongoose.model<IInventoryLedger>('InventoryLedger', InventoryLedgerSchema);
