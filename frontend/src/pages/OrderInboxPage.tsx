import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { Order } from '../api/types';
import { formatCents, formatDate } from '../utils/formatters';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import {
  Inbox,
  Plus,
  Search,
  Filter,
  Eye,
  ChevronRight,
  PackageCheck,
  CreditCard,
} from 'lucide-react';

export const OrderInboxPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const [channel, setChannel] = useState(searchParams.get('channel') || '');
  const [fulfillmentStatus, setFulfillmentStatus] = useState(
    searchParams.get('fulfillmentStatus') || ''
  );
  const [paymentStatus, setPaymentStatus] = useState(searchParams.get('paymentStatus') || '');
  const [search, setSearch] = useState('');

  const loadOrders = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (channel) params.append('channel', channel);
    if (fulfillmentStatus) params.append('fulfillmentStatus', fulfillmentStatus);
    if (paymentStatus) params.append('paymentStatus', paymentStatus);
    if (search) params.append('search', search);

    apiRequest(`/orders?${params.toString()}`)
      .then((res) => setOrders(res.orders))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, [channel, fulfillmentStatus, paymentStatus]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadOrders();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">Unified Orders Inbox</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Centralized stream of orders from Instagram DMs, WhatsApp, e-commerce, and walk-ins
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/packing')}
            className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition flex items-center gap-1.5"
          >
            <PackageCheck className="w-3.5 h-3.5 text-stone-500" />
            Packing Queue
          </button>
          <button
            onClick={() => navigate('/orders/new')}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Order
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border rounded-xl p-3 flex flex-wrap gap-2.5 items-center justify-between shadow-xs">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order #, customer name, or phone..."
            className="w-full pl-9 pr-3 py-1.5 border border-stone-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {/* Channel Filter */}
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="px-2.5 py-1.5 border border-stone-200 rounded-lg text-xs text-stone-700 focus:outline-none bg-white"
          >
            <option value="">All Channels</option>
            <option value="instagram">Instagram</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="website">Website</option>
            <option value="marketplace">Marketplace</option>
            <option value="walk_in">Walk-in</option>
          </select>

          {/* Fulfillment Status */}
          <select
            value={fulfillmentStatus}
            onChange={(e) => setFulfillmentStatus(e.target.value)}
            className="px-2.5 py-1.5 border border-stone-200 rounded-lg text-xs text-stone-700 focus:outline-none bg-white"
          >
            <option value="">All Fulfillment</option>
            <option value="unfulfilled">Unfulfilled</option>
            <option value="packing">Packing</option>
            <option value="ready_to_ship">Ready to Ship</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
            <option value="returned">Returned</option>
          </select>

          {/* Payment Status */}
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="px-2.5 py-1.5 border border-stone-200 rounded-lg text-xs text-stone-700 focus:outline-none bg-white"
          >
            <option value="">All Payment</option>
            <option value="pending">Pending Payment</option>
            <option value="partial">Partial Payment</option>
            <option value="paid">Fully Paid</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-xs text-stone-500">Loading orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          title="No Orders Match Your Criteria"
          description="Try clearing search filters or create a new order."
          actionText="Create Order"
          onAction={() => navigate('/orders/new')}
        />
      ) : (
        <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
                <tr>
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Channel</th>
                  <th className="py-3 px-4">Items / SKUs</th>
                  <th className="py-3 px-4">Fulfillment</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  <th className="py-3 px-4 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {orders.map((ord) => (
                  <tr
                    key={ord._id}
                    onClick={() => navigate(`/orders/${ord._id}`)}
                    className="hover:bg-stone-50/60 cursor-pointer transition"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-indigo-600">
                      {ord.orderNumber}
                    </td>
                    <td className="py-3 px-4 text-stone-500">{formatDate(ord.orderDate)}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-stone-900">
                        {ord.shippingAddress?.fullName}
                      </div>
                      <div className="text-[11px] text-stone-400">{ord.shippingAddress?.phone}</div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={ord.channel} type="channel" />
                    </td>
                    <td className="py-3 px-4 text-stone-600">
                      <span className="font-semibold text-stone-900">{ord.items.length}</span>{' '}
                      item{ord.items.length > 1 ? 's' : ''} (
                      {ord.items.map((i) => `${i.size}/${i.color}`).slice(0, 2).join(', ')}
                      {ord.items.length > 2 ? '...' : ''})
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
                      {ord.outstandingBalanceCents > 0 ? (
                        <span className="font-semibold text-amber-700">
                          {formatCents(ord.outstandingBalanceCents)}
                        </span>
                      ) : (
                        <span className="text-emerald-600 font-semibold text-[11px]">Paid</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <ChevronRight className="w-4 h-4 text-stone-400 inline" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
