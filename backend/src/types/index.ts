import { Types } from 'mongoose';

export type Role = 'Owner' | 'Manager' | 'Order Staff' | 'Inventory Staff';

export type ProductStatus = 'draft' | 'published' | 'archived';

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

export type InventoryMovementType = 
  | 'initial'
  | 'receipt'
  | 'adjustment'
  | 'order_reservation'
  | 'order_fulfillment'
  | 'reservation_release'
  | 'return_restock'
  | 'damaged';

export type ReturnStatus = 'requested' | 'approved' | 'rejected' | 'received' | 'inspected' | 'resolved';

export type InspectionResult = 'pending' | 'reusable' | 'damaged' | 'scrapped';

export type ReturnResolution = 'refund' | 'exchange' | 'store_credit' | 'rejected';

export interface Address {
  fullName: string;
  phone: string;
  street1: string;
  street2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface AuthUser {
  userId: string;
  email: string;
  name: string;
  businessId: string;
  role: Role;
}
