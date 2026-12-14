import { Types } from 'mongoose';
import { ProductVariant, IProductVariant } from '../models/ProductVariant';
import { InventoryLedger } from '../models/InventoryLedger';
import { StockReservation } from '../models/StockReservation';
import { InventoryMovementType } from '../types';

export class InventoryService {
  /**
   * Atomically reserve stock for an order item variant to prevent overselling.
   */
  static async reserveStock(
    businessId: string,
    orderId: string,
    variantId: string,
    quantity: number,
    actorId?: string
  ) {
    if (quantity <= 0) throw new Error('Quantity must be greater than zero');

    // Atomic update: ensure availableStock (onHandStock - reservedStock) >= quantity
    const updatedVariant = await ProductVariant.findOneAndUpdate(
      {
        _id: new Types.ObjectId(variantId),
        businessId: new Types.ObjectId(businessId),
        $expr: {
          $gte: [{ $subtract: ['$onHandStock', '$reservedStock'] }, quantity],
        },
      },
      {
        $inc: { reservedStock: quantity },
      },
      { new: true }
    );

    if (!updatedVariant) {
      const v = await ProductVariant.findOne({ _id: variantId, businessId });
      const available = v ? Math.max(0, v.onHandStock - v.reservedStock) : 0;
      throw new Error(
        `Insufficient available stock for SKU ${v?.sku || variantId}. Requested: ${quantity}, Available: ${available}`
      );
    }

    // Record reservation record
    const reservation = await StockReservation.create({
      businessId: new Types.ObjectId(businessId),
      orderId: new Types.ObjectId(orderId),
      variantId: new Types.ObjectId(variantId),
      quantity,
      status: 'reserved',
    });

    // Record in ledger
    await InventoryLedger.create({
      businessId: new Types.ObjectId(businessId),
      variantId: new Types.ObjectId(variantId),
      quantityChange: 0, // onHand didn't change, reservation increased
      previousOnHand: updatedVariant.onHandStock,
      newOnHand: updatedVariant.onHandStock,
      previousReserved: updatedVariant.reservedStock - quantity,
      newReserved: updatedVariant.reservedStock,
      movementType: 'order_reservation',
      referenceType: 'Order',
      referenceId: new Types.ObjectId(orderId),
      reason: `Reserved ${quantity} units for Order #${orderId}`,
      actorId: actorId ? new Types.ObjectId(actorId) : undefined,
    });

    return reservation;
  }

  /**
   * Release reserved stock back to available pool (e.g. order cancelled or item removed)
   */
  static async releaseReservation(
    businessId: string,
    orderId: string,
    variantId: string,
    actorId?: string
  ) {
    const reservation = await StockReservation.findOne({
      businessId: new Types.ObjectId(businessId),
      orderId: new Types.ObjectId(orderId),
      variantId: new Types.ObjectId(variantId),
      status: 'reserved',
    });

    if (!reservation) return null;

    const updatedVariant = await ProductVariant.findOneAndUpdate(
      {
        _id: new Types.ObjectId(variantId),
        businessId: new Types.ObjectId(businessId),
      },
      {
        $inc: { reservedStock: -reservation.quantity },
      },
      { new: true }
    );

    reservation.status = 'released';
    await reservation.save();

    if (updatedVariant) {
      await InventoryLedger.create({
        businessId: new Types.ObjectId(businessId),
        variantId: new Types.ObjectId(variantId),
        quantityChange: 0,
        previousOnHand: updatedVariant.onHandStock,
        newOnHand: updatedVariant.onHandStock,
        previousReserved: updatedVariant.reservedStock + reservation.quantity,
        newReserved: updatedVariant.reservedStock,
        movementType: 'reservation_release',
        referenceType: 'Order',
        referenceId: new Types.ObjectId(orderId),
        reason: `Released reservation of ${reservation.quantity} units for Order #${orderId}`,
        actorId: actorId ? new Types.ObjectId(actorId) : undefined,
      });
    }

    return reservation;
  }

