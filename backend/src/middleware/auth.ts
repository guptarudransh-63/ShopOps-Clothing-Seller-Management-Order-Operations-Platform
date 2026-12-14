import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { User, IUser } from '../models/User';
import { IBusiness } from '../models/Business';
import { IBusinessMembership } from '../models/BusinessMembership';
import { sendError } from '../utils/apiResponse';

export interface AuthenticatedRequest extends Request {
  user?: IUser;
  business?: IBusiness;
  membership?: IBusinessMembership;
}

export async function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 'Authentication required', 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwtSecret) as { userId: string };

    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      return sendError(res, 'User not found or inactive', 401);
    }

    req.user = user;
    next();
  } catch (err: any) {
    return sendError(res, 'Invalid or expired token', 401);
  }
}
