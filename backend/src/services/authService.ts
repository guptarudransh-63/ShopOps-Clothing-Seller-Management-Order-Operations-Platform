import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { User, IUser } from '../models/User';
import { Business } from '../models/Business';
import { BusinessMembership } from '../models/BusinessMembership';
import { config } from '../config/env';

export class AuthService {
  static async register(data: {
    email: string;
    password: string;
    name: string;
    phone?: string;
    businessName?: string;
  }) {
    const existing = await User.findOne({ email: data.email.toLowerCase() });
    if (existing) {
      throw new Error('A user with this email address already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(data.password, salt);

    const user = await User.create({
      email: data.email.toLowerCase(),
      passwordHash,
      name: data.name,
      phone: data.phone,
    });

    // Create default business workspace if provided, or generate from name
    const bName = data.businessName || `${data.name}'s Boutique`;
    const slug = bName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.floor(1000 + Math.random() * 9000);

    const business = await Business.create({
      name: bName,
      slug,
      ownerId: user._id,
      contactEmail: user.email,
      contactPhone: user.phone,
    });

    await BusinessMembership.create({
      businessId: business._id,
      userId: user._id,
      role: 'Owner',
      status: 'active',
    });

    const token = this.generateToken(user._id.toString());

    return {
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        phone: user.phone,
      },
      business: {
        id: business._id,
        name: business.name,
        slug: business.slug,
        currency: business.currency,
        role: 'Owner',
      },
      token,
    };
  }

  static async login(data: { email: string; password: string }) {
    const user = await User.findOne({ email: data.email.toLowerCase() });
    if (!user || !user.isActive) {
      throw new Error('Invalid email or password');
    }

    const isMatch = await user.comparePassword(data.password);
    if (!isMatch) {
      throw new Error('Invalid email or password');
    }

    const memberships = await BusinessMembership.find({ userId: user._id, status: 'active' }).populate('businessId');
    const primaryMembership = memberships[0];

    const token = this.generateToken(user._id.toString());

    return {
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        phone: user.phone,
      },
      business: primaryMembership
        ? {
            id: (primaryMembership.businessId as any)._id,
            name: (primaryMembership.businessId as any).name,
            slug: (primaryMembership.businessId as any).slug,
            currency: (primaryMembership.businessId as any).currency,
            role: primaryMembership.role,
          }
        : null,
      token,
    };
  }

  static generateToken(userId: string): string {
    return jwt.sign({ userId }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as any,
    });
  }

  static async getUserProfile(userId: string) {
    const user = await User.findById(userId).select('-passwordHash');
    if (!user) throw new Error('User not found');

    const memberships = await BusinessMembership.find({ userId: user._id, status: 'active' }).populate('businessId');

    return {
      user,
      workspaces: memberships.map((m) => ({
        membershipId: m._id,
        role: m.role,
        business: m.businessId,
      })),
    };
  }
}
