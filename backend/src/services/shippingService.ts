import { Types } from 'mongoose';
import { Shipment, IShipment } from '../models/Shipment';
import { Order } from '../models/Order';
import { OrderService } from './orderService';

export class ShippingService {
  static async createShipment(
    businessId: string,
    orderId: string,
    data: {
      courierName: string;
      trackingNumber: string;
      shippingCostCents?: number;
      expectedDeliveryDate?: Date;
    },
    actorId?: string
  ) {
    const order = await Order.findOne({
      _id: new Types.ObjectId(orderId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!order) throw new Error('Order not found');

    const existingShipment = await Shipment.findOne({
      orderId: order._id,
      trackingNumber: data.trackingNumber.trim(),
    });
    if (existingShipment) {
      throw new Error(`Shipment with tracking number ${data.trackingNumber} already exists for this order`);
    }

    const shipment = await Shipment.create({
      businessId: new Types.ObjectId(businessId),
      orderId: order._id,
      courierName: data.courierName.trim(),
      trackingNumber: data.trackingNumber.trim(),
      shippingCostCents: data.shippingCostCents || 0,
      dispatchDate: new Date(),
      expectedDeliveryDate: data.expectedDeliveryDate,
      status: 'created',
    });

    // Advance order fulfillment status to 'shipped' if currently unfulfilled/packing
    if (order.fulfillmentStatus === 'unfulfilled' || order.fulfillmentStatus === 'packing' || order.fulfillmentStatus === 'ready_to_ship') {
      await OrderService.updateFulfillmentStatus(businessId, orderId, 'shipped', actorId);
    }

    return shipment;
  }

  static async updateShipmentStatus(
    businessId: string,
    shipmentId: string,
    status: 'created' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'rto' | 'failed',
    failureReason?: string,
    actorId?: string
  ) {
    const shipment = await Shipment.findOne({
      _id: new Types.ObjectId(shipmentId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!shipment) throw new Error('Shipment not found');

    shipment.status = status;
    if (status === 'delivered') {
      shipment.deliveredAt = new Date();
      // Also mark order as delivered
      await OrderService.updateFulfillmentStatus(businessId, shipment.orderId.toString(), 'delivered', actorId);
    } else if (status === 'failed' || status === 'rto') {
      shipment.failureReason = failureReason;
    }

    await shipment.save();
    return shipment;
  }

  static async listShipments(
    businessId: string,
    filters: { status?: string; search?: string; page?: number; limit?: number }
  ) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const query: any = { businessId: new Types.ObjectId(businessId) };
    if (filters.status) query.status = filters.status;
    if (filters.search) {
      query.$or = [
        { trackingNumber: { $regex: filters.search, $options: 'i' } },
        { courierName: { $regex: filters.search, $options: 'i' } },
      ];
    }

    const [shipments, total] = await Promise.all([
      Shipment.find(query)
        .populate({
          path: 'orderId',
          select: 'orderNumber customerId shippingAddress totalCents fulfillmentStatus',
          populate: { path: 'customerId', select: 'name phone' },
        })
        .sort({ dispatchDate: -1 })
        .skip(skip)
        .limit(limit),
      Shipment.countDocuments(query),
    ]);

    return {
      shipments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
