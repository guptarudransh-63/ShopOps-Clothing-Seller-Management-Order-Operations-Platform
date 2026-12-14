import { Types } from 'mongoose';
import { Business } from '../models/Business';
import { BusinessMembership } from '../models/BusinessMembership';
import { User } from '../models/User';
import { Role } from '../types';

export class BusinessService {
  static async createWorkspace(userId: string, data: { name: string; currency?: string; timezone?: string }) {
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.floor(1000 + Math.random() * 9000);
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    const business = await Business.create({
      name: data.name,
      slug,
      ownerId: user._id,
      currency: data.currency || 'INR',
      timezone: data.timezone || 'Asia/Kolkata',
      contactEmail: user.email,
    });

    const membership = await BusinessMembership.create({
      businessId: business._id,
      userId: user._id,
      role: 'Owner',
      status: 'active',
    });

    return { business, membership };
  }

  static async listUserWorkspaces(userId: string) {
    const memberships = await BusinessMembership.find({
      userId: new Types.ObjectId(userId),
      status: 'active',
    }).populate('businessId');

    return memberships.map((m) => ({
      membershipId: m._id,
      role: m.role,
      business: m.businessId,
    }));
  }

  static async getWorkspaceDetails(businessId: string) {
    const business = await Business.findById(businessId);
    if (!business) throw new Error('Workspace not found');

    const members = await BusinessMembership.find({
      businessId: new Types.ObjectId(businessId),
    }).populate('userId', 'name email phone avatarUrl');

    return { business, members };
  }

  static async updateSettings(businessId: string, data: Partial<any>) {
    const business = await Business.findByIdAndUpdate(
      businessId,
      { $set: data },
      { new: true, runValidators: true }
    );
    return business;
  }

  static async inviteMember(businessId: string, email: string, role: Role) {
    let user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Create user placeholder with random password until they accept/reset
      user = await User.create({
        email: email.toLowerCase(),
        passwordHash: 'pending_invitation_' + Math.random(),
        name: email.split('@')[0],
      });
    }

    const existingMembership = await BusinessMembership.findOne({
      businessId: new Types.ObjectId(businessId),
      userId: user._id,
    });

    if (existingMembership) {
      if (existingMembership.status === 'disabled') {
        existingMembership.status = 'active';
        existingMembership.role = role;
        await existingMembership.save();
        return existingMembership;
      }
      throw new Error('User is already a member of this workspace');
    }

    const membership = await BusinessMembership.create({
      businessId: new Types.ObjectId(businessId),
      userId: user._id,
      role,
      status: 'active',
    });

    return membership;
  }

  static async updateMemberRole(businessId: string, targetUserId: string, newRole: Role) {
    const membership = await BusinessMembership.findOne({
      businessId: new Types.ObjectId(businessId),
      userId: new Types.ObjectId(targetUserId),
    });

    if (!membership) throw new Error('Member not found');
    membership.role = newRole;
    await membership.save();
    return membership;
  }

  static async removeMember(businessId: string, targetUserId: string) {
    const membership = await BusinessMembership.findOne({
      businessId: new Types.ObjectId(businessId),
      userId: new Types.ObjectId(targetUserId),
    });

    if (!membership) throw new Error('Member not found');
    if (membership.role === 'Owner') {
      throw new Error('Cannot remove the workspace Owner');
    }

    membership.status = 'disabled';
    await membership.save();
    return { success: true };
  }
}
