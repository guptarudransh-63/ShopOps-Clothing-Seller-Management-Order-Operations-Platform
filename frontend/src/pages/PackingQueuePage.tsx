import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { Order } from '../api/types';
import { formatDateTime } from '../utils/formatters';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { PackageCheck, Layers, Printer, ArrowRight, Check } from 'lucide-react';

export const PackingQueuePage: React.FC = () => {
  const navigate = useNavigate();
  const [queue, setQueue] = useState<Order[]>([]);
  const [pickingList, setPickingList] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'queue' | 'picking'>('queue');
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      apiRequest('/orders/queue/packing'),
      apiRequest('/orders/picking-list'),
    ])
      .then(([q, p]) => {
        setQueue(q);
        setPickingList(p);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePrintSlip = async (orderId: string) => {
    try {
      const blob = await apiRequest(`/orders/${orderId}/packing-slip`);
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (e: any) {
      alert('Error printing slip: ' + e.message);
    }
  };

  const handleAdvanceStatus = async (orderId: string, nextStatus: string) => {
    try {
      await apiRequest(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      loadData();
    } catch (e: any) {
      alert('Status error: ' + e.message);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">Fulfillment & Packing Operations</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Real-time queue of clothing orders to inspect, box, label, and prepare for courier pickup
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-stone-200/70 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('queue')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'queue'
                ? 'bg-white text-stone-900 shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Packing Queue ({queue.length})
          </button>
          <button
            onClick={() => setActiveTab('picking')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'picking'
                ? 'bg-white text-stone-900 shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Warehouse Picking List ({pickingList.length} SKUs)
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-xs text-stone-500">Loading packing queue...</p>
        </div>
      ) : activeTab === 'queue' ? (
        queue.length === 0 ? (
          <EmptyState
            title="All Orders Packed!"
            description="There are no pending orders awaiting packing right now."
            actionText="Check Orders Inbox"
            onAction={() => navigate('/orders')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {queue.map((ord) => (
              <div
                key={ord._id}
                className="bg-white border rounded-xl p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-300 transition"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-indigo-600 text-sm">
                      {ord.orderNumber}
                    </span>
                    <StatusBadge status={ord.channel} type="channel" />
                  </div>
                  <div className="mt-2">
                    <p className="font-semibold text-stone-900 text-xs">
                      {ord.shippingAddress?.fullName}
                    </p>
                    <p className="text-[11px] text-stone-400">
                      {ord.shippingAddress?.city}, {ord.shippingAddress?.state}
                    </p>
                  </div>

                  {/* Items to pack checklist */}
                  <div className="mt-3 pt-3 border-t border-stone-100 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                      Garments to Pack:
                    </span>
                    <div className="space-y-1.5">
                      {ord.items.map((item) => (
                        <div
                          key={item._id}
                          className="flex items-center justify-between text-xs p-2 rounded-lg bg-stone-50 border border-stone-100"
                        >
                          <div>
                            <p className="font-semibold text-stone-800">{item.productName}</p>
                            <p className="text-[11px] text-stone-500 font-mono">
                              {item.sku} | {item.size} / {item.color}
                            </p>
                          </div>
                          <span className="font-bold text-stone-900 px-2 py-0.5 rounded bg-white border">
                            x{item.quantity}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t flex items-center justify-between gap-2">
                  <button
                    onClick={() => handlePrintSlip(ord._id)}
                    className="p-2 rounded-lg border text-stone-600 hover:bg-stone-50 text-xs font-semibold flex items-center gap-1.5"
                    title="Print Packing Slip"
                  >
                    <Printer className="w-3.5 h-3.5" /> Slip
                  </button>

                  <div className="flex items-center gap-1.5">
                    {ord.fulfillmentStatus === 'unfulfilled' ? (
                      <button
                        onClick={() => handleAdvanceStatus(ord._id, 'packing')}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition"
                      >
                        Start Packing
                      </button>
                    ) : (
                      <button
                        onClick={() => handleAdvanceStatus(ord._id, 'ready_to_ship')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Packed & Ready
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Warehouse Picking List Tab */
        <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-3 border-b border-stone-100 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                Bulk Picking List
              </h2>
              <p className="text-[11px] text-stone-400">
                Aggregated quantities needed across all unfulfilled and packing orders
              </p>
            </div>
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-stone-700 hover:bg-stone-50 flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" /> Print Picking Sheet
            </button>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
              <tr>
                <th className="py-2.5 px-4">Variant SKU</th>
                <th className="py-2.5 px-4">Garment</th>
                <th className="py-2.5 px-4">Size</th>
                <th className="py-2.5 px-4">Color</th>
                <th className="py-2.5 px-4 text-center font-bold text-stone-900">Total Units to Pick</th>
                <th className="py-2.5 px-4">Associated Order Numbers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {pickingList.map((item) => (
                <tr key={item.sku} className="hover:bg-stone-50/50">
                  <td className="py-3 px-4 font-mono font-bold text-stone-900 text-[11px]">{item.sku}</td>
                  <td className="py-3 px-4 font-semibold text-stone-900">{item.productName}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-stone-100 font-bold text-stone-700">
                      {item.size}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-stone-600">{item.color}</td>
                  <td className="py-3 px-4 text-center">
                    <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-black text-xs">
                      {item.quantityNeeded} units
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-stone-500">
                    {item.orderNumbers.join(', ')}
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
