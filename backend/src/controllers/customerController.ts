import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { CustomerService } from '../services/customerService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class CustomerController {
  static async createCustomer(req: AuthenticatedRequest, res: Response) {
    try {
      const customer = await CustomerService.createCustomer(req.business!._id.toString(), req.body);
      return sendSuccess(res, customer, 'Customer created', 201);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async listCustomers(req: AuthenticatedRequest, res: Response) {
    try {
      const { search, tag, page, limit } = req.query;
      const result = await CustomerService.listCustomers(req.business!._id.toString(), {
        search: search as string,
        tag: tag as string,
        page: page ? parseInt(page as string, 10) : undefined,
        limit: limit ? parseInt(limit as string, 10) : undefined,
      });
      return sendSuccess(res, result);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async getCustomerProfile(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const profile = await CustomerService.getCustomerProfile(req.business!._id.toString(), id);
      return sendSuccess(res, profile);
    } catch (err: any) {
      return sendError(res, err.message, 404);
    }
  }

  static async updateCustomer(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const customer = await CustomerService.updateCustomer(req.business!._id.toString(), id, req.body);
      return sendSuccess(res, customer, 'Customer updated');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }
}
