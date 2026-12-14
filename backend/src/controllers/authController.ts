import { Request, Response } from 'express';
import { AuthService } from '../services/authService';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { AuthenticatedRequest } from '../middleware/auth';

export class AuthController {
  static async register(req: Request, res: Response) {
    try {
      const result = await AuthService.register(req.body);
      return sendSuccess(res, result, 'User and business workspace created successfully', 201);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async login(req: Request, res: Response) {
    try {
      const result = await AuthService.login(req.body);
      return sendSuccess(res, result, 'Logged in successfully');
    } catch (err: any) {
      return sendError(res, err.message, 401);
    }
  }

  static async getProfile(req: AuthenticatedRequest, res: Response) {
    try {
      const result = await AuthService.getUserProfile(req.user!._id.toString());
      return sendSuccess(res, result, 'Profile loaded');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }
}
