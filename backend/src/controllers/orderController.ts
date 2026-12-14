import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { OrderService } from '../services/orderService';
import { PdfService } from '../services/pdfService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class OrderController {
  static async createOrder(req: AuthenticatedRequest, res: Response) {
    try {
      const order = await OrderService.createOrder(
        req.business!._id.toString(),
        req.body,
        req.user?._id.toString()
      );
      return sendSuccess(res, order, 'Order created successfully and inventory reserved', 201);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async listOrders(req: AuthenticatedRequest, res: Response) {
    try {
      const { channel, fulfillmentStatus, paymentStatus, search, page, limit } = req.query;
      const result = await OrderService.listOrders(req.business!._id.toString(), {
        channel: channel as string,
        fulfillmentStatus: fulfillmentStatus as string,
        paymentStatus: paymentStatus as string,
        search: search as string,
        page: page ? parseInt(page as string, 10) : undefined,
        limit: limit ? parseInt(limit as string, 10) : undefined,
      });
      return sendSuccess(res, result);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async getOrderById(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const order = await OrderService.getOrderById(req.business!._id.toString(), id);
      return sendSuccess(res, order);
    } catch (err: any) {
      return sendError(res, err.message, 404);
    }
  }

  static async updateFulfillmentStatus(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const updated = await OrderService.updateFulfillmentStatus(
        req.business!._id.toString(),
        id,
        status,
        req.user?._id.toString()
      );
      return sendSuccess(res, updated, 'Order fulfillment status updated');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async getPackingQueue(req: AuthenticatedRequest, res: Response) {
    try {
      const queue = await OrderService.getPackingQueue(req.business!._id.toString());
      return sendSuccess(res, queue);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async getPickingList(req: AuthenticatedRequest, res: Response) {
    try {
      const pickingList = await OrderService.getWarehousePickingList(req.business!._id.toString());
      return sendSuccess(res, pickingList);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async downloadPackingSlip(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const order = await OrderService.getOrderById(req.business!._id.toString(), id);
      const pdfBuffer = await PdfService.generatePackingSlip(order, req.business!);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="packing-slip-${order.orderNumber}.pdf"`);
      return res.send(pdfBuffer);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }
}
