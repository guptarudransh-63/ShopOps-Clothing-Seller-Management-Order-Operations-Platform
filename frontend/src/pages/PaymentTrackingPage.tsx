import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { PaymentRecord } from '../api/types';
import { formatCents, formatDateTime } from '../utils/formatters';
import { CreditCard, Search, Filter, ArrowUpRight, CheckCircle2 } from 'lucide-react';

export const PaymentTrackingPage: React.FC = () => {
  const navigate = useNavigate();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState('');

  const loadPayments = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (method) params.append('method', method);

    apiRequest(`/payments?${params.toString()}`)
      .then((res) => setPayments(res.payments))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPayments();
  }, [method]);

  const totalCollectedCents = payments
    .filter((p) => p.status === 'successful')
    .reduce((sum, p) => sum + p.amountCents, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">Payment Ledger & Collections</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Audit trail of verified payments from UPI, Bank Transfers, Cards, and Cash on Delivery
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
          <span className="text-[10px] uppercase font-bold text-emerald-600 block">Total In Flow</span>
          <span className="text-lg font-black text-emerald-800">{formatCents(totalCollectedCents)}</span>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white border rounded-xl p-3 flex items-center justify-between shadow-xs">
        <span className="text-xs font-semibold text-stone-500">
          Showing {payments.length} verified transactions
        </span>

        <select
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          className="px-3 py-1.5 border border-stone-200 rounded-lg text-xs bg-white text-stone-700"
        >
          <option value="">All Payment Methods</option>
          <option value="upi">UPI (GPay / PhonePe / Paytm)</option>
          <option value="bank_transfer">Bank Transfer (NEFT/IMPS)</option>
          <option value="card">Card / Gateway</option>
          <option value="cash">Cash</option>
          <option value="cod">Cash on Delivery</option>
        </select>
      </div>

      {/* Payments Table */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-xs text-stone-500">Loading payment ledger...</p>
        </div>
      ) : payments.length === 0 ? (
        <div className="p-12 text-center bg-white border border-dashed rounded-xl">
          <CreditCard className="w-8 h-8 text-stone-400 mx-auto mb-2" />
          <p className="text-xs font-semibold text-stone-700">No payment records found</p>
        </div>
      ) : (
        <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
              <tr>
                <th className="py-3 px-4">Payment Date</th>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Transaction Ref</th>
                <th className="py-3 px-4 text-right font-bold text-stone-900">Amount</th>
                <th className="py-3 px-4">Recorded By</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {payments.map((p) => (
                <tr key={p._id} className="hover:bg-stone-50/50">
                  <td className="py-3 px-4 text-stone-500 font-mono text-[11px]">
                    {formatDateTime(p.paymentDate)}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-600">
                    {p.orderId?.orderNumber || '-'}
                  </td>
                  <td className="py-3 px-4 uppercase font-bold text-stone-700 text-[10px]">
                    {p.paymentMethod}
                  </td>
                  <td className="py-3 px-4 font-mono text-stone-600 text-[11px]">
                    {p.referenceNumber || '-'}
                  </td>
                  <td className="py-3 px-4 text-right font-black text-emerald-700 text-xs">
                    {formatCents(p.amountCents)}
                  </td>
                  <td className="py-3 px-4 text-stone-500">{p.recordedBy?.name || 'Staff'}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="w-3 h-3" /> Successful
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {p.orderId?._id && (
                      <button
                        onClick={() => navigate(`/orders/${p.orderId._id}`)}
                        className="px-2.5 py-1 text-xs font-semibold rounded bg-stone-100 hover:bg-stone-200 text-stone-700"
                      >
                        Order
                      </button>
                    )}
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
