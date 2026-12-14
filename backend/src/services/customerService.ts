import { Types } from 'mongoose';
import { Customer, ICustomer } from '../models/Customer';
import { Order } from '../models/Order';
import { ReturnRequest } from '../models/ReturnRequest';
import { Address, OrderChannel } from '../types';

export class CustomerService {
  static async createCustomer(
    businessId: string,
    data: {
      name: string;
      phone: string;
      email?: string;
      defaultAddress?: Address;
      tags?: string[];
      preferredChannel?: OrderChannel;
      notes?: string;
    }
  ) {
    const cleanPhone = data.phone.trim();
    // Duplicate detection by phone within this business
    const existing = await Customer.findOne({
      businessId: new Types.ObjectId(businessId),
      phone: cleanPhone,
    });
    if (existing) {
      throw new Error(`Customer with phone number "${cleanPhone}" already exists: ${existing.name}`);
    }

    const customer = await Customer.create({
      businessId: new Types.ObjectId(businessId),
      name: data.name.trim(),
      phone: cleanPhone,
      email: data.email?.trim().toLowerCase(),
      defaultAddress: data.defaultAddress,
      additionalAddresses: data.defaultAddress ? [data.defaultAddress] : [],
      tags: data.tags || ['new'],
      preferredChannel: data.preferredChannel || 'instagram',
      notes: data.notes,
    });

    return customer;
  }

  static async listCustomers(
    businessId: string,
    options: {
      search?: string;
      tag?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const skip = (page - 1) * limit;

    const query: any = { businessId: new Types.ObjectId(businessId) };

    if (options.search) {
      query.$or = [
        { name: { $regex: options.search, $options: 'i' } },
        { phone: { $regex: options.search, $options: 'i' } },
        { email: { $regex: options.search, $options: 'i' } },
      ];
    }
    if (options.tag) {
      query.tags = options.tag;
    }

    const [customers, total] = await Promise.all([
      Customer.find(query).sort({ updatedAt: -1 }).skip(skip).limit(limit),
      Customer.countDocuments(query),
    ]);

    return {
      customers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getCustomerProfile(businessId: string, customerId: string) {
    const customer = await Customer.findOne({
      _id: new Types.ObjectId(customerId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!customer) throw new Error('Customer not found');

    const orders = await Order.find({
      businessId: new Types.ObjectId(businessId),
      customerId: customer._id,
    }).sort({ createdAt: -1 });

    const orderIds = orders.map((o) => o._id);
    const returns = await ReturnRequest.find({
      businessId: new Types.ObjectId(businessId),
      orderId: { $in: orderIds },
    });

    // Compute live metrics
    const totalOrders = orders.length;
    const totalSpentCents = orders
      .filter((o) => o.fulfillmentStatus !== 'cancelled')
      .reduce((sum, o) => sum + o.totalPaidCents, 0);
    const totalRefundsCents = orders.reduce((sum, o) => sum + o.totalRefundedCents, 0);
    const averageOrderValueCents = totalOrders > 0 ? Math.round(totalSpentCents / totalOrders) : 0;

    // Frequently purchased products
    const productFrequency: Record<string, { name: string; count: number; sku: string }> = {};
    for (const order of orders) {
      for (const item of order.items) {
        const key = item.sku;
        if (!productFrequency[key]) {
          productFrequency[key] = { name: item.productName, count: 0, sku: item.sku };
        }
        productFrequency[key].count += item.quantity;
      }
    }
    const favoriteProducts = Object.values(productFrequency)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      customer,
      orders,
      returns,
      metrics: {
        totalOrders,
        totalSpentCents,
        totalRefundsCents,
        averageOrderValueCents,
        returnCount: returns.length,
        isRepeatBuyer: totalOrders > 1,
      },
      favoriteProducts,
    };
  }

  static async updateCustomer(businessId: string, customerId: string, data: Partial<any>) {
    const customer = await Customer.findOneAndUpdate(
      {
        _id: new Types.ObjectId(customerId),
        businessId: new Types.ObjectId(businessId),
      },
      { $set: data },
      { new: true }
    );
    if (!customer) throw new Error('Customer not found');
    return customer;
  }
}
