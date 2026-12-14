import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { BusinessService } from '../services/businessService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class BusinessController {
  static async createWorkspace(req: AuthenticatedRequest, res: Response) {
    try {
      const result = await BusinessService.createWorkspace(req.user!._id.toString(), req.body);
      return sendSuccess(res, result, 'Workspace created', 201);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async listUserWorkspaces(req: AuthenticatedRequest, res: Response) {
    try {
      const workspaces = await BusinessService.listUserWorkspaces(req.user!._id.toString());
      return sendSuccess(res, workspaces, 'Workspaces retrieved');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async getWorkspaceDetails(req: AuthenticatedRequest, res: Response) {
    try {
      const details = await BusinessService.getWorkspaceDetails(req.business!._id.toString());
      return sendSuccess(res, details, 'Workspace details');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async updateSettings(req: AuthenticatedRequest, res: Response) {
    try {
      const updated = await BusinessService.updateSettings(req.business!._id.toString(), req.body);
      return sendSuccess(res, updated, 'Settings updated');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async inviteMember(req: AuthenticatedRequest, res: Response) {
    try {
      const { email, role } = req.body;
      const membership = await BusinessService.inviteMember(req.business!._id.toString(), email, role);
      return sendSuccess(res, membership, 'Member invited', 201);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async updateMemberRole(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId } = req.params;
      const { role } = req.body;
      const membership = await BusinessService.updateMemberRole(req.business!._id.toString(), userId, role);
      return sendSuccess(res, membership, 'Role updated');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async removeMember(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId } = req.params;
      const result = await BusinessService.removeMember(req.business!._id.toString(), userId);
      return sendSuccess(res, result, 'Member removed');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }
}
