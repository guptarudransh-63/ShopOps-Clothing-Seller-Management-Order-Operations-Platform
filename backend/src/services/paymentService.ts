import { Types } from 'mongoose';
import { Payment, IPayment } from '../models/Payment';
import { Refund } from '../models/Refund';
import { Order } from '../models/Order';
import { Customer } from '../models/Customer';
import { PaymentMethod } from '../types';

export class PaymentService {
  /**
   * Record payment for an order
   */
  static async recordPayment(
    businessId: string,
    orderId: string,
    data: {
      amountCents: number;
      paymentMethod: PaymentMethod;
      referenceNumber?: string;
      notes?: string;
      paymentDate?: Date;
    },
    recordedByUserId: string
  ) {
    if (data.amountCents <= 0) {
      throw new Error('Payment amount must be greater than zero');
    }

    const order = await Order.findOne({
      _id: new Types.ObjectId(orderId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!order) throw new Error('Order not found');

    const payment = await Payment.create({
      businessId: new Types.ObjectId(businessId),
      orderId: order._id,
      amountCents: data.amountCents,
      paymentMethod: data.paymentMethod,
      status: 'successful',
      referenceNumber: data.referenceNumber,
      notes: data.notes,
      paymentDate: data.paymentDate || new Date(),
      recordedBy: new Types.ObjectId(recordedByUserId),
    });

    // Reconcile Order financials
    const allSuccessfulPayments = await Payment.find({
      orderId: order._id,
      status: 'successful',
    });
    const totalPaid = allSuccessfulPayments.reduce((sum, p) => sum + p.amountCents, 0);

    const allRefunds = await Refund.find({ orderId: order._id });
    const totalRefunded = allRefunds.reduce((sum, r) => sum + r.amountCents, 0);

    order.totalPaidCents = totalPaid;
    order.totalRefundedCents = totalRefunded;
    order.outstandingBalanceCents = Math.max(0, order.totalCents - totalPaid + totalRefunded);

    if (order.outstandingBalanceCents === 0 && order.totalPaidCents >= order.totalCents) {
      order.paymentStatus = 'paid';
    } else if (order.totalPaidCents > 0) {
      order.paymentStatus = 'partial';
    } else {
      order.paymentStatus = 'pending';
    }

    await order.save();

    // Update customer totalSpentCents
    await Customer.findByIdAndUpdate(order.customerId, {
      $inc: { totalSpentCents: data.amountCents },
    });

    return { payment, order };
  }

  /**
   * Issue refund for an order
   */
  static async recordRefund(
    businessId: string,
    orderId: string,
    data: {
      amountCents: number;
      reason: string;
      returnRequestId?: string;
      transactionRef?: string;
    },
    approvedByUserId: string
  ) {
    const order = await Order.findOne({
      _id: new Types.ObjectId(orderId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!order) throw new Error('Order not found');

    const maxRefundable = order.totalPaidCents - order.totalRefundedCents;
    if (data.amountCents > maxRefundable) {
      throw new Error(
        `Refund amount exceeds refundable balance. Max refundable: ${(maxRefundable / 100).toFixed(2)}, requested: ${(data.amountCents / 100).toFixed(2)}`
      );
    }

    const refund = await Refund.create({
      businessId: new Types.ObjectId(businessId),
      orderId: order._id,
      returnRequestId: data.returnRequestId ? new Types.ObjectId(data.returnRequestId) : undefined,
      amountCents: data.amountCents,
      reason: data.reason,
      transactionRef: data.transactionRef,
      approvedBy: new Types.ObjectId(approvedByUserId),
      processedAt: new Date(),
    });

    order.totalRefundedCents += data.amountCents;
    order.outstandingBalanceCents = Math.max(0, order.totalCents - order.totalPaidCents + order.totalRefundedCents);

    if (order.totalRefundedCents >= order.totalPaidCents && order.totalPaidCents > 0) {
      order.paymentStatus = 'refunded';
    } else if (order.totalRefundedCents > 0) {
      order.paymentStatus = 'partially_refunded';
    }

    await order.save();

    // Update customer totalRefundsCents
    await Customer.findByIdAndUpdate(order.customerId, {
      $inc: { totalRefundsCents: data.amountCents },
    });

    return { refund, order };
  }

  static async getOrderPayments(businessId: string, orderId: string) {
    const [payments, refunds] = await Promise.all([
      Payment.find({
        orderId: new Types.ObjectId(orderId),
        businessId: new Types.ObjectId(businessId),
      })
        .populate('recordedBy', 'name email')
        .sort({ paymentDate: -1 }),
      Refund.find({
        orderId: new Types.ObjectId(orderId),
        businessId: new Types.ObjectId(businessId),
      })
        .populate('approvedBy', 'name email')
        .sort({ processedAt: -1 }),
    ]);

    return { payments, refunds };
  }

  static async listPayments(
    businessId: string,
    filters: { method?: string; status?: string; page?: number; limit?: number }
  ) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const query: any = { businessId: new Types.ObjectId(businessId) };
    if (filters.method) query.paymentMethod = filters.method;
    if (filters.status) query.status = filters.status;

    const [payments, total] = await Promise.all([
      Payment.find(query)
        .populate('orderId', 'orderNumber customerId channel totalCents')
        .populate('recordedBy', 'name')
        .sort({ paymentDate: -1 })
        .skip(skip)
        .limit(limit),
      Payment.countDocuments(query),
    ]);

    return {
      payments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
