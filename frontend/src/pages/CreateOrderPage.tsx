import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { formatCents } from '../utils/formatters';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Search,
  User,
  ShoppingBag,
  CreditCard,
  AlertCircle,
} from 'lucide-react';

export const CreateOrderPage: React.FC = () => {
  const navigate = useNavigate();

  // Customers
  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustStreet, setNewCustStreet] = useState('');
  const [newCustCity, setNewCustCity] = useState('');
  const [newCustState, setNewCustState] = useState('');
  const [newCustPostal, setNewCustPostal] = useState('');

  // Channel & Notes
  const [channel, setChannel] = useState('instagram');
  const [customerNotes, setCustomerNotes] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  // Products & Variants pool
  const [availableVariants, setAvailableVariants] = useState<any[]>([]);
  const [variantSearch, setVariantSearch] = useState('');

  // Order Items
  const [orderItems, setOrderItems] = useState<
    Array<{
      variant: any;
      quantity: number;
      discountCents: number;
    }>
  >([]);

  const [shippingFee, setShippingFee] = useState('100');
  const [orderDiscount, setOrderDiscount] = useState('0');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Load customers
    apiRequest('/customers?limit=50').then((res) => setCustomers(res.customers));
    // Load products with variants
    apiRequest('/products?limit=100').then((res) => {
      const vars: any[] = [];
      res.products.forEach((p: any) => {
        (p.variants || []).forEach((v: any) => {
          const avail = Math.max(0, v.onHandStock - v.reservedStock);
          if (avail > 0) {
            vars.push({
              ...v,
              productName: p.name,
              category: p.category,
              basePriceCents: v.priceOverrideCents || p.basePriceCents,
              availableStock: avail,
            });
          }
        });
      });
      setAvailableVariants(vars);
    });
  }, []);

  const handleAddVariantToOrder = (variant: any) => {
    const existingIndex = orderItems.findIndex((i) => i.variant._id === variant._id);
    if (existingIndex >= 0) {
      const item = orderItems[existingIndex];
      if (item.quantity + 1 > variant.availableStock) {
        alert(`Cannot add more than available stock (${variant.availableStock})`);
        return;
      }
      const updated = [...orderItems];
      updated[existingIndex].quantity += 1;
      setOrderItems(updated);
    } else {
      setOrderItems([...orderItems, { variant, quantity: 1, discountCents: 0 }]);
    }
  };

  const handleUpdateItemQty = (index: number, newQty: number) => {
    if (newQty <= 0) {
      setOrderItems(orderItems.filter((_, i) => i !== index));
      return;
    }
    const item = orderItems[index];
    if (newQty > item.variant.availableStock) {
      alert(`Cannot exceed available stock of ${item.variant.availableStock}`);
      return;
    }
    const updated = [...orderItems];
    updated[index].quantity = newQty;
    setOrderItems(updated);
  };

  const handleRemoveItem = (index: number) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  // Calculations
  const subtotalCents = orderItems.reduce(
    (sum, i) => sum + i.variant.basePriceCents * i.quantity,
    0
  );
  const itemDiscountsCents = orderItems.reduce((sum, i) => sum + i.discountCents, 0);
  const orderDiscountCents = Math.round(parseFloat(orderDiscount || '0') * 100);
  const shippingCents = Math.round(parseFloat(shippingFee || '0') * 100);

  const taxableCents = Math.max(0, subtotalCents - itemDiscountsCents - orderDiscountCents);
  const taxCents = Math.round(taxableCents * 0.05); // 5% GST
  const finalTotalCents = taxableCents + taxCents + shippingCents;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (orderItems.length === 0) {
      setError('Please add at least one apparel variant to the order');
      return;
    }

    setSubmitting(true);
    try {
      let customerId = selectedCustomer?._id;

      // Create new customer if toggled
      if (isNewCustomer) {
        const custRes = await apiRequest('/customers', {
          method: 'POST',
          body: JSON.stringify({
            name: newCustName,
            phone: newCustPhone,
            defaultAddress: {
              fullName: newCustName,
              phone: newCustPhone,
              street1: newCustStreet,
              city: newCustCity,
              state: newCustState,
              postalCode: newCustPostal,
              country: 'India',
            },
          }),
        });
        customerId = custRes._id;
      }

      if (!customerId) {
        throw new Error('Please select or create a customer for this order');
      }

      const shippingAddress = isNewCustomer
        ? {
            fullName: newCustName,
            phone: newCustPhone,
            street1: newCustStreet,
            city: newCustCity,
            state: newCustState,
            postalCode: newCustPostal,
            country: 'India',
          }
        : selectedCustomer.defaultAddress;

      const orderRes = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerId,
          channel,
          items: orderItems.map((i) => ({
            variantId: i.variant._id,
            quantity: i.quantity,
            discountCents: i.discountCents,
          })),
          shippingAddress,
          shippingCents,
          orderDiscountCents,
          customerNotes,
          internalNotes,
        }),
      });

      navigate(`/orders/${orderRes._id}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredVariants = availableVariants.filter((v) => {
    const term = variantSearch.toLowerCase();
    return (
      v.sku.toLowerCase().includes(term) ||
      v.productName.toLowerCase().includes(term) ||
      v.color.toLowerCase().includes(term) ||
      v.size.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/orders')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Orders
        </button>
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          {submitting ? 'Creating Order...' : 'Confirm & Reserve Stock'}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Customer & Variant Selection */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Selection Card */}
          <div className="bg-white border rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                1. Customer Details
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsNewCustomer(!isNewCustomer);
                  setSelectedCustomer(null);
                }}
                className="text-xs text-indigo-600 hover:underline font-semibold"
              >
                {isNewCustomer ? 'Select Existing Customer' : '+ New Customer'}
              </button>
            </div>

            {!isNewCustomer ? (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search customer by name or phone..."
                    className="w-full pl-9 pr-3 py-1.5 border border-stone-200 rounded-lg text-xs"
                  />
                </div>

                <div className="max-h-36 overflow-y-auto divide-y divide-stone-100 border rounded-lg">
                  {customers
                    .filter(
                      (c) =>
                        c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
                        c.phone.includes(customerSearch)
                    )
                    .map((c) => (
                      <div
                        key={c._id}
                        onClick={() => setSelectedCustomer(c)}
                        className={`p-2.5 text-xs cursor-pointer transition flex items-center justify-between ${
                          selectedCustomer?._id === c._id
                            ? 'bg-indigo-50/70 border-indigo-200 font-semibold'
                            : 'hover:bg-stone-50'
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-stone-900">{c.name}</p>
                          <p className="text-[11px] text-stone-400">
                            {c.phone} | {c.defaultAddress?.city}, {c.defaultAddress?.state}
                          </p>
                        </div>
                        {selectedCustomer?._id === c._id && (
                          <span className="text-xs text-indigo-600 font-bold">Selected</span>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    placeholder="e.g. Radhika Iyer"
                    className="mt-1 w-full px-2.5 py-1.5 border rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="mt-1 w-full px-2.5 py-1.5 border rounded-lg text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-stone-700">Street Address *</label>
                  <input
                    type="text"
                    required
                    value={newCustStreet}
                    onChange={(e) => setNewCustStreet(e.target.value)}
                    placeholder="House/Flat #, Building, Street"
                    className="mt-1 w-full px-2.5 py-1.5 border rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700">City *</label>
                  <input
                    type="text"
                    required
                    value={newCustCity}
                    onChange={(e) => setNewCustCity(e.target.value)}
                    placeholder="Bengaluru"
                    className="mt-1 w-full px-2.5 py-1.5 border rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700">Postal Code *</label>
                  <input
                    type="text"
                    required
                    value={newCustPostal}
                    onChange={(e) => setNewCustPostal(e.target.value)}
                    placeholder="560001"
                    className="mt-1 w-full px-2.5 py-1.5 border rounded-lg text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Variant Selection Card */}
          <div className="bg-white border rounded-xl p-5 shadow-xs space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              2. Select Apparel Variants
            </h2>

            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={variantSearch}
                onChange={(e) => setVariantSearch(e.target.value)}
                placeholder="Search variant by SKU, garment, size, or color..."
                className="w-full pl-9 pr-3 py-1.5 border border-stone-200 rounded-lg text-xs"
              />
            </div>

            <div className="max-h-56 overflow-y-auto divide-y divide-stone-100 border rounded-lg">
              {filteredVariants.slice(0, 20).map((v) => (
                <div
                  key={v._id}
                  className="p-2.5 text-xs flex items-center justify-between hover:bg-stone-50"
                >
                  <div>
                    <span className="font-semibold text-stone-900">{v.productName}</span>{' '}
                    <span className="text-stone-500 font-mono text-[11px]">({v.sku})</span>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      Size: <span className="font-bold text-stone-800">{v.size}</span> | Color:{' '}
                      <span className="font-bold text-stone-800">{v.color}</span> | Available:{' '}
                      <span className="text-emerald-700 font-bold">{v.availableStock}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-stone-900">
                      {formatCents(v.basePriceCents)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAddVariantToOrder(v)}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold text-xs flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Selected Items Table */}
            {orderItems.length > 0 && (
              <div className="pt-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">
                  Order Line Items ({orderItems.length})
                </h3>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-500 text-[10px] uppercase border-b">
                      <tr>
                        <th className="py-2 px-3">Item</th>
                        <th className="py-2 px-3">SKU</th>
                        <th className="py-2 px-3">Price</th>
                        <th className="py-2 px-3 text-center">Qty</th>
                        <th className="py-2 px-3 text-right">Total</th>
                        <th className="py-2 px-3 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {orderItems.map((item, idx) => (
                        <tr key={item.variant._id}>
                          <td className="py-2.5 px-3">
                            <p className="font-semibold text-stone-900">{item.variant.productName}</p>
                            <p className="text-[11px] text-stone-400">
                              {item.variant.size} / {item.variant.color}
                            </p>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-stone-500">
                            {item.variant.sku}
                          </td>
                          <td className="py-2.5 px-3 font-medium">
                            {formatCents(item.variant.basePriceCents)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <div className="inline-flex items-center border rounded">
                              <button
                                type="button"
                                onClick={() => handleUpdateItemQty(idx, item.quantity - 1)}
                                className="px-2 py-0.5 hover:bg-stone-100"
                              >
                                -
                              </button>
                              <span className="px-2 font-bold">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => handleUpdateItemQty(idx, item.quantity + 1)}
                                className="px-2 py-0.5 hover:bg-stone-100"
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-stone-900">
                            {formatCents(item.variant.basePriceCents * item.quantity)}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              className="p-1 text-stone-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Channel, Summary & Submit */}
        <div className="space-y-6">
          {/* Channel Card */}
          <div className="bg-white border rounded-xl p-5 shadow-xs space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              Source Channel
            </h2>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-xs font-semibold text-stone-800 bg-white"
            >
              <option value="instagram">Instagram DM</option>
              <option value="whatsapp">WhatsApp Message</option>
              <option value="website">Brand Website</option>
              <option value="marketplace">Marketplace (Myntra/Nykaa)</option>
              <option value="walk_in">Store Walk-in</option>
              <option value="phone">Phone Order</option>
            </select>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700">Customer Notes</label>
              <textarea
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Special delivery instructions or sizing notes..."
                className="mt-1 w-full px-2.5 py-1.5 border rounded-lg text-xs"
              />
            </div>
          </div>

          {/* Pricing Summary Card */}
          <div className="bg-white border rounded-xl p-5 shadow-xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700 border-b pb-2">
              Payment Summary
            </h2>

            <div className="flex justify-between text-xs text-stone-600">
              <span>Subtotal ({orderItems.length} items)</span>
              <span>{formatCents(subtotalCents)}</span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-600">Shipping Fee (₹)</span>
              <input
                type="number"
                value={shippingFee}
                onChange={(e) => setShippingFee(e.target.value)}
                className="w-20 px-2 py-1 border rounded text-right text-xs"
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-600">Order Discount (₹)</span>
              <input
                type="number"
                value={orderDiscount}
                onChange={(e) => setOrderDiscount(e.target.value)}
                className="w-20 px-2 py-1 border rounded text-right text-xs"
              />
            </div>

            <div className="flex justify-between text-xs text-stone-600">
              <span>Apparel GST (5%)</span>
              <span>{formatCents(taxCents)}</span>
            </div>

            <div className="border-t pt-3 flex justify-between items-baseline font-bold text-stone-900">
              <span className="text-sm">Final Order Total</span>
              <span className="text-lg text-indigo-600">{formatCents(finalTotalCents)}</span>
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || orderItems.length === 0}
              className="w-full mt-4 py-2.5 px-4 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition shadow-sm disabled:opacity-50"
            >
              {submitting ? 'Reserving Stock...' : 'Place Order & Lock Stock'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