  /**
   * Commit reservation upon shipment/dispatch: decrements on-hand and reserved stock
   */
  static async commitReservationOnDispatch(
    businessId: string,
    orderId: string,
    variantId: string,
    quantity: number,
    actorId?: string
  ) {
    const variant = await ProductVariant.findOne({
      _id: new Types.ObjectId(variantId),
      businessId: new Types.ObjectId(businessId),
    });

    if (!variant) throw new Error('Variant not found');

    const prevOnHand = variant.onHandStock;
    const prevReserved = variant.reservedStock;

    // Decrement both onHand and reserved atomically
    const updated = await ProductVariant.findOneAndUpdate(
      {
        _id: variant._id,
        businessId: new Types.ObjectId(businessId),
      },
      {
        $inc: {
          onHandStock: -quantity,
          reservedStock: -quantity,
        },
      },
      { new: true }
    );

    await StockReservation.findOneAndUpdate(
      {
        businessId: new Types.ObjectId(businessId),
        orderId: new Types.ObjectId(orderId),
        variantId: new Types.ObjectId(variantId),
        status: 'reserved',
      },
      { status: 'committed' }
    );

    if (updated) {
      await InventoryLedger.create({
        businessId: new Types.ObjectId(businessId),
        variantId: new Types.ObjectId(variantId),
        quantityChange: -quantity,
        previousOnHand: prevOnHand,
        newOnHand: updated.onHandStock,
        previousReserved: prevReserved,
        newReserved: updated.reservedStock,
        movementType: 'order_fulfillment',
        referenceType: 'Order',
        referenceId: new Types.ObjectId(orderId),
        reason: `Dispatched ${quantity} units for Order #${orderId}`,
        actorId: actorId ? new Types.ObjectId(actorId) : undefined,
      });
    }

    return updated;
  }

  /**
   * Adjust stock manually: receipts, damages, stock-counts, initial entry
   */
  static async adjustStock(data: {
    businessId: string;
    variantId: string;
    quantityChange: number;
    movementType: InventoryMovementType;
    reason: string;
    actorId?: string;
  }) {
    const { businessId, variantId, quantityChange, movementType, reason, actorId } = data;

    const variant = await ProductVariant.findOne({
      _id: new Types.ObjectId(variantId),
      businessId: new Types.ObjectId(businessId),
    });

    if (!variant) throw new Error('Variant not found');

    const prevOnHand = variant.onHandStock;
    const newOnHand = prevOnHand + quantityChange;

    if (newOnHand < 0) {
      throw new Error(`Cannot adjust stock below 0. Current on-hand: ${prevOnHand}, adjustment: ${quantityChange}`);
    }

    variant.onHandStock = newOnHand;
    await variant.save();

    const ledger = await InventoryLedger.create({
      businessId: new Types.ObjectId(businessId),
      variantId: variant._id,
      quantityChange,
      previousOnHand: prevOnHand,
      newOnHand,
      previousReserved: variant.reservedStock,
      newReserved: variant.reservedStock,
      movementType,
      referenceType: 'ManualAdjustment',
      reason,
      actorId: actorId ? new Types.ObjectId(actorId) : undefined,
    });

    return { variant, ledger };
  }

  /**
   * Get variant stock movement ledger
   */
  static async getLedger(businessId: string, variantId?: string, limit: number = 50) {
    const query: any = { businessId: new Types.ObjectId(businessId) };
    if (variantId) {
      query.variantId = new Types.ObjectId(variantId);
    }

    return InventoryLedger.find(query)
      .populate('variantId', 'sku size color')
      .populate('actorId', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit);
  }

  /**
   * Get low stock variants across the business
   */
  static async getLowStockVariants(businessId: string) {
    return ProductVariant.find({
      businessId: new Types.ObjectId(businessId),
      status: 'active',
      $expr: {
        $lte: [{ $subtract: ['$onHandStock', '$reservedStock'] }, '$lowStockThreshold'],
      },
    })
      .populate('productId', 'name category images')
      .sort({ onHandStock: 1 });
  }
}
