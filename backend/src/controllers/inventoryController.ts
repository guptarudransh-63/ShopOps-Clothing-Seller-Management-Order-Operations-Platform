import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { InventoryService } from '../services/inventoryService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class InventoryController {
  static async adjustStock(req: AuthenticatedRequest, res: Response) {
    try {
      const { variantId, quantityChange, movementType, reason } = req.body;
      const result = await InventoryService.adjustStock({
        businessId: req.business!._id.toString(),
        variantId,
        quantityChange,
        movementType,
        reason,
        actorId: req.user?._id.toString(),
      });
      return sendSuccess(res, result, 'Stock adjusted successfully');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async getLedger(req: AuthenticatedRequest, res: Response) {
    try {
      const { variantId, limit } = req.query;
      const ledger = await InventoryService.getLedger(
        req.business!._id.toString(),
        variantId as string,
        limit ? parseInt(limit as string, 10) : 50
      );
      return sendSuccess(res, ledger);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async getLowStock(req: AuthenticatedRequest, res: Response) {
    try {
      const lowStock = await InventoryService.getLowStockVariants(req.business!._id.toString());
      return sendSuccess(res, lowStock);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }
}
