import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { formatCents } from '../utils/formatters';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { BarChart3, TrendingUp, Layers, DollarSign, Users } from 'lucide-react';

export const AnalyticsPage: React.FC = () => {
  const [salesData, setSalesData] = useState<any>(null);
  const [valuationData, setValuationData] = useState<any>(null);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest('/reports/sales?days=30'),
      apiRequest('/reports/valuation'),
      apiRequest('/reports/dashboard'),
    ])
      .then(([s, v, d]) => {
        setSalesData(s);
        setValuationData(v);
        setDashboardData(d);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="mt-3 text-xs text-stone-500">Aggregating store analytics...</p>
      </div>
    );
  }

  const timelineData = (salesData?.dailyTimeline || []).map((t: any) => ({
    date: t._id,
    revenue: t.revenueCents / 100,
    orders: t.orders,
  }));

  const sizeColorData = (salesData?.sizeColorBreakdown || []).map((b: any) => ({
    name: `${b._id.size} / ${b._id.color}`,
    units: b.units,
    revenue: b.revenueCents / 100,
  }));

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-stone-900 tracking-tight">Analytics & Business Intelligence</h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Sales performance trends, size/color variant velocity, and inventory valuation
        </p>
      </div>

      {/* KPI Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="bg-white border rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
            Inventory Cost Valuation
          </span>
          <span className="text-xl font-black text-stone-900 mt-1 block">
            {formatCents(valuationData?.totalCostValuationCents)}
          </span>
          <span className="text-[11px] text-stone-500 mt-1 block">
            {valuationData?.totalUnitsOnHand} physical units on hand
          </span>
        </div>

        <div className="bg-white border rounded-xl p-4 shadow-xs border-indigo-200 bg-indigo-50/20">
          <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider block">
            Inventory Retail Valuation
          </span>
          <span className="text-xl font-black text-indigo-900 mt-1 block">
            {formatCents(valuationData?.totalRetailValuationCents)}
          </span>
          <span className="text-[11px] text-indigo-600 mt-1 block">
            Potential gross sales value
          </span>
        </div>

        <div className="bg-white border rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
            Repeat Customer Rate
          </span>
          <span className="text-xl font-black text-stone-900 mt-1 block">
            {dashboardData?.repeatCustomerRate || 0}%
          </span>
          <span className="text-[11px] text-stone-500 mt-1 block">
            {dashboardData?.repeatCustomerCount} repeat of {dashboardData?.customerCount} buyers
          </span>
        </div>

        <div className="bg-white border rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
            Reserved for Orders
          </span>
          <span className="text-xl font-black text-amber-700 mt-1 block">
            {valuationData?.totalUnitsReserved} units
          </span>
          <span className="text-[11px] text-stone-500 mt-1 block">
            Locked in unfulfilled orders
          </span>
        </div>
      </div>

      {/* Daily Sales Area Chart */}
      <div className="bg-white border rounded-xl p-5 shadow-xs">
        <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700 mb-4">
          30-Day Daily Sales Revenue Trend (₹)
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timelineData}>
              <defs>
                <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(val) => `₹${val}`} />
              <Tooltip formatter={(val: any) => [`₹${val.toFixed(2)}`, 'Revenue']} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#6366f1"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorRev)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Variant Size & Color Velocity */}
      <div className="bg-white border rounded-xl p-5 shadow-xs">
        <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700 mb-4">
          Top Performing Size & Color Combinations
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sizeColorData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={120} />
              <Tooltip formatter={(val: any) => [`${val} units sold`, 'Volume']} />
              <Bar dataKey="units" fill="#4f46e5" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
