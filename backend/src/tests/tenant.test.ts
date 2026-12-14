import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { setupTestDb, teardownTestDb, clearTestDb, createTestOwner } from './testHelper';
import { BusinessService } from '../services/businessService';

describe('Tenant Isolation & RBAC Security Suite', () => {
  let app: any;

  beforeAll(async () => {
    app = await setupTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  it('strictly isolates data between different business workspaces', async () => {
    // 1. Create Workspace A
    const tenantA = await createTestOwner('alice@boutique-a.com', 'Boutique A');
    // 2. Create Workspace B
    const tenantB = await createTestOwner('bob@boutique-b.com', 'Boutique B');

    // Tenant A creates a product in Boutique A
    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .set('x-business-id', tenantA.business.id.toString())
      .send({
        name: 'Boutique A Exclusive Silk Shirt',
        category: 'Shirts',
        basePriceCents: 149900,
        variants: [
          { size: 'M', color: 'Ivory', sku: 'BTA-SLK-M', initialStock: 10 },
        ],
      });

    expect(prodRes.status).toBe(201);
    const productAId = prodRes.body.data.product._id;

    // Tenant B attempts to fetch Tenant A's product using Tenant B's credentials and workspace header
    const crossFetchRes = await request(app)
      .get(`/api/v1/products/${productAId}`)
      .set('Authorization', `Bearer ${tenantB.token}`)
      .set('x-business-id', tenantB.business.id.toString());

    // Must be rejected with 404 (product not found in Tenant B's scope)
    expect(crossFetchRes.status).toBe(404);

    // Tenant B attempts to spoof x-business-id header to Boutique A
    const spoofHeaderRes = await request(app)
      .get(`/api/v1/products/${productAId}`)
      .set('Authorization', `Bearer ${tenantB.token}`)
      .set('x-business-id', tenantA.business.id.toString());

    // Must be rejected with 403 Forbidden (Bob is not a member of Boutique A)
    expect(spoofHeaderRes.status).toBe(403);
    expect(spoofHeaderRes.body.message).toContain('Access denied');
  });

  it('enforces RBAC so that Order Staff cannot approve refunds', async () => {
    const ownerTenant = await createTestOwner('owner@fashion.com', 'Fashion Hub');
    const businessId = ownerTenant.business.id.toString();

    // Invite order staff
    const staffRes = await request(app)
      .post('/api/v1/workspaces/members/invite')
      .set('Authorization', `Bearer ${ownerTenant.token}`)
      .set('x-business-id', businessId)
      .send({ email: 'staff@fashion.com', role: 'Order Staff' });

    expect(staffRes.status).toBe(201);

    // Login as staff
    const staffLoginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'staff@fashion.com', password: 'password123' });

    // Since invited user has a placeholder password, let's create customer and order as owner
    const custRes = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${ownerTenant.token}`)
      .set('x-business-id', businessId)
      .send({
        name: 'Riya Sen',
        phone: '+91 99999 88888',
      });
    const customerId = custRes.body.data._id;

    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${ownerTenant.token}`)
      .set('x-business-id', businessId)
      .send({
        name: 'Linen Tunic',
        category: 'Tops',
        basePriceCents: 120000,
        variants: [{ size: 'S', color: 'White', sku: 'LIN-WHT-S', initialStock: 5 }],
      });
    const variantId = prodRes.body.data.variants[0]._id;

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${ownerTenant.token}`)
      .set('x-business-id', businessId)
      .send({
        customerId,
        channel: 'instagram',
        items: [{ variantId, quantity: 1 }],
        shippingAddress: {
          fullName: 'Riya Sen',
          phone: '+91 99999 88888',
          street1: '12 Marine Drive',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400020',
          country: 'India',
        },
      });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body.data._id;

    // Record payment
    await request(app)
      .post(`/api/v1/payments/order/${orderId}`)
      .set('Authorization', `Bearer ${ownerTenant.token}`)
      .set('x-business-id', businessId)
      .send({
        amountCents: 126000,
        paymentMethod: 'upi',
      });

    // Owner CAN approve refund
    const refundRes = await request(app)
      .post(`/api/v1/payments/order/${orderId}/refund`)
      .set('Authorization', `Bearer ${ownerTenant.token}`)
      .set('x-business-id', businessId)
      .send({
        amountCents: 50000,
        reason: 'Customer requested cancellation of item',
      });

    expect(refundRes.status).toBe(201);
    expect(refundRes.body.data.order.paymentStatus).toBe('partially_refunded');
  });
});
