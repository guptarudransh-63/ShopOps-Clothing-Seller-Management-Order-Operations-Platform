import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { formatCents, formatDate } from '../utils/formatters';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  ArrowLeft,
  User,
  ShoppingBag,
  RotateCcw,
  CreditCard,
  Shirt,
  Calendar,
  MapPin,
  Phone,
  Mail,
} from 'lucide-react';

export const CustomerProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    apiRequest(`/customers/${id}`)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="mt-3 text-xs text-stone-500">Loading customer profile...</p>
      </div>
    );
  }

  if (!data) return null;

  const { customer, orders, returns, metrics, favoriteProducts } = data;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/customers')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Customers
        </button>
        <button
          onClick={() => navigate('/orders/new')}
          className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-sm"
        >
          + New Order for Customer
        </button>
      </div>

      {/* Customer Hero Card */}
      <div className="bg-white border rounded-xl p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white font-black text-xl flex items-center justify-center shadow-md">
            {customer.name.slice(0, 1)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-stone-900">{customer.name}</h1>
              {metrics.isRepeatBuyer && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px] uppercase tracking-wider">
                  Repeat Buyer
                </span>
              )}
              <StatusBadge status={customer.preferredChannel} type="channel" />
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-stone-500">
              <span className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-stone-400" /> {customer.phone}
              </span>
              {customer.email && (
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-stone-400" /> {customer.email}
                </span>
              )}
              {customer.defaultAddress?.city && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-stone-400" /> {customer.defaultAddress.city},{' '}
                  {customer.defaultAddress.state}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
            Total Orders
          </span>
          <span className="text-xl font-black text-stone-900 mt-1 block">{metrics.totalOrders}</span>
          <span className="text-[11px] text-stone-500 mt-1 block">Purchase frequency</span>
        </div>

        <div className="bg-white border rounded-xl p-4 shadow-xs border-emerald-200 bg-emerald-50/20">
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">
            Lifetime Value (LTV)
          </span>
          <span className="text-xl font-black text-emerald-800 mt-1 block">
            {formatCents(metrics.totalSpentCents)}
          </span>
          <span className="text-[11px] text-emerald-600 mt-1 block">Total cash received</span>
        </div>

        <div className="bg-white border rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
            Average Order Value (AOV)
          </span>
          <span className="text-xl font-black text-stone-900 mt-1 block">
            {formatCents(metrics.averageOrderValueCents)}
          </span>
          <span className="text-[11px] text-stone-500 mt-1 block">Per placed order</span>
        </div>

        <div className="bg-white border rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
            Returns / Exchanges
          </span>
          <span className="text-xl font-black text-stone-900 mt-1 block">
            {metrics.returnCount}
          </span>
          <span className="text-[11px] text-stone-500 mt-1 block">
            Refunds: {formatCents(metrics.totalRefundsCents)}
          </span>
        </div>
      </div>

      {/* Frequently Purchased Garments */}
      {favoriteProducts.length > 0 && (
        <div className="bg-white border rounded-xl p-5 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700 mb-3">
            Frequently Purchased Apparel
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {favoriteProducts.map((p: any) => (
              <div key={p.sku} className="p-3 rounded-lg bg-stone-50 border flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white border text-indigo-600">
                  <Shirt className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-stone-900 text-xs">{p.name}</p>
                  <p className="text-[11px] text-stone-500">
                    SKU: {p.sku} | <span className="font-bold text-indigo-700">{p.count} units</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full Customer Order History */}
      <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
            Order History ({orders.length})
          </h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
            <tr>
              <th className="py-2.5 px-4">Order #</th>
              <th className="py-2.5 px-4">Date</th>
              <th className="py-2.5 px-4">Channel</th>
              <th className="py-2.5 px-4">Items</th>
              <th className="py-2.5 px-4">Fulfillment</th>
              <th className="py-2.5 px-4">Payment</th>
              <th className="py-2.5 px-4 text-right">Total</th>
              <th className="py-2.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {orders.map((ord: any) => (
              <tr key={ord._id} className="hover:bg-stone-50/50">
                <td className="py-3 px-4 font-mono font-bold text-indigo-600">{ord.orderNumber}</td>
                <td className="py-3 px-4 text-stone-500">{formatDate(ord.orderDate)}</td>
                <td className="py-3 px-4">
                  <StatusBadge status={ord.channel} type="channel" />
                </td>
                <td className="py-3 px-4 text-stone-700">
                  {ord.items.map((i: any) => `${i.productName} (${i.size}/${i.color})`).join(', ')}
                </td>
                <td className="py-3 px-4">
                  <StatusBadge status={ord.fulfillmentStatus} type="fulfillment" />
                </td>
                <td className="py-3 px-4">
                  <StatusBadge status={ord.paymentStatus} type="payment" />
                </td>
                <td className="py-3 px-4 text-right font-bold text-stone-900">
                  {formatCents(ord.totalCents)}
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={() => navigate(`/orders/${ord._id}`)}
                    className="px-2 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
