import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { ReturnRequestRecord } from '../api/types';
import { formatCents, formatDate } from '../utils/formatters';
import { Modal } from '../components/common/Modal';
import { RotateCcw, Search, CheckCircle2, AlertTriangle, ArrowRight, Shirt } from 'lucide-react';

export const ReturnsExchangesPage: React.FC = () => {
  const [returns, setReturns] = useState<ReturnRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');

  // Inspection Modal
  const [inspectModalOpen, setInspectModalOpen] = useState(false);
  const [activeReturn, setActiveReturn] = useState<any>(null);
  const [inspectionResult, setInspectionResult] = useState<'reusable' | 'damaged' | 'scrapped'>('reusable');

  // Exchange Modal
  const [exchangeModalOpen, setExchangeModalOpen] = useState(false);
  const [availableVariants, setAvailableVariants] = useState<any[]>([]);
  const [selectedReplacementId, setSelectedReplacementId] = useState('');

  // Refund Modal
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState('');

  const [actionLoading, setActionLoading] = useState(false);

  const loadReturns = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status) params.append('status', status);

    apiRequest(`/returns?${params.toString()}`)
      .then((res) => setReturns(res.returns))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReturns();
    // Load variants pool for exchanges
    apiRequest('/products?limit=100').then((res) => {
      const vars: any[] = [];
      res.products.forEach((p: any) => {
        (p.variants || []).forEach((v: any) => {
          vars.push({
            ...v,
            productName: p.name,
            basePriceCents: v.priceOverrideCents || p.basePriceCents,
          });
        });
      });
      setAvailableVariants(vars);
    });
  }, [status]);

  const handleUpdateStatus = async (returnId: string, newStatus: string) => {
    try {
      await apiRequest(`/returns/${returnId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      loadReturns();
    } catch (e: any) {
      alert('Error updating status: ' + e.message);
    }
  };

  const handleInspectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReturn) return;
    setActionLoading(true);
    try {
      await apiRequest(`/returns/${activeReturn._id}/inspect`, {
        method: 'PATCH',
        body: JSON.stringify({ inspectionResult }),
      });
      setInspectModalOpen(false);
      loadReturns();
    } catch (e: any) {
      alert('Inspection error: ' + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleExchangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReturn || !selectedReplacementId) return;
    setActionLoading(true);
    try {
      await apiRequest(`/returns/${activeReturn._id}/resolve/exchange`, {
        method: 'POST',
        body: JSON.stringify({ replacementVariantId: selectedReplacementId }),
      });
      setExchangeModalOpen(false);
      loadReturns();
      alert('Exchange processed! Replacement variant reserved and inventory updated.');
    } catch (e: any) {
      alert('Exchange error: ' + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRefundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReturn) return;
    setActionLoading(true);
    try {
      await apiRequest(`/returns/${activeReturn._id}/resolve/refund`, {
        method: 'POST',
        body: JSON.stringify({
          refundAmountCents: Math.round(parseFloat(refundAmount) * 100),
        }),
      });
      setRefundModalOpen(false);
      loadReturns();
      alert('Refund processed and balance reconciled.');
    } catch (e: any) {
      alert('Refund error: ' + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">Returns & Exchanges Center</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            5-stage workflow: Requested → Approved → Received → Inspected (Reusable/Damaged) → Resolved
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white border rounded-xl p-3 flex items-center justify-between shadow-xs">
        <span className="text-xs font-semibold text-stone-500">
          Showing {returns.length} return / exchange requests
        </span>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-1.5 border border-stone-200 rounded-lg text-xs bg-white text-stone-700"
        >
          <option value="">All Statuses</option>
          <option value="requested">Requested (Awaiting Approval)</option>
          <option value="approved">Approved</option>
          <option value="received">Parcel Received</option>
          <option value="inspected">Inspected</option>
          <option value="resolved">Resolved (Refunded / Exchanged)</option>
        </select>
      </div>

      {/* Returns Table */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-xs text-stone-500">Loading returns...</p>
        </div>
      ) : returns.length === 0 ? (
        <div className="p-12 text-center bg-white border border-dashed rounded-xl">
          <RotateCcw className="w-8 h-8 text-stone-400 mx-auto mb-2" />
          <p className="text-xs font-semibold text-stone-700">No return requests found</p>
        </div>
      ) : (
        <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
              <tr>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Garment Variant</th>
                <th className="py-3 px-4">Return Reason</th>
                <th className="py-3 px-4">Stage</th>
                <th className="py-3 px-4">Inspection</th>
                <th className="py-3 px-4">Resolution</th>
                <th className="py-3 px-4 text-right">Workflow Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {returns.map((ret) => (
                <tr key={ret._id} className="hover:bg-stone-50/50">
                  <td className="py-3 px-4 font-mono font-bold text-indigo-600">
                    {ret.orderId?.orderNumber || '-'}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-stone-900">
                      {ret.variantId?.sku} ({ret.variantId?.size}/{ret.variantId?.color})
                    </p>
                    <p className="text-[11px] text-stone-500">Qty: {ret.quantity} unit(s)</p>
                  </td>
                  <td className="py-3 px-4 text-stone-600 max-w-xs truncate" title={ret.reason}>
                    {ret.reason}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full font-bold text-[10px] uppercase bg-stone-100 border text-stone-700">
                      {ret.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {ret.inspectionResult === 'reusable' ? (
                      <span className="text-emerald-700 font-bold text-xs">Reusable (Restocked)</span>
                    ) : ret.inspectionResult === 'damaged' ? (
                      <span className="text-rose-700 font-bold text-xs">Damaged (Quarantined)</span>
                    ) : (
                      <span className="text-stone-400 text-xs">Pending Inspection</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {ret.resolutionType === 'exchange' ? (
                      <div>
                        <span className="text-indigo-600 font-bold text-xs block">Size Exchange</span>
                        {ret.exchangeVariantId && (
                          <span className="text-[10px] text-stone-500 font-mono">
                            New: {ret.exchangeVariantId.sku} ({ret.exchangeVariantId.size})
                          </span>
                        )}
                      </div>
                    ) : ret.resolutionType === 'refund' ? (
                      <span className="text-emerald-700 font-bold text-xs">
                        Refunded {formatCents(ret.refundAmountCents)}
                      </span>
                    ) : (
                      <span className="text-stone-400 text-xs">-</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {ret.status === 'requested' && (
                        <button
                          onClick={() => handleUpdateStatus(ret._id, 'approved')}
                          className="px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold text-xs"
                        >
                          Approve
                        </button>
                      )}

                      {ret.status === 'approved' && (
                        <button
                          onClick={() => handleUpdateStatus(ret._id, 'received')}
                          className="px-2.5 py-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold text-xs"
                        >
                          Mark Received
                        </button>
                      )}

                      {ret.status === 'received' && (
                        <button
                          onClick={() => {
                            setActiveReturn(ret);
                            setInspectionResult('reusable');
                            setInspectModalOpen(true);
                          }}
                          className="px-2.5 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 font-semibold text-xs"
                        >
                          Inspect Garment
                        </button>
                      )}

                      {ret.status === 'inspected' && (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setActiveReturn(ret);
                              setSelectedReplacementId('');
                              setExchangeModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded bg-indigo-600 text-white hover:bg-indigo-700 font-semibold text-xs"
                          >
                            Exchange
                          </button>
                          <button
                            onClick={() => {
                              setActiveReturn(ret);
                              setRefundAmount('899');
                              setRefundModalOpen(true);
                            }}
                            className="px-2 py-1 rounded border hover:bg-stone-50 text-stone-700 font-semibold text-xs"
                          >
                            Refund
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Inspection Modal */}
      <Modal
        isOpen={inspectModalOpen}
        onClose={() => setInspectModalOpen(false)}
        title="Garment Condition Inspection"
        description="Only reusable items will be restored to sellable inventory. Damaged items will be logged in audit."
      >
        <form onSubmit={handleInspectSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">Inspection Outcome *</label>
            <select
              value={inspectionResult}
              onChange={(e: any) => setInspectionResult(e.target.value)}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs bg-white"
            >
              <option value="reusable">Clean & Reusable (Restock to sellable inventory)</option>
              <option value="damaged">Damaged / Worn / Stained (Quarantine, do not restock)</option>
              <option value="scrapped">Scrapped / Write-off</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <button
              type="button"
              onClick={() => setInspectModalOpen(false)}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              {actionLoading ? 'Saving...' : 'Confirm Inspection Result'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Exchange Modal */}
      <Modal
        isOpen={exchangeModalOpen}
        onClose={() => setExchangeModalOpen(false)}
        title="Process Size / Color Exchange"
        description="Verify replacement stock availability and reserve replacement variant"
      >
        <form onSubmit={handleExchangeSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Select Replacement Variant *
            </label>
            <select
              value={selectedReplacementId}
              onChange={(e) => setSelectedReplacementId(e.target.value)}
              required
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs bg-white"
            >
              <option value="">-- Choose Replacement SKU --</option>
              {availableVariants.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.productName} | {v.sku} ({v.size} / {v.color}) - Stock: {v.onHandStock}
                </option>
              ))}
            </select>
          </div>

          <p className="text-[11px] text-stone-500 leading-relaxed bg-stone-50 p-2.5 rounded-lg border">
            When exchange is confirmed: the original variant (if clean) will be restocked to available inventory, and the replacement variant will be atomically reserved.
          </p>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <button
              type="button"
              onClick={() => setExchangeModalOpen(false)}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading || !selectedReplacementId}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
            >
              {actionLoading ? 'Processing...' : 'Complete Exchange'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Refund Modal */}
      <Modal
        isOpen={refundModalOpen}
        onClose={() => setRefundModalOpen(false)}
        title="Process Return Refund"
        description="Requires Owner or Manager permissions. Updates payment ledger automatically."
      >
        <form onSubmit={handleRefundSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">Refund Amount (₹) *</label>
            <input
              type="number"
              step="0.01"
              required
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs font-bold"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <button
              type="button"
              onClick={() => setRefundModalOpen(false)}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50"
            >
              {actionLoading ? 'Processing...' : 'Authorize Refund'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
