import { Types } from 'mongoose';
import { Order } from '../models/Order';
import { Payment } from '../models/Payment';
import { Refund } from '../models/Refund';
import { ProductVariant } from '../models/ProductVariant';
import { ReturnRequest } from '../models/ReturnRequest';
import { Customer } from '../models/Customer';

export class ReportService {
  /**
   * Main operations dashboard metrics calculated directly from persisted records
   */
  static async getDashboardMetrics(businessId: string) {
    const bId = new Types.ObjectId(businessId);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      ordersTodayCount,
      unfulfilledCount,
      packingCount,
      readyToShipCount,
      shippedCount,
      deliveredCount,
      pendingPaymentCount,
      lowStockVariants,
      pendingReturnsCount,
      financialAggregates,
      bestSellersAggregates,
      channelBreakdown,
      recentOrders,
      customerCount,
      repeatCustomerCount,
    ] = await Promise.all([
      // Orders received today
      Order.countDocuments({ businessId: bId, createdAt: { $gte: startOfToday } }),

      // Orders by fulfillment status
      Order.countDocuments({ businessId: bId, fulfillmentStatus: 'unfulfilled' }),
      Order.countDocuments({ businessId: bId, fulfillmentStatus: 'packing' }),
      Order.countDocuments({ businessId: bId, fulfillmentStatus: 'ready_to_ship' }),
      Order.countDocuments({ businessId: bId, fulfillmentStatus: 'shipped' }),
      Order.countDocuments({ businessId: bId, fulfillmentStatus: 'delivered' }),

      // Orders with pending payment
      Order.countDocuments({ businessId: bId, paymentStatus: { $in: ['pending', 'partial'] } }),

      // Low stock variants count
      ProductVariant.countDocuments({
        businessId: bId,
        status: 'active',
        $expr: {
          $lte: [{ $subtract: ['$onHandStock', '$reservedStock'] }, '$lowStockThreshold'],
        },
      }),

      // Pending return requests
      ReturnRequest.countDocuments({
        businessId: bId,
        status: { $in: ['requested', 'approved', 'received'] },
      }),

      // Financial totals
      Order.aggregate([
        { $match: { businessId: bId, fulfillmentStatus: { $ne: 'cancelled' } } },
        {
          $group: {
            _id: null,
            totalOrderValueCents: { $sum: '$totalCents' },
            totalPaidCents: { $sum: '$totalPaidCents' },
            totalRefundedCents: { $sum: '$totalRefundedCents' },
            totalOutstandingCents: { $sum: '$outstandingBalanceCents' },
            confirmedSalesCount: { $sum: 1 },
          },
        },
      ]),

      // Best selling products/variants
      Order.aggregate([
        { $match: { businessId: bId, fulfillmentStatus: { $ne: 'cancelled' } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.sku',
            productName: { $first: '$items.productName' },
            size: { $first: '$items.size' },
            color: { $first: '$items.color' },
            unitsSold: { $sum: '$items.quantity' },
            revenueCents: { $sum: '$items.totalCents' },
          },
        },
        { $sort: { unitsSold: -1 } },
        { $limit: 5 },
      ]),

      // Sales by Channel
      Order.aggregate([
        { $match: { businessId: bId, fulfillmentStatus: { $ne: 'cancelled' } } },
        {
          $group: {
            _id: '$channel',
            orderCount: { $sum: 1 },
            revenueCents: { $sum: '$totalCents' },
          },
        },
      ]),

      // Recent 5 orders
      Order.find({ businessId: bId })
        .populate('customerId', 'name phone')
        .sort({ createdAt: -1 })
        .limit(5),

      // Total customers & repeats
      Customer.countDocuments({ businessId: bId }),
      Customer.countDocuments({ businessId: bId, totalOrders: { $gt: 1 } }),
    ]);

    const financials = financialAggregates[0] || {
      totalOrderValueCents: 0,
      totalPaidCents: 0,
      totalRefundedCents: 0,
      totalOutstandingCents: 0,
      confirmedSalesCount: 0,
    };

    const netSalesCents = Math.max(0, financials.totalOrderValueCents - financials.totalRefundedCents);
    const repeatCustomerRate = customerCount > 0 ? Math.round((repeatCustomerCount / customerCount) * 100) : 0;

    return {
      overview: {
        ordersTodayCount,
        ordersAwaitingConfirmation: unfulfilledCount,
        ordersToPack: packingCount,
        ordersReadyToShip: readyToShipCount,
        ordersInTransit: shippedCount,
        ordersDelivered: deliveredCount,
        pendingPaymentCount,
        lowStockVariantsCount: lowStockVariants,
        pendingReturnsCount,
      },
      financials: {
        totalOrderValueCents: financials.totalOrderValueCents,
        collectedPaymentsCents: financials.totalPaidCents,
        totalRefundsCents: financials.totalRefundedCents,
        outstandingBalanceCents: financials.totalOutstandingCents,
        netSalesCents,
        confirmedSalesCount: financials.confirmedSalesCount,
      },
      repeatCustomerRate,
      customerCount,
      repeatCustomerCount,
      bestSellers: bestSellersAggregates,
      channelBreakdown,
      recentOrders,
    };
  }

  /**
   * Detailed Sales & Variant Analytics
   */
  static async getSalesAnalytics(businessId: string, days: number = 30) {
    const bId = new Types.ObjectId(businessId);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Daily Sales Timeline
    const daily = await Order.aggregate([
      {
        $match: {
          businessId: bId,
          fulfillmentStatus: { $ne: 'cancelled' },
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          orders: { $sum: 1 },
          revenueCents: { $sum: '$totalCents' },
          collectedCents: { $sum: '$totalPaidCents' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Breakdown by Size & Color
    const sizeColorBreakdown = await Order.aggregate([
      {
        $match: {
          businessId: bId,
          fulfillmentStatus: { $ne: 'cancelled' },
          createdAt: { $gte: startDate },
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: { size: '$items.size', color: '$items.color' },
          units: { $sum: '$items.quantity' },
          revenueCents: { $sum: '$items.totalCents' },
        },
      },
      { $sort: { units: -1 } },
      { $limit: 10 },
    ]);

    return {
      dailyTimeline: daily,
      sizeColorBreakdown,
    };
  }

  /**
   * Inventory Valuation
   */
  static async getInventoryValuation(businessId: string) {
    const bId = new Types.ObjectId(businessId);

    const aggregates = await ProductVariant.aggregate([
      { $match: { businessId: bId, status: 'active' } },
      {
        $lookup: {
          from: 'products',
          localField: 'productId',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: '$product' },
      {
        $project: {
          sku: 1,
          size: 1,
          color: 1,
          onHandStock: 1,
          reservedStock: 1,
          costPriceCents: { $ifNull: ['$costPriceCents', '$product.costPriceCents', 0] },
          sellingPriceCents: { $ifNull: ['$priceOverrideCents', '$product.basePriceCents', 0] },
        },
      },
      {
        $group: {
          _id: null,
          totalVariants: { $sum: 1 },
          totalUnitsOnHand: { $sum: '$onHandStock' },
          totalUnitsReserved: { $sum: '$reservedStock' },
          totalCostValuationCents: { $sum: { $multiply: ['$onHandStock', '$costPriceCents'] } },
          totalRetailValuationCents: { $sum: { $multiply: ['$onHandStock', '$sellingPriceCents'] } },
        },
      },
    ]);

    return (
      aggregates[0] || {
        totalVariants: 0,
        totalUnitsOnHand: 0,
        totalUnitsReserved: 0,
        totalCostValuationCents: 0,
        totalRetailValuationCents: 0,
      }
    );
  }
}
