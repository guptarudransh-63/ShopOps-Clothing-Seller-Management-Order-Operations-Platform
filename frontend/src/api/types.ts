export type Role = 'Owner' | 'Manager' | 'Order Staff' | 'Inventory Staff';

export type OrderChannel = 'instagram' | 'whatsapp' | 'website' | 'marketplace' | 'walk_in' | 'phone' | 'other';

export type FulfillmentStatus = 
  | 'unfulfilled'
  | 'packing'
  | 'ready_to_ship'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type PaymentStatus = 
  | 'pending'
  | 'partial'
  | 'paid'
  | 'refunded'
  | 'partially_refunded';

export type PaymentMethod = 'upi' | 'cash' | 'bank_transfer' | 'card' | 'cod' | 'other';

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
}

export interface Business {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  currency: string;
  role: Role;
  settings?: {
    defaultTaxRatePercent: number;
    lowStockThresholdDefault: number;
    backordersEnabled: boolean;
  };
  address?: {
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
}

export interface ProductVariant {
  _id: string;
  productId: string;
  sku: string;
  barcode?: string;
  size: string;
  color: string;
  priceOverrideCents?: number;
  costPriceCents?: number;
  onHandStock: number;
  reservedStock: number;
  availableStock: number;
  lowStockThreshold: number;
  status: 'active' | 'archived';
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  category: string;
  brand?: string;
  season?: string;
  tags: string[];
  images: string[];
  basePriceCents: number;
  costPriceCents: number;
  status: 'draft' | 'published' | 'archived';
  variants?: ProductVariant[];
  totalOnHand?: number;
  totalReserved?: number;
  totalAvailable?: number;
  variantCount?: number;
  createdAt: string;
}

export interface Customer {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  preferredChannel: OrderChannel;
  tags: string[];
  notes?: string;
  totalOrders: number;
  totalSpentCents: number;
  totalRefundsCents: number;
  lastOrderDate?: string;
  defaultAddress?: {
    fullName: string;
    phone: string;
    street1: string;
    street2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
}

export interface OrderItem {
  _id: string;
  productId: string;
  variantId: string;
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

export interface Order {
  _id: string;
  orderNumber: string;
  customerId: Customer | string;
  channel: OrderChannel;
  orderDate: string;
  fulfillmentStatus: FulfillmentStatus;
  paymentStatus: PaymentStatus;
  items: OrderItem[];
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  totalPaidCents: number;
  totalRefundedCents: number;
  outstandingBalanceCents: number;
  shippingAddress: {
    fullName: string;
    phone: string;
    street1: string;
    street2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  customerNotes?: string;
  internalNotes?: string;
  createdAt: string;
}

export interface PaymentRecord {
  _id: string;
  orderId: any;
  amountCents: number;
  paymentMethod: PaymentMethod;
  status: 'pending' | 'successful' | 'failed' | 'reversed';
  referenceNumber?: string;
  paymentDate: string;
  recordedBy?: { name: string; email: string };
  notes?: string;
}

export interface RefundRecord {
  _id: string;
  orderId: any;
  amountCents: number;
  reason: string;
  transactionRef?: string;
  approvedBy?: { name: string; email: string };
  processedAt: string;
}

export interface ShipmentRecord {
  _id: string;
  orderId: any;
  courierName: string;
  trackingNumber: string;
  shippingCostCents: number;
  dispatchDate: string;
  expectedDeliveryDate?: string;
  status: 'created' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'rto' | 'failed';
  failureReason?: string;
}

export interface ReturnRequestRecord {
  _id: string;
  orderId: any;
  orderItemId: string;
  variantId: any;
  quantity: number;
  reason: string;
  customerComments?: string;
  status: 'requested' | 'approved' | 'rejected' | 'received' | 'inspected' | 'resolved';
  inspectionResult: 'pending' | 'reusable' | 'damaged' | 'scrapped';
  resolutionType?: 'refund' | 'exchange' | 'store_credit';
  restockedQuantity: number;
  refundAmountCents?: number;
  exchangeVariantId?: any;
  exchangePriceDifferenceCents?: number;
  createdAt: string;
}

export interface InventoryLedgerRecord {
  _id: string;
  variantId: any;
  quantityChange: number;
  previousOnHand: number;
  newOnHand: number;
  previousReserved?: number;
  newReserved?: number;
  movementType: string;
  referenceType?: string;
  reason?: string;
  actorId?: { name: string; email: string };
  createdAt: string;
}
