import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { ReturnService } from '../services/returnService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class ReturnController {
  static async createReturn(req: AuthenticatedRequest, res: Response) {
    try {
      const result = await ReturnService.createReturnRequest(req.business!._id.toString(), req.body);
      return sendSuccess(res, result, 'Return request submitted', 201);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async updateStatus(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const result = await ReturnService.updateReturnStatus(req.business!._id.toString(), id, status);
      return sendSuccess(res, result, 'Return status updated');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async inspectReturn(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const { inspectionResult } = req.body;
      const result = await ReturnService.inspectReturnedItem(
        req.business!._id.toString(),
        id,
        inspectionResult,
        req.user?._id.toString()
      );
      return sendSuccess(res, result, 'Inspection completed');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async resolveRefund(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const { refundAmountCents } = req.body;
      const result = await ReturnService.resolveWithRefund(
        req.business!._id.toString(),
        id,
        refundAmountCents,
        req.user!._id.toString()
      );
      return sendSuccess(res, result, 'Return resolved with refund and stock restored if reusable');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async resolveExchange(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const { replacementVariantId } = req.body;
      const result = await ReturnService.resolveWithExchange(
        req.business!._id.toString(),
        id,
        replacementVariantId,
        req.user!._id.toString()
      );
      return sendSuccess(res, result, 'Exchange processed, stock verified and replacement reserved');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async listReturns(req: AuthenticatedRequest, res: Response) {
    try {
      const { status, page, limit } = req.query;
      const result = await ReturnService.listReturns(req.business!._id.toString(), {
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
