import { Types } from 'mongoose';
import { Order, IOrder, IOrderItem } from '../models/Order';
import { ProductVariant } from '../models/ProductVariant';
import { Product } from '../models/Product';
import { Customer } from '../models/Customer';
import { InventoryService } from './inventoryService';
import { Address, FulfillmentStatus, OrderChannel, PaymentStatus } from '../types';

export interface CreateOrderItemInput {
  variantId: string;
  quantity: number;
  discountCents?: number;
}

export interface CreateOrderInput {
  customerId: string;
  channel: OrderChannel;
  items: CreateOrderItemInput[];
  shippingAddress: Address;
  shippingCents?: number;
  orderDiscountCents?: number;
  customerNotes?: string;
  internalNotes?: string;
  assignedStaffId?: string;
}

export class OrderService {
  static async createOrder(businessId: string, input: CreateOrderInput, actorId?: string) {
    if (!input.items || input.items.length === 0) {
      throw new Error('Order must contain at least one item');
    }

    const customer = await Customer.findOne({
      _id: new Types.ObjectId(input.customerId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!customer) throw new Error('Customer not found');

    // Generate unique order number (e.g. ORD-1001)
    const count = await Order.countDocuments({ businessId: new Types.ObjectId(businessId) });
    const orderNumber = `ORD-${String(count + 1).padStart(4, '0')}`;

    // Verify variants, snapshot line items, calculate totals
    const snapshottedItems: IOrderItem[] = [];
    let subtotalCents = 0;
    let totalTaxCents = 0;
    let totalItemDiscountCents = 0;

    for (const itemInput of input.items) {
      const variant = await ProductVariant.findOne({
        _id: new Types.ObjectId(itemInput.variantId),
        businessId: new Types.ObjectId(businessId),
      }).populate('productId');

      if (!variant) {
        throw new Error(`Variant ${itemInput.variantId} not found`);
      }

      const product = variant.productId as any;
      const unitPriceCents = variant.priceOverrideCents ?? product.basePriceCents;
      const costPriceCents = variant.costPriceCents ?? product.costPriceCents ?? 0;
      const quantity = itemInput.quantity;

      if (quantity <= 0) {
        throw new Error(`Invalid quantity for variant ${variant.sku}`);
      }

      // Check available stock
      const available = Math.max(0, variant.onHandStock - variant.reservedStock);
      if (available < quantity) {
        throw new Error(
          `Cannot create order: insufficient stock for ${variant.sku} (${variant.size}/${variant.color}). Available: ${available}, requested: ${quantity}`
        );
      }

      const itemSubtotal = unitPriceCents * quantity;
      const itemDiscount = Math.min(itemInput.discountCents || 0, itemSubtotal);
      const taxable = itemSubtotal - itemDiscount;
      // 5% standard apparel GST
      const taxCents = Math.round(taxable * 0.05);
      const itemTotal = taxable + taxCents;

      subtotalCents += itemSubtotal;
      totalItemDiscountCents += itemDiscount;
      totalTaxCents += taxCents;

      snapshottedItems.push({
        productId: product._id,
        variantId: variant._id,
        productName: product.name,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        unitPriceCents,
        costPriceCents,
        quantity,
        discountCents: itemDiscount,
        taxCents,
        totalCents: itemTotal,
        returnedQuantity: 0,
      });
    }

    const orderDiscountCents = Math.min(input.orderDiscountCents || 0, subtotalCents);
    const shippingCents = input.shippingCents || 0;
    const finalTotalCents = subtotalCents - totalItemDiscountCents - orderDiscountCents + totalTaxCents + shippingCents;

    const order = await Order.create({
      businessId: new Types.ObjectId(businessId),
      orderNumber,
      customerId: customer._id,
      channel: input.channel || 'instagram',
      orderDate: new Date(),
      fulfillmentStatus: 'unfulfilled',
      paymentStatus: 'pending',
      items: snapshottedItems,
      subtotalCents,
      discountCents: totalItemDiscountCents + orderDiscountCents,
      shippingCents,
      taxCents: totalTaxCents,
      totalCents: finalTotalCents,
      totalPaidCents: 0,
      totalRefundedCents: 0,
      outstandingBalanceCents: finalTotalCents,
      shippingAddress: input.shippingAddress,
      customerNotes: input.customerNotes,
      internalNotes: input.internalNotes,
      assignedStaffId: input.assignedStaffId ? new Types.ObjectId(input.assignedStaffId) : undefined,
    });

    // Atomically reserve stock for each variant upon order placement
    for (const item of snapshottedItems) {
      await InventoryService.reserveStock(
        businessId,
        order._id.toString(),
        item.variantId.toString(),
        item.quantity,
        actorId
      );
    }

    // Update customer stats
    customer.totalOrders += 1;
    customer.lastOrderDate = new Date();
    if (customer.totalOrders > 1 && !customer.tags.includes('repeat')) {
      customer.tags.push('repeat');
    }
    await customer.save();

    return order;
  }

  static async listOrders(
    businessId: string,
    filters: {
      channel?: string;
      fulfillmentStatus?: string;
      paymentStatus?: string;
      search?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const query: any = { businessId: new Types.ObjectId(businessId) };

    if (filters.channel) query.channel = filters.channel;
    if (filters.fulfillmentStatus) query.fulfillmentStatus = filters.fulfillmentStatus;
    if (filters.paymentStatus) query.paymentStatus = filters.paymentStatus;
    if (filters.search) {
      query.$or = [
        { orderNumber: { $regex: filters.search, $options: 'i' } },
        { 'shippingAddress.fullName': { $regex: filters.search, $options: 'i' } },
        { 'shippingAddress.phone': { $regex: filters.search, $options: 'i' } },
      ];
    }

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('customerId', 'name phone email tags')
        .populate('assignedStaffId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(query),
    ]);

    return {
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getOrderById(businessId: string, orderId: string) {
    const order = await Order.findOne({
      _id: new Types.ObjectId(orderId),
      businessId: new Types.ObjectId(businessId),
    })
      .populate('customerId')
      .populate('assignedStaffId', 'name email');

    if (!order) throw new Error('Order not found');
    return order;
  }

  static async updateFulfillmentStatus(
    businessId: string,
    orderId: string,
    newStatus: FulfillmentStatus,
    actorId?: string
  ) {
    const order = await Order.findOne({
      _id: new Types.ObjectId(orderId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!order) throw new Error('Order not found');

    const prevStatus = order.fulfillmentStatus;
    if (prevStatus === newStatus) return order;

    // Validate transition
    if (prevStatus === 'delivered' && newStatus !== 'returned') {
      throw new Error('Delivered orders can only transition to returned status via return requests');
    }
    if (prevStatus === 'cancelled') {
      throw new Error('Cancelled orders cannot be reopened');
    }

    // Cancellation: release reserved stock
    if (newStatus === 'cancelled') {
      for (const item of order.items) {
        await InventoryService.releaseReservation(
          businessId,
          order._id.toString(),
          item.variantId.toString(),
          actorId
        );
      }
    }

    // Shipped: decrement on-hand and reserved stock
    if (newStatus === 'shipped' && prevStatus !== 'shipped' && prevStatus !== 'delivered') {
      for (const item of order.items) {
        await InventoryService.commitReservationOnDispatch(
          businessId,
          order._id.toString(),
          item.variantId.toString(),
          item.quantity,
          actorId
        );
      }
    }

    order.fulfillmentStatus = newStatus;
    await order.save();
    return order;
  }

  /**
   * Packing queue: orders that are unfulfilled or packing
   */
  static async getPackingQueue(businessId: string) {
    return Order.find({
      businessId: new Types.ObjectId(businessId),
      fulfillmentStatus: { $in: ['unfulfilled', 'packing'] },
    })
      .populate('customerId', 'name phone')
      .sort({ createdAt: 1 });
  }

  /**
   * Compact warehouse picking list: groups required units by variant / SKU
   */
  static async getWarehousePickingList(businessId: string) {
    const orders = await Order.find({
      businessId: new Types.ObjectId(businessId),
      fulfillmentStatus: { $in: ['unfulfilled', 'packing'] },
    });

    const pickingMap: Record<
      string,
      {
        variantId: string;
        sku: string;
        productName: string;
        size: string;
        color: string;
        quantityNeeded: number;
        orderNumbers: string[];
      }
    > = {};

    for (const order of orders) {
      for (const item of order.items) {
        const key = item.sku;
        if (!pickingMap[key]) {
          pickingMap[key] = {
            variantId: item.variantId.toString(),
            sku: item.sku,
            productName: item.productName,
            size: item.size,
            color: item.color,
            quantityNeeded: 0,
            orderNumbers: [],
          };
        }
        pickingMap[key].quantityNeeded += item.quantity;
        if (!pickingMap[key].orderNumbers.includes(order.orderNumber)) {
          pickingMap[key].orderNumbers.push(order.orderNumber);
        }
      }
    }

    return Object.values(pickingMap).sort((a, b) => b.quantityNeeded - a.quantityNeeded);
  }
}
