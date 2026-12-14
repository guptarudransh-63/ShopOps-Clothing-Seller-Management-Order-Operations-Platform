import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { PaymentService } from '../services/paymentService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class PaymentController {
  static async recordPayment(req: AuthenticatedRequest, res: Response) {
    try {
      const { orderId } = req.params;
      const result = await PaymentService.recordPayment(
        req.business!._id.toString(),
        orderId,
        req.body,
        req.user!._id.toString()
      );
      return sendSuccess(res, result, 'Payment recorded and balance reconciled', 201);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async recordRefund(req: AuthenticatedRequest, res: Response) {
    try {
      const { orderId } = req.params;
      const result = await PaymentService.recordRefund(
        req.business!._id.toString(),
        orderId,
        req.body,
        req.user!._id.toString()
      );
      return sendSuccess(res, result, 'Refund processed and ledger reconciled', 201);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async getOrderPayments(req: AuthenticatedRequest, res: Response) {
    try {
      const { orderId } = req.params;
      const result = await PaymentService.getOrderPayments(req.business!._id.toString(), orderId);
      return sendSuccess(res, result);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async listPayments(req: AuthenticatedRequest, res: Response) {
    try {
      const { method, status, page, limit } = req.query;
      const result = await PaymentService.listPayments(req.business!._id.toString(), {
        method: method as string,
        status: status as string,
        page: page ? parseInt(page as string, 10) : undefined,
        limit: limit ? parseInt(limit as string, 10) : undefined,
      });
      return sendSuccess(res, result);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }
}
