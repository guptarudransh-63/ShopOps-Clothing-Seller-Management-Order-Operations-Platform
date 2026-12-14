import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { setupTestDb, teardownTestDb, clearTestDb, createTestOwner } from './testHelper';
import { ProductService } from '../services/productService';
import { InventoryService } from '../services/inventoryService';
import { OrderService } from '../services/orderService';
import { CustomerService } from '../services/customerService';
import { ProductVariant } from '../models/ProductVariant';

describe('Inventory & Atomic Stock Reservation Suite', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  it('accurately maintains variant on-hand, reserved, and available stock', async () => {
    const ownerTenant = await createTestOwner();
    const businessId = ownerTenant.business.id.toString();

    // 1. Create product with Black S and Black M variants
    const { product, variants } = await ProductService.createProduct(businessId, {
      name: 'Heavyweight Oversized Tee',
      category: 'T-Shirts',
      basePriceCents: 89900,
      variants: [
        { size: 'S', color: 'Black', sku: 'TEE-BLK-S', initialStock: 5 },
        { size: 'M', color: 'Black', sku: 'TEE-BLK-M', initialStock: 10 },
      ],
    });

    expect(variants).toHaveLength(2);
    const smallVariant = variants.find((v) => v.size === 'S')!;
    expect(smallVariant.onHandStock).toBe(5);
    expect(smallVariant.reservedStock).toBe(0);
    expect(smallVariant.availableStock).toBe(5);

    // 2. Create customer and place order for 3 units of size S
    const customer = await CustomerService.createCustomer(businessId, {
      name: 'Zara Khan',
      phone: '+91 91234 56789',
    });

    const order = await OrderService.createOrder(businessId, {
      customerId: customer._id.toString(),
      channel: 'instagram',
      items: [{ variantId: smallVariant._id.toString(), quantity: 3 }],
      shippingAddress: {
        fullName: 'Zara Khan',
        phone: '+91 91234 56789',
        street1: '10 Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400050',
        country: 'India',
      },
    });

    // 3. Check variant stock: onHand should be 5, reserved 3, available 2
    const updatedSmall = await ProductVariant.findById(smallVariant._id);
    expect(updatedSmall?.onHandStock).toBe(5);
    expect(updatedSmall?.reservedStock).toBe(3);
    expect(updatedSmall?.availableStock).toBe(2);

    // 4. Attempting to place another order for 3 units must FAIL because only 2 are available
    await expect(
      OrderService.createOrder(businessId, {
        customerId: customer._id.toString(),
        channel: 'whatsapp',
        items: [{ variantId: smallVariant._id.toString(), quantity: 3 }],
        shippingAddress: {
          fullName: 'Zara Khan',
          phone: '+91 91234 56789',
          street1: '10 Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400050',
          country: 'India',
        },
      })
    ).rejects.toThrow(/insufficient stock/i);

    // 5. Cancel order: reserved stock must be released back to available
    await OrderService.updateFulfillmentStatus(businessId, order._id.toString(), 'cancelled');
    const releasedSmall = await ProductVariant.findById(smallVariant._id);
    expect(releasedSmall?.onHandStock).toBe(5);
    expect(releasedSmall?.reservedStock).toBe(0);
    expect(releasedSmall?.availableStock).toBe(5);
  });

  it('prevents overselling under concurrent order reservation attempts', async () => {
    const ownerTenant = await createTestOwner();
    const businessId = ownerTenant.business.id.toString();

    // Variant with exactly 2 units in stock
    const { variants } = await ProductService.createProduct(businessId, {
      name: 'Limited Edition Jacket',
      category: 'Jackets',
      basePriceCents: 299900,
      variants: [{ size: 'L', color: 'Olive', sku: 'JKT-OLV-L', initialStock: 2 }],
    });

    const variantId = variants[0]._id.toString();
    const customer = await CustomerService.createCustomer(businessId, {
      name: 'Aman Joshi',
      phone: '+91 98765 00000',
    });

    const createOrderAttempt = () =>
      OrderService.createOrder(businessId, {
        customerId: customer._id.toString(),
        channel: 'website',
        items: [{ variantId, quantity: 2 }],
        shippingAddress: {
          fullName: 'Aman Joshi',
          phone: '+91 98765 00000',
          street1: 'Road 5',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          country: 'India',
        },
      });

    // 3 concurrent requests trying to buy 2 units when only 2 exist
    const results = await Promise.allSettled([
      createOrderAttempt(),
      createOrderAttempt(),
      createOrderAttempt(),
    ]);

    const fulfilledCount = results.filter((r) => r.status === 'fulfilled').length;
    const rejectedCount = results.filter((r) => r.status === 'rejected').length;

    // Exactly 1 must succeed and 2 must fail!
    expect(fulfilledCount).toBe(1);
    expect(rejectedCount).toBe(2);

    const v = await ProductVariant.findById(variantId);
    expect(v?.onHandStock).toBe(2);
    expect(v?.reservedStock).toBe(2);
    expect(v?.availableStock).toBe(0);
  });
});
