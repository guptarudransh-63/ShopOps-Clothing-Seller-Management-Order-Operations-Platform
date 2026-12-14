import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { setupTestDb, teardownTestDb, clearTestDb, createTestOwner } from './testHelper';
import { ProductVariant } from '../models/ProductVariant';

describe('ShopOps Complete 16-Step End-to-End Operational Lifecycle', () => {
  let app: any;

  beforeAll(async () => {
    app = await setupTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  it('successfully executes the complete 16-step apparel lifecycle scenario', async () => {
    // 0. Setup Workspace and Auth
    const owner = await createTestOwner('founder@urbanroots.com', 'Urban Roots Apparel');
    const token = owner.token;
    const businessId = owner.business.id.toString();
    const headers = {
      Authorization: `Bearer ${token}`,
      'x-business-id': businessId,
    };

    // STEP 1: Create a clothing product with multiple sizes and colors
    // STEP 2: Add stock to each variant
    const createProductRes = await request(app)
      .post('/api/v1/products')
      .set(headers)
      .send({
        name: 'Vintage Acid Wash Sweatshirt',
        category: 'Sweatshirts',
        brand: 'Urban Roots',
        basePriceCents: 159900, // ₹1,599.00
        costPriceCents: 55000,
        variants: [
          { size: 'M', color: 'Charcoal', sku: 'SWT-CHR-M', initialStock: 10 },
          { size: 'L', color: 'Charcoal', sku: 'SWT-CHR-L', initialStock: 8 },
          { size: 'M', color: 'Olive', sku: 'SWT-OLV-M', initialStock: 12 },
          { size: 'L', color: 'Olive', sku: 'SWT-OLV-L', initialStock: 6 },
        ],
      });

    expect(createProductRes.status).toBe(201);
    const product = createProductRes.body.data.product;
    const variants = createProductRes.body.data.variants;
    expect(variants).toHaveLength(4);

    const charM = variants.find((v: any) => v.sku === 'SWT-CHR-M');
    const charL = variants.find((v: any) => v.sku === 'SWT-CHR-L');
    expect(charM.onHandStock).toBe(10);
    expect(charL.onHandStock).toBe(8);

    // STEP 3: Create a customer
    const createCustomerRes = await request(app)
      .post('/api/v1/customers')
      .set(headers)
      .send({
        name: 'Ishaan Sengupta',
        phone: '+91 98310 99999',
        email: 'ishaan.s@gmail.com',
        preferredChannel: 'instagram',
        defaultAddress: {
          fullName: 'Ishaan Sengupta',
          phone: '+91 98310 99999',
          street1: 'Flat 3B, Lake Gardens',
          city: 'Kolkata',
          state: 'West Bengal',
          postalCode: '700045',
          country: 'India',
        },
      });

    expect(createCustomerRes.status).toBe(201);
    const customer = createCustomerRes.body.data;
    expect(customer.name).toBe('Ishaan Sengupta');

    // STEP 4: Create an Instagram-sourced order for a specific size and color (Charcoal / M)
    const createOrderRes = await request(app)
      .post('/api/v1/orders')
      .set(headers)
      .send({
        customerId: customer._id,
        channel: 'instagram',
        items: [{ variantId: charM._id, quantity: 1 }],
        shippingAddress: customer.defaultAddress,
        shippingCents: 10000, // ₹100.00
        customerNotes: 'Instagram DM @ishaan_s. Needs express dispatch',
      });

    expect(createOrderRes.status).toBe(201);
    const order = createOrderRes.body.data;
    expect(order.channel).toBe('instagram');
    expect(order.fulfillmentStatus).toBe('unfulfilled');
    expect(order.paymentStatus).toBe('pending');
    expect(order.items[0].sku).toBe('SWT-CHR-M');

    // STEP 5: Verify the correct variant is reserved
    const charMVariantAfterOrder = await ProductVariant.findById(charM._id);
    expect(charMVariantAfterOrder?.onHandStock).toBe(10);
    expect(charMVariantAfterOrder?.reservedStock).toBe(1);
    expect(charMVariantAfterOrder?.availableStock).toBe(9);

    // STEP 6: Record a partial payment (50% advance via UPI)
    const partialAmount = Math.round(order.totalCents / 2);
    const paymentRes = await request(app)
      .post(`/api/v1/payments/order/${order._id}`)
      .set(headers)
      .send({
        amountCents: partialAmount,
        paymentMethod: 'upi',
        referenceNumber: 'UPI/HDFC/778899',
        notes: '50% advance payment received on GPay',
      });

    expect(paymentRes.status).toBe(201);
    expect(paymentRes.body.data.order.paymentStatus).toBe('partial');
    expect(paymentRes.body.data.order.totalPaidCents).toBe(partialAmount);
    expect(paymentRes.body.data.order.outstandingBalanceCents).toBe(order.totalCents - partialAmount);

    // STEP 7: Pack and dispatch the order
    const packingRes = await request(app)
      .patch(`/api/v1/orders/${order._id}/status`)
      .set(headers)
      .send({ status: 'packing' });
    expect(packingRes.status).toBe(200);

    // Dispatch via courier shipment
    // STEP 8: Record the tracking number and delivery
    const shipmentRes = await request(app)
      .post(`/api/v1/shipping/order/${order._id}`)
      .set(headers)
      .send({
        courierName: 'BlueDart Express',
        trackingNumber: 'BD-7711223344',
        shippingCostCents: 15000,
      });

    expect(shipmentRes.status).toBe(201);
    const shipmentId = shipmentRes.body.data._id;

    // After dispatch, onHandStock should be decremented and reservedStock released
    const charMVariantAfterDispatch = await ProductVariant.findById(charM._id);
    expect(charMVariantAfterDispatch?.onHandStock).toBe(9);
    expect(charMVariantAfterDispatch?.reservedStock).toBe(0);

    // Mark shipment delivered
    const deliveryRes = await request(app)
      .patch(`/api/v1/shipping/${shipmentId}/status`)
      .set(headers)
      .send({ status: 'delivered' });
    expect(deliveryRes.status).toBe(200);

    // Verify order status is delivered
    const orderAfterDeliveryRes = await request(app).get(`/api/v1/orders/${order._id}`).set(headers);
    expect(orderAfterDeliveryRes.body.data.fulfillmentStatus).toBe('delivered');

    // STEP 9: Initiate a return for one item
    const returnReqRes = await request(app)
      .post('/api/v1/returns')
      .set(headers)
      .send({
        orderId: order._id,
        orderItemId: order.items[0]._id,
        quantity: 1,
        reason: 'Size M too tight in chest, need size L exchange',
        customerComments: 'Garment tried on once with tags intact',
      });

    expect(returnReqRes.status).toBe(201);
    const returnReq = returnReqRes.body.data;
    expect(returnReq.status).toBe('requested');

    // STEP 10: Inspect the returned item and mark it reusable
    await request(app)
      .patch(`/api/v1/returns/${returnReq._id}/status`)
      .set(headers)
      .send({ status: 'received' });

    const inspectRes = await request(app)
      .patch(`/api/v1/returns/${returnReq._id}/inspect`)
      .set(headers)
      .send({ inspectionResult: 'reusable' });

    expect(inspectRes.status).toBe(200);
    expect(inspectRes.body.data.inspectionResult).toBe('reusable');

    // STEP 11: Process an exchange for a different size (Charcoal / L)
    const exchangeRes = await request(app)
      .post(`/api/v1/returns/${returnReq._id}/resolve/exchange`)
      .set(headers)
      .send({ replacementVariantId: charL._id });

    expect(exchangeRes.status).toBe(200);
    expect(exchangeRes.body.data.returnRequest.resolutionType).toBe('exchange');

    // STEP 12: Verify the original variant and replacement variant stock quantities
    // Original variant (Charcoal M): was 9 on-hand, now restocked back to 10!
    const charMAfterRestock = await ProductVariant.findById(charM._id);
    expect(charMAfterRestock?.onHandStock).toBe(10);
    expect(charMAfterRestock?.reservedStock).toBe(0);

    // Replacement variant (Charcoal L): was 8 on-hand, 0 reserved; now 1 reserved!
    const charLAfterExchange = await ProductVariant.findById(charL._id);
    expect(charLAfterExchange?.onHandStock).toBe(8);
    expect(charLAfterExchange?.reservedStock).toBe(1);
    expect(charLAfterExchange?.availableStock).toBe(7);

    // STEP 13: Record any payment difference or refund required (Price difference was ₹0)
    expect(exchangeRes.body.data.priceDifferenceCents).toBe(0);

    // Pay remaining balance of original order
    const remainingBalance = order.totalCents - partialAmount;
    await request(app)
      .post(`/api/v1/payments/order/${order._id}`)
      .set(headers)
      .send({
        amountCents: remainingBalance,
        paymentMethod: 'cash',
        notes: 'Collected on delivery',
      });

    // STEP 14: Open the customer profile and verify the full order history
    const customerProfileRes = await request(app)
      .get(`/api/v1/customers/${customer._id}`)
      .set(headers);

    expect(customerProfileRes.status).toBe(200);
    const profile = customerProfileRes.body.data;
    expect(profile.customer.name).toBe('Ishaan Sengupta');
    expect(profile.metrics.totalOrders).toBe(1);
    expect(profile.orders).toHaveLength(1);
    expect(profile.returns).toHaveLength(1);

    // STEP 15: Confirm the dashboard and reports reconcile with the underlying records
    const dashboardRes = await request(app)
      .get('/api/v1/reports/dashboard')
      .set(headers);

    expect(dashboardRes.status).toBe(200);
    const metrics = dashboardRes.body.data;
    expect(metrics.overview.ordersDelivered).toBe(1);
    expect(metrics.financials.collectedPaymentsCents).toBe(order.totalCents);
    expect(metrics.financials.outstandingBalanceCents).toBe(0);

    // STEP 16: Attempt unauthorized operations and verify that they are rejected
    // Attempting without auth token:
    const unauthRes = await request(app).get('/api/v1/reports/dashboard');
    expect(unauthRes.status).toBe(401);

    // Attempting with invalid business token
    const invalidTenantRes = await request(app)
      .get('/api/v1/reports/dashboard')
      .set('Authorization', `Bearer ${token}`)
      .set('x-business-id', '65f000000000000000000000');
    expect(invalidTenantRes.status).toBe(403);
  });
});
