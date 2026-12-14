import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { formatCents, formatDate } from '../utils/formatters';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  ShoppingBag,
  Clock,
  Package,
  Truck,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  RotateCcw,
  TrendingUp,
  DollarSign,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/reports/dashboard')
      .then(setData)
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-3 text-xs font-medium text-stone-500">Calculating live store metrics...</p>
      </div>
    );
  }

  if (!data) return null;

  const { overview, financials, bestSellers, channelBreakdown, recentOrders } = data;

  const CHANNEL_COLORS: Record<string, string> = {
    instagram: '#ec4899',
    whatsapp: '#10b981',
    website: '#6366f1',
    marketplace: '#8b5cf6',
    walk_in: '#64748b',
  };

  const channelChartData = (channelBreakdown || []).map((c: any) => ({
    name: c._id.toUpperCase(),
    value: c.orderCount,
    revenue: c.revenueCents,
    color: CHANNEL_COLORS[c._id.toLowerCase()] || '#94a3b8',
  }));

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">Operations Command Center</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Real-time status of orders, variant stock reservations, and payment collections
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/orders/new')}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition shadow-sm flex items-center gap-1.5"
          >
            <span>+ Quick Order</span>
          </button>
        </div>
      </div>

      {/* Critical Fulfillment Pipeline */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          title="Orders Today"
          value={overview.ordersTodayCount}
          subtitle="Received today"
          icon={ShoppingBag}
          onClick={() => navigate('/orders')}
        />
        <StatCard
          title="To Pack"
          value={overview.ordersToPack}
          subtitle="Packing queue"
          icon={Package}
          variant={overview.ordersToPack > 0 ? 'highlight' : 'default'}
          onClick={() => navigate('/packing')}
        />
        <StatCard
          title="Ready to Ship"
          value={overview.ordersReadyToShip}
          subtitle="Awaiting courier pickup"
          icon={Truck}
          onClick={() => navigate('/shipping')}
        />
        <StatCard
          title="In Transit"
          value={overview.ordersInTransit}
          subtitle="With courier"
          icon={Truck}
          onClick={() => navigate('/shipping')}
        />
        <StatCard
          title="Delivered"
          value={overview.ordersDelivered}
          subtitle="Successfully fulfilled"
          icon={CheckCircle2}
          onClick={() => navigate('/orders?fulfillmentStatus=delivered')}
        />
        <StatCard
          title="Low Stock"
          value={overview.lowStockVariantsCount}
          subtitle="Variants under threshold"
          icon={AlertTriangle}
          variant={overview.lowStockVariantsCount > 0 ? 'alert' : 'default'}
          onClick={() => navigate('/inventory/variants?lowStock=true')}
        />
      </div>

      {/* Financial Health & Outstanding Balances */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="bg-white border rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
            Confirmed Gross Sales
          </span>
          <span className="text-xl font-black text-stone-900 mt-1 block">
            {formatCents(financials.totalOrderValueCents)}
          </span>
          <span className="text-[11px] text-stone-500 mt-1 block">
            {financials.confirmedSalesCount} total non-cancelled orders
          </span>
        </div>

        <div className="bg-white border rounded-xl p-4 shadow-xs border-emerald-200 bg-emerald-50/20">
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">
            Collected Cash / Payments
          </span>
          <span className="text-xl font-black text-emerald-800 mt-1 block">
            {formatCents(financials.collectedPaymentsCents)}
          </span>
          <span className="text-[11px] text-emerald-600 mt-1 block">Reconciled in payment ledger</span>
        </div>

        <div className="bg-white border rounded-xl p-4 shadow-xs border-amber-200 bg-amber-50/20">
          <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block">
            Outstanding Customer Balance
          </span>
          <span className="text-xl font-black text-amber-800 mt-1 block">
            {formatCents(financials.outstandingBalanceCents)}
          </span>
          <span className="text-[11px] text-amber-600 mt-1 block">
            {overview.pendingPaymentCount} orders pending full payment
          </span>
        </div>

        <div className="bg-white border rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
            Processed Refunds
          </span>
          <span className="text-xl font-black text-rose-700 mt-1 block">
            {formatCents(financials.totalRefundsCents)}
          </span>
          <span className="text-[11px] text-stone-500 mt-1 block">
            Net Sales: {formatCents(financials.netSalesCents)}
          </span>
        </div>
      </div>

      {/* Charts & Channel Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales by Channel */}
        <div className="bg-white border rounded-xl p-5 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700 mb-4">
            Orders by Sales Channel
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={channelChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {channelChartData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any, name: any, item: any) => [
                    `${val} orders (${formatCents(item.payload.revenue)})`,
                    item.payload.name,
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 justify-center mt-2">
            {channelChartData.map((c: any) => (
              <span
                key={c.name}
                className="inline-flex items-center gap-1.5 text-[11px] text-stone-600 px-2 py-0.5 rounded-full bg-stone-50 border"
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                {c.name}: {c.value}
              </span>
            ))}
          </div>
        </div>

        {/* Top Selling Products / Variants */}
        <div className="lg:col-span-2 bg-white border rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              Top Selling Clothing Variants
            </h2>
            <button
              onClick={() => navigate('/products')}
              className="text-xs text-indigo-600 hover:underline flex items-center gap-1"
            >
              Catalog <ExternalLink className="w-3 h-3" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-y">
                <tr>
                  <th className="py-2 px-3">Product Name</th>
                  <th className="py-2 px-3">SKU</th>
                  <th className="py-2 px-3">Size / Color</th>
                  <th className="py-2 px-3 text-right">Units Sold</th>
                  <th className="py-2 px-3 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {(bestSellers || []).map((item: any) => (
                  <tr key={item._id} className="hover:bg-stone-50/50">
                    <td className="py-2.5 px-3 font-semibold text-stone-900">{item.productName}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-stone-500">{item._id}</td>
                    <td className="py-2.5 px-3 text-stone-600">
                      {item.size} / {item.color}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-stone-900">{item.unitsSold}</td>
                    <td className="py-2.5 px-3 text-right font-medium text-emerald-700">
                      {formatCents(item.revenueCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Orders Stream */}
      <div className="bg-white border rounded-xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
            Recent Customer Orders
          </h2>
          <button
            onClick={() => navigate('/orders')}
            className="text-xs text-indigo-600 hover:underline flex items-center gap-1 font-semibold"
          >
            View All Orders ({financials.confirmedSalesCount}) <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-y">
              <tr>
                <th className="py-2.5 px-3">Order #</th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Channel</th>
                <th className="py-2.5 px-3">Fulfillment</th>
                <th className="py-2.5 px-3">Payment</th>
                <th className="py-2.5 px-3 text-right">Total</th>
                <th className="py-2.5 px-3 text-right">Balance Due</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(recentOrders || []).map((ord: any) => (
                <tr key={ord._id} className="hover:bg-stone-50/50 transition">
                  <td className="py-3 px-3 font-bold text-indigo-600 font-mono">{ord.orderNumber}</td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-stone-900">{ord.shippingAddress?.fullName}</div>
                    <div className="text-[11px] text-stone-400">{ord.shippingAddress?.phone}</div>
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={ord.channel} type="channel" />
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={ord.fulfillmentStatus} type="fulfillment" />
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={ord.paymentStatus} type="payment" />
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-stone-900">
                    {formatCents(ord.totalCents)}
                  </td>
                  <td className="py-3 px-3 text-right font-medium text-amber-700">
                    {formatCents(ord.outstandingBalanceCents)}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => navigate(`/orders/${ord._id}`)}
                      className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 transition"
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
    </div>
  );
};
