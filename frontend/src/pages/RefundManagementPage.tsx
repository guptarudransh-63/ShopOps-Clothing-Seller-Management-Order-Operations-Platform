import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { formatCents, formatDate, formatDateTime } from '../utils/formatters';
import { RotateCcw, ShieldCheck, Search } from 'lucide-react';

export const RefundManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const [refunds, setRefunds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // In our system, payments API and orders give refunds
    apiRequest('/reports/dashboard')
      .then((data) => {
        // Collect refunds
        apiRequest('/orders?limit=100').then(async (res) => {
          const allRefunds: any[] = [];
          for (const ord of res.orders.slice(0, 20)) {
            if (ord.totalRefundedCents > 0) {
              const pData = await apiRequest(`/payments/order/${ord._id}`);
              (pData.refunds || []).forEach((r: any) => {
                allRefunds.push({
                  ...r,
                  orderNumber: ord.orderNumber,
                });
              });
            }
          }
          setRefunds(allRefunds);
        });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const totalRefundedCents = refunds.reduce((sum, r) => sum + r.amountCents, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">Refund Audit Ledger</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Role-authorized refund transactions linked to orders, return inspections, and cancellations
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-right">
          <span className="text-[10px] uppercase font-bold text-rose-600 block">Total Out Flow</span>
          <span className="text-lg font-black text-rose-800">{formatCents(totalRefundedCents)}</span>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-xs text-stone-500">Loading refund records...</p>
        </div>
      ) : refunds.length === 0 ? (
        <div className="p-12 text-center bg-white border border-dashed rounded-xl">
          <RotateCcw className="w-8 h-8 text-stone-400 mx-auto mb-2" />
          <p className="text-xs font-semibold text-stone-700">No refunds recorded</p>
          <p className="text-[11px] text-stone-400 mt-1">
            Refunds can be authorized from an order detail page or when resolving return requests.
          </p>
        </div>
      ) : (
        <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
              <tr>
                <th className="py-3 px-4">Processed Date</th>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4 text-right font-bold">Refund Amount</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Approved By</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {refunds.map((r) => (
                <tr key={r._id} className="hover:bg-stone-50/50">
                  <td className="py-3 px-4 font-mono text-stone-500 text-[11px]">
                    {formatDateTime(r.processedAt)}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-600">
                    {r.orderNumber}
                  </td>
                  <td className="py-3 px-4 text-right font-black text-rose-700 text-xs">
                    -{formatCents(r.amountCents)}
                  </td>
                  <td className="py-3 px-4 text-stone-700">{r.reason}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 font-semibold text-stone-800">
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                      {r.approvedBy?.name || 'Owner'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-50 text-rose-700 border border-rose-200">
                      Settled
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => navigate(`/orders/${r.orderId}`)}
                      className="px-2.5 py-1 text-xs font-semibold rounded bg-stone-100 hover:bg-stone-200 text-stone-700"
                    >
                      View Order
                    </button>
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
