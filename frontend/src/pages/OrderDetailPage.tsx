import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { Order, PaymentRecord } from '../api/types';
import { formatCents, formatDate, formatDateTime } from '../utils/formatters';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import {
  ArrowLeft,
  FileText,
  CreditCard,
  Truck,
  RotateCcw,
  CheckCircle2,
  Clock,
  Printer,
  XCircle,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<Order | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [refunds, setRefunds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('upi');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');

  const [showShipModal, setShowShipModal] = useState(false);
  const [courierName, setCourierName] = useState('Delhivery Surface');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [shippingCost, setShippingCost] = useState('120');

  const [showReturnModal, setShowReturnModal] = useState(false);
  const [selectedOrderItem, setSelectedOrderItem] = useState<any>(null);
  const [returnQty, setReturnQty] = useState(1);
  const [returnReason, setReturnReason] = useState('Size does not fit');
  const [customerComments, setCustomerComments] = useState('');

  const [actionLoading, setActionLoading] = useState(false);

  const loadOrderData = () => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      apiRequest(`/orders/${id}`),
      apiRequest(`/payments/order/${id}`),
    ])
      .then(([orderRes, paymentsRes]) => {
        setOrder(orderRes);
        setPayments(paymentsRes.payments || []);
        setRefunds(paymentsRes.refunds || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrderData();
  }, [id]);

  const handleDownloadPackingSlip = async () => {
    try {
      const blob = await apiRequest(`/orders/${id}/packing-slip`);
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (err: any) {
      alert('Failed to generate packing slip: ' + err.message);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    setActionLoading(true);
    try {
      await apiRequest(`/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      loadOrderData();
    } catch (err: any) {
      alert('Error updating status: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRecordPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await apiRequest(`/payments/order/${id}`, {
        method: 'POST',
        body: JSON.stringify({
          amountCents: Math.round(parseFloat(payAmount) * 100),
          paymentMethod: payMethod,
          referenceNumber: payRef,
          notes: payNotes,
        }),
      });
      setShowPaymentModal(false);
      setPayAmount('');
      setPayRef('');
      setPayNotes('');
      loadOrderData();
    } catch (err: any) {
      alert('Payment failed: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleShipmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await apiRequest(`/shipping/order/${id}`, {
        method: 'POST',
        body: JSON.stringify({
          courierName,
          trackingNumber,
          shippingCostCents: Math.round(parseFloat(shippingCost) * 100),
        }),
      });
      setShowShipModal(false);
      setTrackingNumber('');
      loadOrderData();
    } catch (err: any) {
      alert('Shipment failed: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderItem) return;
    setActionLoading(true);
    try {
      await apiRequest('/returns', {
        method: 'POST',
        body: JSON.stringify({
          orderId: id,
          orderItemId: selectedOrderItem._id,
          quantity: Number(returnQty),
          reason: returnReason,
          customerComments,
        }),
      });
      setShowReturnModal(false);
      loadOrderData();
      navigate('/returns');
    } catch (err: any) {
      alert('Return request failed: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="mt-3 text-xs text-stone-500">Loading order records...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="p-6 text-center text-rose-600 text-xs font-semibold">
        {error || 'Order not found'}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/orders')}
            className="p-1.5 rounded-lg border text-stone-600 hover:bg-stone-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-stone-900 font-mono tracking-tight">
                {order.orderNumber}
              </h1>
              <StatusBadge status={order.channel} type="channel" />
              <StatusBadge status={order.fulfillmentStatus} type="fulfillment" />
              <StatusBadge status={order.paymentStatus} type="payment" />
            </div>
            <p className="text-xs text-stone-400 mt-0.5">
              Placed on {formatDateTime(order.orderDate)}
            </p>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadPackingSlip}
            className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition flex items-center gap-1.5 shadow-2xs"
          >
            <Printer className="w-3.5 h-3.5" />
            Packing Slip PDF
          </button>

          {order.outstandingBalanceCents > 0 && (
            <button
              onClick={() => {
                setPayAmount((order.outstandingBalanceCents / 100).toFixed(2));
                setShowPaymentModal(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition flex items-center gap-1.5 shadow-2xs"
            >
              <CreditCard className="w-3.5 h-3.5" />
              Record Payment
            </button>
          )}

          {order.fulfillmentStatus === 'unfulfilled' && (
            <button
              onClick={() => handleUpdateStatus('packing')}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1.5"
            >
              Start Packing
            </button>
          )}

          {order.fulfillmentStatus === 'packing' && (
            <button
              onClick={() => handleUpdateStatus('ready_to_ship')}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1.5"
            >
              Mark Ready to Ship
            </button>
          )}

          {(order.fulfillmentStatus === 'packing' ||
            order.fulfillmentStatus === 'ready_to_ship') && (
            <button
              onClick={() => setShowShipModal(true)}
              className="px-3 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 transition flex items-center gap-1.5"
            >
              <Truck className="w-3.5 h-3.5" />
              Dispatch Shipment
            </button>
          )}

          {order.fulfillmentStatus === 'shipped' && (
            <button
              onClick={() => handleUpdateStatus('delivered')}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Confirm Delivery
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Line Items, Payments & Timeline */}
        <div className="lg:col-span-2 space-y-6">
          {/* Snapshotted Items Table */}
          <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                Ordered Apparel Line Items ({order.items.length})
              </h2>
              <span className="text-[11px] text-stone-400">
                Snapshotted catalog prices
              </span>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
                <tr>
                  <th className="py-2.5 px-4">Garment</th>
                  <th className="py-2.5 px-4">SKU</th>
                  <th className="py-2.5 px-4">Size/Color</th>
                  <th className="py-2.5 px-4 text-center">Qty</th>
                  <th className="py-2.5 px-4 text-right">Unit Price</th>
                  <th className="py-2.5 px-4 text-right">Line Total</th>
                  {order.fulfillmentStatus === 'delivered' && (
                    <th className="py-2.5 px-4 text-right">Return</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {order.items.map((item) => (
                  <tr key={item._id} className="hover:bg-stone-50/50">
                    <td className="py-3 px-4 font-semibold text-stone-900">{item.productName}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-stone-500">{item.sku}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-stone-800">{item.size}</span> / {item.color}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-stone-900">{item.quantity}</td>
                    <td className="py-3 px-4 text-right font-medium text-stone-700">
                      {formatCents(item.unitPriceCents)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-stone-900">
                      {formatCents(item.totalCents)}
                    </td>
                    {order.fulfillmentStatus === 'delivered' && (
                      <td className="py-3 px-4 text-right">
                        {item.quantity - item.returnedQuantity > 0 ? (
                          <button
                            onClick={() => {
                              setSelectedOrderItem(item);
                              setReturnQty(1);
                              setShowReturnModal(true);
                            }}
                            className="px-2 py-0.5 rounded text-[11px] font-semibold bg-orange-50 text-orange-700 hover:bg-orange-100"
                          >
                            Return
                          </button>
                        ) : (
                          <span className="text-[10px] text-stone-400 font-semibold">Returned</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Payment & Refund Ledger for this Order */}
          <div className="bg-white border rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                Payment Transactions & Refunds
              </h2>
              <span className="text-xs font-bold text-emerald-700">
                Paid: {formatCents(order.totalPaidCents)} / {formatCents(order.totalCents)}
              </span>
            </div>

            {payments.length === 0 ? (
              <p className="text-xs text-stone-400 py-2">No payment transactions recorded yet.</p>
            ) : (
              <div className="divide-y divide-stone-100 border rounded-lg overflow-hidden">
                {payments.map((p) => (
                  <div key={p._id} className="p-3 text-xs flex items-center justify-between hover:bg-stone-50">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-emerald-700">{formatCents(p.amountCents)}</span>
                        <span className="uppercase text-[10px] font-semibold px-1.5 py-0.5 rounded bg-stone-100">
                          {p.paymentMethod}
                        </span>
                        {p.referenceNumber && (
                          <span className="font-mono text-[11px] text-stone-500">
                            Ref: {p.referenceNumber}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        Recorded on {formatDateTime(p.paymentDate)} by {p.recordedBy?.name || 'Staff'}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-emerald-600">Successful</span>
                  </div>
                ))}

                {refunds.map((r: any) => (
                  <div key={r._id} className="p-3 text-xs flex items-center justify-between bg-rose-50/40">
                    <div>
                      <span className="font-bold text-rose-700">Refund: -{formatCents(r.amountCents)}</span>
                      <p className="text-[11px] text-rose-600 mt-0.5">{r.reason}</p>
                    </div>
                    <span className="text-[11px] font-mono text-stone-400">
                      {formatDate(r.processedAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Financial Summary & Delivery Info */}
        <div className="space-y-6">
          {/* Order Financials */}
          <div className="bg-white border rounded-xl p-5 shadow-xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700 border-b pb-2">
              Financial Summary
            </h2>
            <div className="flex justify-between text-xs text-stone-600">
              <span>Items Subtotal</span>
              <span>{formatCents(order.subtotalCents)}</span>
            </div>
            <div className="flex justify-between text-xs text-stone-600">
              <span>Discounts Applied</span>
              <span className="text-rose-600">-{formatCents(order.discountCents)}</span>
            </div>
            <div className="flex justify-between text-xs text-stone-600">
              <span>Apparel Tax (GST 5%)</span>
              <span>{formatCents(order.taxCents)}</span>
            </div>
            <div className="flex justify-between text-xs text-stone-600">
              <span>Shipping Fee</span>
              <span>{formatCents(order.shippingCents)}</span>
            </div>

            <div className="border-t pt-2 flex justify-between font-bold text-stone-900 text-sm">
              <span>Order Total</span>
              <span>{formatCents(order.totalCents)}</span>
            </div>

            <div className="flex justify-between text-xs text-emerald-700 font-semibold">
              <span>Total Paid</span>
              <span>{formatCents(order.totalPaidCents)}</span>
            </div>

            {order.totalRefundedCents > 0 && (
              <div className="flex justify-between text-xs text-rose-600 font-semibold">
                <span>Total Refunded</span>
                <span>-{formatCents(order.totalRefundedCents)}</span>
              </div>
            )}

            <div className="border-t pt-2 flex justify-between items-baseline font-black">
              <span className="text-xs uppercase tracking-wider text-stone-500">Outstanding Due</span>
              <span
                className={`text-base ${
                  order.outstandingBalanceCents > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {formatCents(order.outstandingBalanceCents)}
              </span>
            </div>
          </div>

          {/* Customer & Delivery Address */}
          <div className="bg-white border rounded-xl p-5 shadow-xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700 border-b pb-2">
              Shipping & Customer
            </h2>
            <div>
              <p className="font-semibold text-stone-900 text-xs">
                {order.shippingAddress?.fullName}
              </p>
              <p className="text-xs text-stone-600 font-mono mt-0.5">
                {order.shippingAddress?.phone}
              </p>
              <p className="text-xs text-stone-500 mt-2 leading-relaxed">
                {order.shippingAddress?.street1}
                {order.shippingAddress?.street2 && `, ${order.shippingAddress.street2}`}
                <br />
                {order.shippingAddress?.city}, {order.shippingAddress?.state} -{' '}
                {order.shippingAddress?.postalCode}
              </p>
            </div>

            {order.customerNotes && (
              <div className="mt-3 pt-3 border-t">
                <span className="text-[10px] font-bold text-stone-400 uppercase">Customer Notes</span>
                <p className="text-xs text-stone-600 mt-0.5">{order.customerNotes}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Record Payment Modal */}
      <Modal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        title="Record Payment for Order"
        description={`Remaining balance: ${formatCents(order.outstandingBalanceCents)}`}
      >
        <form onSubmit={handleRecordPaymentSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">Payment Amount (₹) *</label>
            <input
              type="number"
              step="0.01"
              required
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Payment Method *</label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs bg-white"
            >
              <option value="upi">UPI (GPay / PhonePe / Paytm)</option>
              <option value="bank_transfer">Bank Transfer (NEFT / IMPS)</option>
              <option value="cash">Cash</option>
              <option value="cod">Cash on Delivery (COD)</option>
              <option value="card">Debit / Credit Card</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Transaction / Reference # (Optional)
            </label>
            <input
              type="text"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="e.g. UPI/123456789 or Bank Ref"
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs font-mono"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <button
              type="button"
              onClick={() => setShowPaymentModal(false)}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              {actionLoading ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Dispatch Shipment Modal */}
      <Modal
        isOpen={showShipModal}
        onClose={() => setShowShipModal(false)}
        title="Dispatch Shipment with Courier Partner"
        description="Decrements on-hand stock and commits reservation"
      >
        <form onSubmit={handleShipmentSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">Courier Partner *</label>
            <input
              type="text"
              required
              value={courierName}
              onChange={(e) => setCourierName(e.target.value)}
              placeholder="e.g. Delhivery, BlueDart, DTDC, Shiprocket"
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">AWB / Tracking Number *</label>
            <input
              type="text"
              required
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="e.g. DEL-109283948"
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs font-mono font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Courier Shipping Cost (₹)</label>
            <input
              type="number"
              step="0.01"
              value={shippingCost}
              onChange={(e) => setShippingCost(e.target.value)}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <button
              type="button"
              onClick={() => setShowShipModal(false)}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 disabled:opacity-50"
            >
              {actionLoading ? 'Dispatching...' : 'Confirm Dispatch & Update Stock'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Return Request Modal */}
      <Modal
        isOpen={showReturnModal}
        onClose={() => setShowReturnModal(false)}
        title="Initiate Return Request"
        description={`Returning item: ${selectedOrderItem?.productName} (${selectedOrderItem?.sku})`}
      >
        <form onSubmit={handleReturnSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">Return Reason *</label>
            <select
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs bg-white"
            >
              <option value="Size does not fit">Size does not fit (Request exchange)</option>
              <option value="Color or fabric mismatch">Color or fabric mismatch</option>
              <option value="Defective or stitching damage">Defective or stitching damage</option>
              <option value="Wrong item delivered">Wrong item delivered</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Return Quantity</label>
            <input
              type="number"
              min="1"
              max={selectedOrderItem ? selectedOrderItem.quantity - selectedOrderItem.returnedQuantity : 1}
              value={returnQty}
              onChange={(e) => setReturnQty(parseInt(e.target.value, 10))}
              className="mt-1 w-24 px-3 py-2 border rounded-lg text-xs font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Customer Comments</label>
            <textarea
              rows={2}
              value={customerComments}
              onChange={(e) => setCustomerComments(e.target.value)}
              placeholder="Details about garment condition and requested replacement size..."
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <button
              type="button"
              onClick={() => setShowReturnModal(false)}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 disabled:opacity-50"
            >
              {actionLoading ? 'Submitting...' : 'Submit Return Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
