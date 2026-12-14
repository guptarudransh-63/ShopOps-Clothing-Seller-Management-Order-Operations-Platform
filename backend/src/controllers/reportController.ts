import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { ReportService } from '../services/reportService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class ReportController {
  static async getDashboardMetrics(req: AuthenticatedRequest, res: Response) {
    try {
      const metrics = await ReportService.getDashboardMetrics(req.business!._id.toString());
      return sendSuccess(res, metrics);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async getSalesAnalytics(req: AuthenticatedRequest, res: Response) {
    try {
      const { days } = req.query;
      const analytics = await ReportService.getSalesAnalytics(
        req.business!._id.toString(),
        days ? parseInt(days as string, 10) : 30
      );
      return sendSuccess(res, analytics);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async getInventoryValuation(req: AuthenticatedRequest, res: Response) {
    try {
      const valuation = await ReportService.getInventoryValuation(req.business!._id.toString());
      return sendSuccess(res, valuation);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }
}
