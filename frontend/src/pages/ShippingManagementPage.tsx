import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { ShipmentRecord } from '../api/types';
import { formatCents, formatDate } from '../utils/formatters';
import { Truck, Search, Filter, CheckCircle2, AlertOctagon, RotateCcw } from 'lucide-react';

export const ShippingManagementPage: React.FC = () => {
  const [shipments, setShipments] = useState<ShipmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');

  const loadShipments = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (search) params.append('search', search);

    apiRequest(`/shipping?${params.toString()}`)
      .then((res) => setShipments(res.shipments))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadShipments();
  }, [status]);

  const handleUpdateStatus = async (shipmentId: string, newStatus: string) => {
    try {
      await apiRequest(`/shipping/${shipmentId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      loadShipments();
    } catch (e: any) {
      alert('Error updating shipment: ' + e.message);
    }
  };

  const getStatusBadge = (s: string) => {
    switch (s) {
      case 'delivered':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'in_transit':
      case 'out_for_delivery':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'rto':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'failed':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-stone-50 text-stone-700 border-stone-200';
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-stone-900 tracking-tight">Shipping & Courier Dispatch</h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Track parcels, courier partnerships, tracking numbers, and delivery confirmation
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border rounded-xl p-3 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-xs">
        <div className="relative flex-1 w-full sm:w-auto">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by tracking number or courier partner..."
            className="w-full pl-9 pr-3 py-1.5 border border-stone-200 rounded-lg text-xs"
          />
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-1.5 border border-stone-200 rounded-lg text-xs bg-white text-stone-700"
        >
          <option value="">All Shipment Statuses</option>
          <option value="created">Created / Manifested</option>
          <option value="in_transit">In Transit</option>
          <option value="out_for_delivery">Out for Delivery</option>
          <option value="delivered">Delivered</option>
          <option value="rto">Return to Origin (RTO)</option>
          <option value="failed">Delivery Failed</option>
        </select>
      </div>

      {/* Shipments Table */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-xs text-stone-500">Loading shipments...</p>
        </div>
      ) : shipments.length === 0 ? (
        <div className="p-12 text-center bg-white border border-dashed rounded-xl">
          <Truck className="w-8 h-8 text-stone-400 mx-auto mb-2" />
          <p className="text-xs font-semibold text-stone-700">No shipments found</p>
        </div>
      ) : (
        <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
              <tr>
                <th className="py-3 px-4">Tracking #</th>
                <th className="py-3 px-4">Courier Partner</th>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Recipient</th>
                <th className="py-3 px-4">Dispatched</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {shipments.map((ship) => (
                <tr key={ship._id} className="hover:bg-stone-50/50">
                  <td className="py-3 px-4 font-mono font-bold text-indigo-600 text-xs">
                    {ship.trackingNumber}
                  </td>
                  <td className="py-3 px-4 font-semibold text-stone-900">{ship.courierName}</td>
                  <td className="py-3 px-4 font-mono text-stone-700">
                    {ship.orderId?.orderNumber || '-'}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-stone-900">
                      {ship.orderId?.shippingAddress?.fullName}
                    </p>
                    <p className="text-[11px] text-stone-400">
                      {ship.orderId?.shippingAddress?.city}, {ship.orderId?.shippingAddress?.state}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-stone-500">{formatDate(ship.dispatchDate)}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getStatusBadge(
                        ship.status
                      )}`}
                    >
                      {ship.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <select
                      value={ship.status}
                      onChange={(e) => handleUpdateStatus(ship._id, e.target.value)}
                      className="px-2 py-1 border rounded text-[11px] font-semibold bg-white text-stone-700"
                    >
                      <option value="created">Created</option>
                      <option value="in_transit">In Transit</option>
                      <option value="out_for_delivery">Out for Delivery</option>
                      <option value="delivered">Delivered</option>
                      <option value="rto">RTO</option>
                      <option value="failed">Failed</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
