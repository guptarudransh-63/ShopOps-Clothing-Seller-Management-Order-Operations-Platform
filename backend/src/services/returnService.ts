import { Types } from 'mongoose';
import { ReturnRequest, IReturnRequest } from '../models/ReturnRequest';
import { Order } from '../models/Order';
import { ProductVariant } from '../models/ProductVariant';
import { InventoryService } from './inventoryService';
import { PaymentService } from './paymentService';
import { InspectionResult, ReturnResolution } from '../types';

export class ReturnService {
  /**
   * Create a return request for an order item
   */
  static async createReturnRequest(
    businessId: string,
    data: {
      orderId: string;
      orderItemId: string;
      quantity: number;
      reason: string;
      customerComments?: string;
    }
  ) {
    const order = await Order.findOne({
      _id: new Types.ObjectId(data.orderId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!order) throw new Error('Order not found');

    const item = order.items.find((i: any) => i._id.toString() === data.orderItemId);
    if (!item) throw new Error('Item not found in this order');

    const eligibleQuantity = item.quantity - item.returnedQuantity;
    if (data.quantity <= 0 || data.quantity > eligibleQuantity) {
      throw new Error(
        `Invalid return quantity. Eligible returnable quantity: ${eligibleQuantity}, requested: ${data.quantity}`
      );
    }

    const returnRequest = await ReturnRequest.create({
      businessId: new Types.ObjectId(businessId),
      orderId: order._id,
      orderItemId: item._id,
      variantId: item.variantId,
      quantity: data.quantity,
      reason: data.reason,
      customerComments: data.customerComments,
      status: 'requested',
      inspectionResult: 'pending',
    });

    return returnRequest;
  }

  /**
   * Update return status: approve / reject / receive
   */
  static async updateReturnStatus(
    businessId: string,
    returnId: string,
    status: 'approved' | 'rejected' | 'received'
  ) {
    const returnReq = await ReturnRequest.findOne({
      _id: new Types.ObjectId(returnId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!returnReq) throw new Error('Return request not found');

    returnReq.status = status;
    await returnReq.save();
    return returnReq;
  }

  /**
   * Inspect returned item: reusable vs damaged vs scrapped
   */
  static async inspectReturnedItem(
    businessId: string,
    returnId: string,
    inspectionResult: InspectionResult,
    actorId?: string
  ) {
    const returnReq = await ReturnRequest.findOne({
      _id: new Types.ObjectId(returnId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!returnReq) throw new Error('Return request not found');

    returnReq.status = 'inspected';
    returnReq.inspectionResult = inspectionResult;
    await returnReq.save();

    // If damaged or scrapped, log damage in ledger
    if (inspectionResult === 'damaged' || inspectionResult === 'scrapped') {
      await InventoryService.adjustStock({
        businessId,
        variantId: returnReq.variantId.toString(),
        quantityChange: 0,
        movementType: 'damaged',
        reason: `Returned item marked as ${inspectionResult} during inspection for Return #${returnReq._id}`,
        actorId,
      });
    }

    return returnReq;
  }

  /**
   * Resolve return with Refund
   */
  static async resolveWithRefund(
    businessId: string,
    returnId: string,
    refundAmountCents: number,
    actorId: string
  ) {
    const returnReq = await ReturnRequest.findOne({
      _id: new Types.ObjectId(returnId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!returnReq) throw new Error('Return request not found');

    const order = await Order.findOne({
      _id: returnReq.orderId,
      businessId: new Types.ObjectId(businessId),
    });
    if (!order) throw new Error('Original order not found');

    // If item was inspected as reusable, restock to sellable inventory
    if (returnReq.inspectionResult === 'reusable' && returnReq.restockedQuantity === 0) {
      await InventoryService.adjustStock({
        businessId,
        variantId: returnReq.variantId.toString(),
        quantityChange: returnReq.quantity,
        movementType: 'return_restock',
        reason: `Restocked clean return item for Return #${returnReq._id}`,
        actorId,
      });
      returnReq.restockedQuantity = returnReq.quantity;
    }

    // Process refund in payment ledger
    await PaymentService.recordRefund(
      businessId,
      order._id.toString(),
      {
        amountCents: refundAmountCents,
        reason: `Refund for Return Request #${returnReq._id}: ${returnReq.reason}`,
        returnRequestId: returnReq._id.toString(),
      },
      actorId
    );

    // Update order returnedQuantity on line item
    const item = order.items.find((i: any) => i._id.toString() === returnReq.orderItemId.toString());
    if (item) {
      item.returnedQuantity += returnReq.quantity;
      await order.save();
    }

    returnReq.status = 'resolved';
    returnReq.resolutionType = 'refund';
    returnReq.refundAmountCents = refundAmountCents;
    await returnReq.save();

    return returnReq;
  }

  /**
   * Resolve return with Exchange for a different variant (e.g. size/color exchange)
   */
  static async resolveWithExchange(
    businessId: string,
    returnId: string,
    replacementVariantId: string,
    actorId: string
  ) {
    const returnReq = await ReturnRequest.findOne({
      _id: new Types.ObjectId(returnId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!returnReq) throw new Error('Return request not found');

    const order = await Order.findOne({
      _id: returnReq.orderId,
      businessId: new Types.ObjectId(businessId),
    });
    if (!order) throw new Error('Original order not found');

    const item = order.items.find((i: any) => i._id.toString() === returnReq.orderItemId.toString());
    if (!item) throw new Error('Original order item not found');

    // 1. Check replacement variant availability
    const replacementVariant = await ProductVariant.findOne({
      _id: new Types.ObjectId(replacementVariantId),
      businessId: new Types.ObjectId(businessId),
    }).populate('productId');
    if (!replacementVariant) throw new Error('Replacement variant not found');

    const available = Math.max(0, replacementVariant.onHandStock - replacementVariant.reservedStock);
    if (available < returnReq.quantity) {
      throw new Error(
        `Insufficient stock for replacement variant ${replacementVariant.sku} (${replacementVariant.size}/${replacementVariant.color}). Available: ${available}, needed: ${returnReq.quantity}`
      );
    }

    // 2. If original item inspected as reusable, restock it
    if (returnReq.inspectionResult === 'reusable' && returnReq.restockedQuantity === 0) {
      await InventoryService.adjustStock({
        businessId,
        variantId: returnReq.variantId.toString(),
        quantityChange: returnReq.quantity,
        movementType: 'return_restock',
        reason: `Restocked original variant ${item.sku} from exchange return`,
        actorId,
      });
      returnReq.restockedQuantity = returnReq.quantity;
    }

    // 3. Calculate price difference
    const originalUnitPrice = item.unitPriceCents;
    const replacementUnitPrice =
      replacementVariant.priceOverrideCents ?? (replacementVariant.productId as any).basePriceCents;
    const priceDifferenceCents = (replacementUnitPrice - originalUnitPrice) * returnReq.quantity;

    // 4. Reserve replacement variant for this order
    await InventoryService.reserveStock(
      businessId,
      order._id.toString(),
      replacementVariant._id.toString(),
      returnReq.quantity,
      actorId
    );

    // 5. Update original order item returnedQuantity
    item.returnedQuantity += returnReq.quantity;
    await order.save();

    returnReq.status = 'resolved';
    returnReq.resolutionType = 'exchange';
    returnReq.exchangeVariantId = replacementVariant._id;
    returnReq.exchangePriceDifferenceCents = priceDifferenceCents;
    await returnReq.save();

    return {
      returnRequest: returnReq,
      replacementVariant: {
        id: replacementVariant._id,
        sku: replacementVariant.sku,
        size: replacementVariant.size,
        color: replacementVariant.color,
      },
      priceDifferenceCents,
    };
  }

  static async listReturns(businessId: string, filters: { status?: string; page?: number; limit?: number }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const query: any = { businessId: new Types.ObjectId(businessId) };
    if (filters.status) query.status = filters.status;

    const [returns, total] = await Promise.all([
      ReturnRequest.find(query)
        .populate('orderId', 'orderNumber customerId totalCents orderDate')
        .populate('variantId', 'sku size color')
        .populate('exchangeVariantId', 'sku size color')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      ReturnRequest.countDocuments(query),
    ]);

    return {
      returns,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
