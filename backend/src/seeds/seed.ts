import mongoose, { Types } from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { User } from '../models/User';
import { Business } from '../models/Business';
import { BusinessMembership } from '../models/BusinessMembership';
import { Product } from '../models/Product';
import { ProductVariant } from '../models/ProductVariant';
import { Customer } from '../models/Customer';
import { Order } from '../models/Order';
import { Payment } from '../models/Payment';
import { Shipment } from '../models/Shipment';
import { ReturnRequest } from '../models/ReturnRequest';
import { InventoryLedger } from '../models/InventoryLedger';
import { Notification } from '../models/Notification';
import { OrderService } from '../services/orderService';
import { PaymentService } from '../services/paymentService';
import { ShippingService } from '../services/shippingService';
import { ReturnService } from '../services/returnService';
import { InventoryService } from '../services/inventoryService';

export async function runSeed(customUri?: string) {
  console.log('[Seed] Starting ShopOps comprehensive database seeding...');
  await connectDatabase(customUri);

  // Drop existing database to ensure fresh schemas and indexes
  if (mongoose.connection.db) {
    await mongoose.connection.db.dropDatabase();
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('password123', salt);

  // 1. Create Core Users
  const owner = await User.create({
    email: 'owner@shopops.com',
    passwordHash,
    name: 'Aanya Sharma',
    phone: '+91 98765 43210',
  });

  const manager = await User.create({
    email: 'manager@shopops.com',
    passwordHash,
    name: 'Rohan Verma',
    phone: '+91 98765 43211',
  });

  const orderStaff = await User.create({
    email: 'orders@shopops.com',
    passwordHash,
    name: 'Pooja Nair',
    phone: '+91 98765 43212',
  });

  const inventoryStaff = await User.create({
    email: 'inventory@shopops.com',
    passwordHash,
    name: 'Vikram Patel',
    phone: '+91 98765 43213',
  });

  // 2. Create Business Workspace: "Urban Loom Apparel"
  const business = await Business.create({
    name: 'Urban Loom Apparel',
    slug: 'urban-loom-apparel',
    ownerId: owner._id,
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    contactEmail: 'hello@urbanloom.in',
    contactPhone: '+91 80000 12345',
    address: {
      street: '42 Fashion Street, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      country: 'India',
    },
    settings: {
      backordersEnabled: false,
      defaultTaxRatePercent: 5,
      autoReserveOnOrder: true,
      lowStockThresholdDefault: 5,
    },
  });

  const businessId = business._id.toString();

  // Create Memberships
  await BusinessMembership.create([
    { businessId: business._id, userId: owner._id, role: 'Owner', status: 'active' },
    { businessId: business._id, userId: manager._id, role: 'Manager', status: 'active' },
    { businessId: business._id, userId: orderStaff._id, role: 'Order Staff', status: 'active' },
    { businessId: business._id, userId: inventoryStaff._id, role: 'Inventory Staff', status: 'active' },
  ]);

  console.log('[Seed] Users and Workspace initialized.');

  // 3. Define 30+ Apparel Products with Real Categories, Sizes, Colors & Prices
  const productDefinitions = [
    // T-Shirts
    { name: 'Oversized Heavyweight Tee', cat: 'T-Shirts', price: 79900, cost: 28000, colors: ['Washed Black', 'Vintage White', 'Sage Green'], sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Boxy Drop-Shoulder Tee', cat: 'T-Shirts', price: 69900, cost: 24000, colors: ['Charcoal', 'Sand Beige', 'Cobalt Blue'], sizes: ['M', 'L', 'XL'] },
    { name: 'Acid Wash Graphic Tee', cat: 'T-Shirts', price: 89900, cost: 31000, colors: ['Smoke Grey', 'Faded Navy'], sizes: ['S', 'M', 'L'] },
    { name: 'Supima Cotton Crewneck', cat: 'T-Shirts', price: 99900, cost: 35000, colors: ['Olive', 'Midnight Black', 'Off-White'], sizes: ['S', 'M', 'L', 'XL', 'XXL'] },
    { name: 'Relaxed Striped Sailor Tee', cat: 'T-Shirts', price: 74900, cost: 26000, colors: ['Navy Stripe', 'Terra Cotta'], sizes: ['S', 'M', 'L'] },

    // Hoodies & Sweatshirts
    { name: 'French Terry Pullover Hoodie', cat: 'Hoodies', price: 189900, cost: 65000, colors: ['Heather Grey', 'Onyx Black', 'Pine Green'], sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Quarter-Zip Fleece Pullover', cat: 'Hoodies', price: 169900, cost: 58000, colors: ['Camel', 'Navy Blue', 'Forest'], sizes: ['M', 'L', 'XL'] },
    { name: 'Vintage Washed Zip-Up Hoodie', cat: 'Hoodies', price: 219900, cost: 75000, colors: ['Mocha Brown', 'Slate Grey'], sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Oversized Raglan Crewneck', cat: 'Hoodies', price: 149900, cost: 52000, colors: ['Bone White', 'Dusty Rose'], sizes: ['M', 'L'] },

    // Bottoms & Pants
    { name: 'Utility Cargo Pants', cat: 'Bottoms', price: 199900, cost: 72000, colors: ['Military Olive', 'Jet Black', 'Khaki'], sizes: ['30', '32', '34', '36'] },
    { name: 'Wide-Leg Pleated Trousers', cat: 'Bottoms', price: 229900, cost: 82000, colors: ['Charcoal', 'Cream White', 'Mocha'], sizes: ['30', '32', '34'] },
    { name: 'Relaxed Fit Carpenter Denim', cat: 'Bottoms', price: 249900, cost: 89000, colors: ['Light Stonewash', 'Raw Indigo'], sizes: ['30', '32', '34', '36'] },
    { name: 'Waffle Knit Relaxed Joggers', cat: 'Bottoms', price: 129900, cost: 45000, colors: ['Grey Melange', 'Deep Navy'], sizes: ['S', 'M', 'L'] },
    { name: 'Linen Blend Drawstring Pants', cat: 'Bottoms', price: 179900, cost: 60000, colors: ['Natural Sand', 'Earthy Brown'], sizes: ['30', '32', '34'] },

    // Shirts & Overshirts
    { name: 'Corduroy Overshirt Jacket', cat: 'Shirts', price: 219900, cost: 78000, colors: ['Rust Orange', 'Forest Green', 'Tan'], sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Textured Cuban Collar Shirt', cat: 'Shirts', price: 139900, cost: 48000, colors: ['Sage Floral', 'Cream Aztec'], sizes: ['M', 'L', 'XL'] },
    { name: 'Heavy Flannel Plaid Shirt', cat: 'Shirts', price: 169900, cost: 59000, colors: ['Red Shadow', 'Emerald Green'], sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Pure Linen Mandarin Shirt', cat: 'Shirts', price: 159900, cost: 55000, colors: ['Sky Blue', 'Crisp White', 'Soft Pink'], sizes: ['M', 'L', 'XL'] },
    { name: 'Denim Western Snap Shirt', cat: 'Shirts', price: 179900, cost: 62000, colors: ['Medium Blue', 'Bleached Indigo'], sizes: ['S', 'M', 'L'] },

    // Dresses & Jumpsuits
    { name: 'Tiered Linen Maxi Dress', cat: 'Dresses', price: 239900, cost: 84000, colors: ['Terracotta', 'Olive Green', 'Mustard Yellow'], sizes: ['XS', 'S', 'M', 'L'] },
    { name: 'Ribbed Midi Knit Dress', cat: 'Dresses', price: 189900, cost: 66000, colors: ['Burgundy', 'Jet Black'], sizes: ['S', 'M', 'L'] },
    { name: 'Wrap Linen Sun Dress', cat: 'Dresses', price: 179900, cost: 61000, colors: ['Sky Blue Floral', 'White Daisy'], sizes: ['XS', 'S', 'M'] },
    { name: 'Bohemian Smocked Dress', cat: 'Dresses', price: 209900, cost: 73000, colors: ['Indigo Blockprint', 'Rust Boho'], sizes: ['S', 'M', 'L'] },

    // Kurtis & Ethnic
    { name: 'A-Line Indigo Printed Kurti', cat: 'Ethnic', price: 129900, cost: 44000, colors: ['Indigo Blue', 'Madder Red'], sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Handloom Cotton Straight Kurti', cat: 'Ethnic', price: 149900, cost: 51000, colors: ['Mint Green', 'Ivory Gold'], sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Embroidered Chanderi Kurti Set', cat: 'Ethnic', price: 299900, cost: 110000, colors: ['Blush Pink', 'Teal Green'], sizes: ['M', 'L', 'XL'] },
    { name: 'Casual Short Khadi Kurti', cat: 'Ethnic', price: 99900, cost: 34000, colors: ['Mustard', 'Teal Blue', 'Charcoal'], sizes: ['S', 'M', 'L'] },

    // Jackets & Outerwear
    { name: 'Varsity Bomber Jacket', cat: 'Outerwear', price: 349900, cost: 130000, colors: ['Emerald & Cream', 'Black & Grey'], sizes: ['M', 'L', 'XL'] },
    { name: 'Sherpa-Lined Denim Trucker', cat: 'Outerwear', price: 329900, cost: 125000, colors: ['Vintage Indigo', 'Faded Black'], sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Lightweight Windbreaker Anorak', cat: 'Outerwear', price: 199900, cost: 70000, colors: ['Pastel Mint', 'Obsidian Black'], sizes: ['M', 'L'] },
    { name: 'Quilted Puffer Vest', cat: 'Outerwear', price: 219900, cost: 80000, colors: ['Olive Drab', 'Matte Black'], sizes: ['M', 'L', 'XL'] },
  ];

  const createdProducts = [];
  const allVariants = [];

  let skuCounter = 100;

  for (const def of productDefinitions) {
    const product = await Product.create({
      businessId: business._id,
      name: def.name,
      description: `Premium quality ${def.cat.toLowerCase()} handcrafted with sustainable textiles and comfort-tailored drape.`,
      category: def.cat,
      brand: 'Urban Loom',
      season: 'Autumn/Winter 2026',
      tags: [def.cat.toLowerCase(), 'trending', 'artisan', 'casual'],
      images: [
        'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
        'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800',
      ],
      basePriceCents: def.price,
      costPriceCents: def.cost,
      status: 'published',
    });

    createdProducts.push(product);

    for (const color of def.colors) {
      for (const size of def.sizes) {
        skuCounter++;
        const skuPrefix = def.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
        const colorCode = color.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
        const sku = `UL-${skuPrefix}-${colorCode}-${size}-${skuCounter}`;

        // Vary stock levels: some well stocked (15-30), some low (1-4), some out of stock (0)
        let initialStock = 20;
        if (skuCounter % 7 === 0) initialStock = 3; // low stock
        else if (skuCounter % 13 === 0) initialStock = 0; // out of stock
        else initialStock = 12 + (skuCounter % 15);

        const variant = await ProductVariant.create({
          businessId: business._id,
          productId: product._id,
          sku,
          barcode: `890123456${skuCounter}`,
          size,
          color,
          priceOverrideCents: def.price,
          costPriceCents: def.cost,
          onHandStock: initialStock,
          reservedStock: 0,
          lowStockThreshold: 5,
          status: 'active',
        });

        if (initialStock > 0) {
          await InventoryLedger.create({
            businessId: business._id,
            variantId: variant._id,
            quantityChange: initialStock,
            previousOnHand: 0,
            newOnHand: initialStock,
            previousReserved: 0,
            newReserved: 0,
            movementType: 'initial',
            reason: 'Opening stock for Autumn/Winter 2026 Collection',
            actorId: inventoryStaff._id,
          });
        }

        allVariants.push(variant);
      }
    }
  }

  console.log(`[Seed] Created ${createdProducts.length} products and ${allVariants.length} variants.`);

  // 4. Create 10 Realistic Customers across channels
  const customerData = [
    { name: 'Ananya Deshmukh', phone: '+91 98201 11222', email: 'ananya.d@gmail.com', city: 'Mumbai', state: 'Maharashtra', channel: 'instagram' },
    { name: 'Kavita Sundaram', phone: '+91 98450 33444', email: 'kavita.s@yahoo.com', city: 'Bengaluru', state: 'Karnataka', channel: 'whatsapp' },
    { name: 'Aarav Mehta', phone: '+91 97110 55666', email: 'aarav.m@outlook.com', city: 'New Delhi', state: 'Delhi', channel: 'website' },
    { name: 'Sneha Roy', phone: '+91 94330 77888', email: 'sneha.roy@gmail.com', city: 'Kolkata', state: 'West Bengal', channel: 'instagram' },
    { name: 'Rishi Kapoor', phone: '+91 98290 99000', email: 'rishi.k@gmail.com', city: 'Jaipur', state: 'Rajasthan', channel: 'whatsapp' },
    { name: 'Divya Nambiar', phone: '+91 94470 12345', email: 'divya.n@gmail.com', city: 'Kochi', state: 'Kerala', channel: 'instagram' },
    { name: 'Aditya Singhania', phone: '+91 98300 23456', email: 'aditya.s@hotmail.com', city: 'Hyderabad', state: 'Telangana', channel: 'walk_in' },
    { name: 'Meera Chawla', phone: '+91 98100 34567', email: 'meera.c@gmail.com', city: 'Chandigarh', state: 'Punjab', channel: 'marketplace' },
    { name: 'Tanvi Joshi', phone: '+91 99220 45678', email: 'tanvi.j@gmail.com', city: 'Pune', state: 'Maharashtra', channel: 'instagram' },
    { name: 'Karan Malhotra', phone: '+91 98190 56789', email: 'karan.m@gmail.com', city: 'Mumbai', state: 'Maharashtra', channel: 'website' },
  ];

  const createdCustomers = [];
  for (const c of customerData) {
    const cust = await Customer.create({
      businessId: business._id,
      name: c.name,
      phone: c.phone,
      email: c.email,
      preferredChannel: c.channel as any,
      defaultAddress: {
        fullName: c.name,
        phone: c.phone,
        street1: 'Flat 402, Sunshine Apartments',
        city: c.city,
        state: c.state,
        postalCode: '400050',
        country: 'India',
      },
      tags: ['apparel-buyer'],
    });
    createdCustomers.push(cust);
  }

  console.log(`[Seed] Created ${createdCustomers.length} customers.`);

  // 5. Create Realistic Orders across all Channels and States
  // Order 1: Instagram DM order, Confirmed, Partial payment recorded via UPI
  const cust1 = createdCustomers[0];
  const var1 = allVariants.find((v) => v.onHandStock > 5)!;
  const order1 = await OrderService.createOrder(
    businessId,
    {
      customerId: cust1._id.toString(),
      channel: 'instagram',
      items: [{ variantId: var1._id.toString(), quantity: 1 }],
      shippingAddress: cust1.defaultAddress!,
      shippingCents: 10000,
      customerNotes: 'Please confirm size M fits 38 inch chest',
      internalNotes: 'Instagram DM @ananya_fashion. Paid 50% advance via UPI',
    },
    orderStaff._id.toString()
  );
  // Record partial payment
  await PaymentService.recordPayment(
    businessId,
    order1._id.toString(),
    {
      amountCents: Math.round(order1.totalCents / 2),
      paymentMethod: 'upi',
      referenceNumber: 'UPI/2026/9820123',
      notes: '50% advance payment received on GPay',
    },
    orderStaff._id.toString()
  );

  // Order 2: WhatsApp order, Confirmed, Full payment via Bank Transfer, in Packing queue
  const cust2 = createdCustomers[1];
  const var2 = allVariants.find((v) => v.onHandStock > 8 && v._id.toString() !== var1._id.toString())!;
  const order2 = await OrderService.createOrder(
    businessId,
    {
      customerId: cust2._id.toString(),
      channel: 'whatsapp',
      items: [{ variantId: var2._id.toString(), quantity: 2 }],
      shippingAddress: cust2.defaultAddress!,
      shippingCents: 0,
      internalNotes: 'WhatsApp order. Verified NEFT transaction',
    },
    orderStaff._id.toString()
  );
  await PaymentService.recordPayment(
    businessId,
    order2._id.toString(),
    {
      amountCents: order2.totalCents,
      paymentMethod: 'bank_transfer',
      referenceNumber: 'NEFT-HDFC-99120',
      notes: 'Full amount received in current account',
    },
    manager._id.toString()
  );
  await OrderService.updateFulfillmentStatus(businessId, order2._id.toString(), 'packing', orderStaff._id.toString());

  // Order 3: Website order, Ready to ship -> Shipped with Tracking Number via Delhivery
  const cust3 = createdCustomers[2];
  const var3 = allVariants.find((v) => v.onHandStock > 10 && v._id.toString() !== var2._id.toString())!;
  const order3 = await OrderService.createOrder(
    businessId,
    {
      customerId: cust3._id.toString(),
      channel: 'website',
      items: [{ variantId: var3._id.toString(), quantity: 1 }],
      shippingAddress: cust3.defaultAddress!,
      shippingCents: 15000,
      internalNotes: 'Shopify sync order',
    },
    orderStaff._id.toString()
  );
  await PaymentService.recordPayment(
    businessId,
    order3._id.toString(),
    {
      amountCents: order3.totalCents,
      paymentMethod: 'card',
      referenceNumber: 'PAY-RZP-881239',
      notes: 'Razorpay checkout capture',
    },
    manager._id.toString()
  );
  await ShippingService.createShipment(
    businessId,
    order3._id.toString(),
    {
      courierName: 'Delhivery Surface',
      trackingNumber: 'DEL-9921002341',
      shippingCostCents: 12000,
    },
    orderStaff._id.toString()
  );

  // Order 4: Delivered order with Return & Exchange initiated
  const cust4 = createdCustomers[3];
  const var4 = allVariants.find((v) => v.onHandStock > 6 && v.size === 'M')!;
  const order4 = await OrderService.createOrder(
    businessId,
    {
      customerId: cust4._id.toString(),
      channel: 'instagram',
      items: [{ variantId: var4._id.toString(), quantity: 1 }],
      shippingAddress: cust4.defaultAddress!,
      shippingCents: 0,
      internalNotes: 'Instagram DM @sneha_style',
    },
    orderStaff._id.toString()
  );
  await PaymentService.recordPayment(
    businessId,
    order4._id.toString(),
    {
      amountCents: order4.totalCents,
      paymentMethod: 'upi',
      referenceNumber: 'UPI/AXIS/44129',
    },
    orderStaff._id.toString()
  );
  const shipment4 = await ShippingService.createShipment(
    businessId,
    order4._id.toString(),
    {
      courierName: 'BlueDart Express',
      trackingNumber: 'BD-551029384',
      shippingCostCents: 18000,
    },
    orderStaff._id.toString()
  );
  await ShippingService.updateShipmentStatus(
    businessId,
    shipment4._id.toString(),
    'delivered',
    undefined,
    orderStaff._id.toString()
  );

  // Initiate Return & Exchange for Order 4: Customer wants size L instead of size M
  const replacementVar = allVariants.find(
    (v) => v.productId.toString() === var4.productId.toString() && v.size === 'L' && v.color === var4.color
  ) || allVariants.find((v) => v.onHandStock > 5 && v._id.toString() !== var4._id.toString())!;

  const returnReq = await ReturnService.createReturnRequest(businessId, {
    orderId: order4._id.toString(),
    orderItemId: order4.items[0]._id!.toString(),
    quantity: 1,
    reason: 'Size too tight around shoulders, request size L exchange',
    customerComments: 'Garment is unworn with original tags intact',
  });
  await ReturnService.updateReturnStatus(businessId, returnReq._id.toString(), 'received');
  await ReturnService.inspectReturnedItem(businessId, returnReq._id.toString(), 'reusable', manager._id.toString());
  await ReturnService.resolveWithExchange(
    businessId,
    returnReq._id.toString(),
    replacementVar._id.toString(),
    manager._id.toString()
  );

  // 6. In-App Notifications
  await Notification.create([
    {
      businessId: business._id,
      title: 'New High-Value Order #ORD-0003',
      message: 'Website order received for ₹2,648.95 and auto-reserved.',
      type: 'order',
      read: false,
    },
    {
      businessId: business._id,
      title: 'Low Stock Alert',
      message: 'French Terry Pullover Hoodie (Heather Grey / S) has reached 3 units on hand.',
      type: 'stock',
      read: false,
    },
    {
      businessId: business._id,
      title: 'Exchange Requested',
      message: 'Return #ORD-0004 inspected and size exchange approved.',
      type: 'return',
      read: true,
    },
  ]);

  console.log('[Seed] Database seeding completed successfully with realistic orders, payments, shipments, and inventory ledgers!');
  await disconnectDatabase();
}

if (require.main === module) {
  runSeed().catch((err) => {
    console.error('[Seed Error]', err);
    process.exit(1);
  });
}
