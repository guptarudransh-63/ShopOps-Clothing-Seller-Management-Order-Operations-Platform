import mongoose, { Document, Schema, Types } from 'mongoose';
import { Address, FulfillmentStatus, OrderChannel, PaymentStatus } from '../types';

export interface IOrderItem {
  _id?: Types.ObjectId;
  productId: Types.ObjectId;
  variantId: Types.ObjectId;
  productName: string;
  sku: string;
  size: string;
  color: string;
  unitPriceCents: number;
  costPriceCents: number;
  quantity: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
  returnedQuantity: number;
}

export interface IOrder extends Document {
  businessId: Types.ObjectId;
  orderNumber: string;
  customerId: Types.ObjectId;
  channel: OrderChannel;
  orderDate: Date;
  fulfillmentStatus: FulfillmentStatus;
  paymentStatus: PaymentStatus;
  items: IOrderItem[];
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  totalPaidCents: number;
  totalRefundedCents: number;
  outstandingBalanceCents: number;
  shippingAddress: Address;
  customerNotes?: string;
  internalNotes?: string;
  assignedStaffId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    variantId: { type: Schema.Types.ObjectId, ref: 'ProductVariant', required: true },
    productName: { type: String, required: true },
    sku: { type: String, required: true },
    size: { type: String, required: true },
    color: { type: String, required: true },
    unitPriceCents: { type: Number, required: true },
    costPriceCents: { type: Number, default: 0 },
    quantity: { type: Number, required: true, min: 1 },
    discountCents: { type: Number, default: 0 },
    taxCents: { type: Number, default: 0 },
    totalCents: { type: Number, required: true },
    returnedQuantity: { type: Number, default: 0 },
  },
  { _id: true }
);

const OrderSchema = new Schema<IOrder>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    orderNumber: { type: String, required: true, trim: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    channel: {
      type: String,
      enum: ['instagram', 'whatsapp', 'website', 'marketplace', 'walk_in', 'phone', 'other'],
      default: 'instagram',
      index: true,
    },
    orderDate: { type: Date, default: Date.now, index: true },
    fulfillmentStatus: {
      type: String,
      enum: ['unfulfilled', 'packing', 'ready_to_ship', 'shipped', 'delivered', 'cancelled', 'returned'],
      default: 'unfulfilled',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'partial', 'paid', 'refunded', 'partially_refunded'],
      default: 'pending',
      index: true,
    },
    items: [OrderItemSchema],
    subtotalCents: { type: Number, required: true },
    discountCents: { type: Number, default: 0 },
    shippingCents: { type: Number, default: 0 },
    taxCents: { type: Number, default: 0 },
    totalCents: { type: Number, required: true },
    totalPaidCents: { type: Number, default: 0 },
    totalRefundedCents: { type: Number, default: 0 },
    outstandingBalanceCents: { type: Number, required: true },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      street1: { type: String, required: true },
      street2: { type: String },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, default: 'India' },
    },
    customerNotes: { type: String },
    internalNotes: { type: String },
    assignedStaffId: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

OrderSchema.index({ businessId: 1, orderNumber: 1 }, { unique: true });
OrderSchema.index({ businessId: 1, fulfillmentStatus: 1 });
OrderSchema.index({ businessId: 1, paymentStatus: 1 });
OrderSchema.index({ businessId: 1, createdAt: -1 });

export const Order = mongoose.model<IOrder>('Order', OrderSchema);
