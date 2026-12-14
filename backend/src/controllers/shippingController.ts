import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { ShippingService } from '../services/shippingService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class ShippingController {
  static async createShipment(req: AuthenticatedRequest, res: Response) {
    try {
      const { orderId } = req.params;
      const shipment = await ShippingService.createShipment(
        req.business!._id.toString(),
        orderId,
        req.body,
        req.user?._id.toString()
      );
      return sendSuccess(res, shipment, 'Shipment created and order status updated', 201);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async updateStatus(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const { status, failureReason } = req.body;
      const updated = await ShippingService.updateShipmentStatus(
        req.business!._id.toString(),
        id,
        status,
        failureReason,
        req.user?._id.toString()
      );
      return sendSuccess(res, updated, 'Shipment status updated');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async listShipments(req: AuthenticatedRequest, res: Response) {
    try {
      const { status, search, page, limit } = req.query;
      const result = await ShippingService.listShipments(req.business!._id.toString(), {
        status: status as string,
        search: search as string,
        page: page ? parseInt(page as string, 10) : undefined,
        limit: limit ? parseInt(limit as string, 10) : undefined,
      });
      return sendSuccess(res, result);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }
}
