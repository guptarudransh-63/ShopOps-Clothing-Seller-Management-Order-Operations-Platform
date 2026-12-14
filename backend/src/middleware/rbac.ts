import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';
import { Role } from '../types';
import { sendError } from '../utils/apiResponse';

export function requireRoles(...allowedRoles: Role[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.membership) {
      return sendError(res, 'Membership context not found', 403);
    }

    const userRole = req.membership.role;
    // Owner always has access
    if (userRole === 'Owner' || allowedRoles.includes(userRole)) {
      return next();
    }

    return sendError(
      res,
      `Permission denied: Action requires one of [${allowedRoles.join(', ')}] role, but you are [${userRole}]`,
      403
    );
  };
}
