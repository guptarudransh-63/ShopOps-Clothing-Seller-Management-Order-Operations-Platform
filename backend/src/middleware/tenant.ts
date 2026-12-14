import { Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { AuthenticatedRequest } from './auth';
import { Business } from '../models/Business';
import { BusinessMembership } from '../models/BusinessMembership';
import { sendError } from '../utils/apiResponse';

export async function requireTenant(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return sendError(res, 'Authentication required', 401);
    }

    const businessIdHeader = req.headers['x-business-id'] as string;

    let membership;
    if (businessIdHeader && Types.ObjectId.isValid(businessIdHeader)) {
      membership = await BusinessMembership.findOne({
        userId: req.user._id,
        businessId: new Types.ObjectId(businessIdHeader),
        status: 'active',
      });
    } else {
      // Default to first active business membership if header not supplied
      membership = await BusinessMembership.findOne({
        userId: req.user._id,
        status: 'active',
      });
    }

    if (!membership) {
      return sendError(res, 'Access denied: You do not belong to this business workspace', 403);
    }

    const business = await Business.findById(membership.businessId);
    if (!business) {
      return sendError(res, 'Business workspace not found', 404);
    }

    req.business = business;
    req.membership = membership;
    next();
  } catch (err: any) {
    return sendError(res, 'Tenant resolution failed: ' + err.message, 500);
  }
}
