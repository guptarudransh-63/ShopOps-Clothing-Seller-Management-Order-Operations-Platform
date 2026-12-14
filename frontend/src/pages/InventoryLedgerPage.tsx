import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { InventoryLedgerRecord } from '../api/types';
import { formatDateTime } from '../utils/formatters';
import { History, Filter, Search, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

export const InventoryLedgerPage: React.FC = () => {
  const [ledger, setLedger] = useState<InventoryLedgerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [search, setSearch] = useState('');

  const loadLedger = () => {
    setLoading(true);
    apiRequest('/inventory/ledger?limit=100')
      .then(setLedger)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLedger();
  }, []);

  const getMovementBadge = (type: string) => {
    switch (type) {
      case 'order_reservation':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'reservation_release':
        return 'bg-stone-50 text-stone-700 border-stone-200';
      case 'order_fulfillment':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'return_restock':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'damaged':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'receipt':
        return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'initial':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default:
        return 'bg-stone-50 text-stone-600 border-stone-200';
    }
  };

  const filtered = ledger.filter((l) => {
    if (filterType && l.movementType !== filterType) return false;
    if (search) {
      const term = search.toLowerCase();
      const sku = (l.variantId?.sku || '').toLowerCase();
      const reason = (l.reason || '').toLowerCase();
      return sku.includes(term) || reason.includes(term);
    }
    return true;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-stone-900 tracking-tight">Auditable Inventory Ledger</h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Immutable event log of all variant reservations, stock receipts, fulfillments, and restocks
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
            placeholder="Search by SKU or audit reason..."
            className="w-full pl-9 pr-3 py-1.5 border border-stone-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-3 py-1.5 border border-stone-200 rounded-lg text-xs text-stone-700 focus:outline-none bg-white"
        >
          <option value="">All Movement Types</option>
          <option value="order_reservation">Order Reservation</option>
          <option value="order_fulfillment">Order Fulfillment</option>
          <option value="reservation_release">Reservation Release</option>
          <option value="return_restock">Return Restock</option>
          <option value="receipt">Stock Receipt</option>
          <option value="adjustment">Manual Adjustment</option>
          <option value="damaged">Damaged / Quarantine</option>
          <option value="initial">Initial Entry</option>
        </select>
      </div>

      {/* Ledger Table */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-xs text-stone-500">Loading inventory ledger...</p>
        </div>
      ) : (
        <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Variant SKU</th>
                  <th className="py-3 px-4">Movement Type</th>
                  <th className="py-3 px-4 text-center">Qty Change</th>
                  <th className="py-3 px-4 text-center">Previous On-Hand</th>
                  <th className="py-3 px-4 text-center font-bold">New On-Hand</th>
                  <th className="py-3 px-4">Reason / Reference</th>
                  <th className="py-3 px-4">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((item) => (
                  <tr key={item._id} className="hover:bg-stone-50/50">
                    <td className="py-3 px-4 text-stone-500 font-mono text-[11px]">
                      {formatDateTime(item.createdAt)}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-stone-900 text-[11px]">
                      {item.variantId?.sku || 'Unknown'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getMovementBadge(
                          item.movementType
                        )}`}
                      >
                        {item.movementType.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold">
                      {item.quantityChange > 0 ? (
                        <span className="text-emerald-600 inline-flex items-center gap-0.5">
                          <ArrowUpRight className="w-3 h-3" /> +{item.quantityChange}
                        </span>
                      ) : item.quantityChange < 0 ? (
                        <span className="text-rose-600 inline-flex items-center gap-0.5">
                          <ArrowDownLeft className="w-3 h-3" /> {item.quantityChange}
                        </span>
                      ) : (
                        <span className="text-stone-400">0</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center text-stone-500">{item.previousOnHand}</td>
                    <td className="py-3 px-4 text-center font-bold text-stone-900">{item.newOnHand}</td>
                    <td className="py-3 px-4 text-stone-600 max-w-xs truncate" title={item.reason}>
                      {item.reason}
                    </td>
                    <td className="py-3 px-4 text-stone-500 text-[11px]">
                      {item.actorId?.name || 'System Automated'}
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
