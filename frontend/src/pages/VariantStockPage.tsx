import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { Modal } from '../components/common/Modal';
import { Layers, AlertTriangle, ArrowUpDown, Filter, Search, PlusCircle } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

export const VariantStockPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [variants, setVariants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(searchParams.get('lowStock') === 'true');
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [adjustType, setAdjustType] = useState<'receipt' | 'adjustment' | 'damaged'>('adjustment');
  const [quantityChange, setQuantityChange] = useState<number>(0);
  const [reason, setReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadVariants = () => {
    setLoading(true);
    if (onlyLowStock) {
      apiRequest('/inventory/low-stock')
        .then(setVariants)
        .catch(console.error)
        .finally(() => setLoading(false));
    } else {
      apiRequest('/products?limit=100')
        .then((res) => {
          const allV: any[] = [];
          res.products.forEach((p: any) => {
            (p.variants || []).forEach((v: any) => {
              allV.push({
                ...v,
                productName: p.name,
                category: p.category,
              });
            });
          });
          setVariants(allV);
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  };

  useEffect(() => {
    loadVariants();
  }, [onlyLowStock]);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVariant || quantityChange === 0) return;
    setAdjusting(true);
    setError(null);

    try {
      await apiRequest('/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify({
          variantId: selectedVariant._id,
          quantityChange: Number(quantityChange),
          movementType: adjustType,
          reason,
        }),
      });
      setSelectedVariant(null);
      setQuantityChange(0);
      setReason('');
      loadVariants();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAdjusting(false);
    }
  };

  const filtered = variants.filter((v) => {
    const term = search.toLowerCase();
    const pName = (v.productName || v.productId?.name || '').toLowerCase();
    const sku = (v.sku || '').toLowerCase();
    const color = (v.color || '').toLowerCase();
    return pName.includes(term) || sku.includes(term) || color.includes(term);
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">Variant Stock & Availability</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Exact physical inventory, active order reservations, and available units per variant
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setOnlyLowStock(!onlyLowStock)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
              onlyLowStock
                ? 'bg-amber-100 border-amber-300 text-amber-800'
                : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            {onlyLowStock ? 'Showing Low Stock Only' : 'Filter Low Stock'}
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white border rounded-xl p-3 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search variant by SKU, product name, or color..."
            className="w-full pl-9 pr-3 py-1.5 border border-stone-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Grid Table */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-xs text-stone-500">Loading variant inventory...</p>
        </div>
      ) : (
        <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
                <tr>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Color</th>
                  <th className="py-3 px-4 text-center">On-Hand</th>
                  <th className="py-3 px-4 text-center">Reserved</th>
                  <th className="py-3 px-4 text-center font-bold text-stone-900">Available</th>
                  <th className="py-3 px-4">Threshold</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((v) => {
                  const available = Math.max(0, v.onHandStock - v.reservedStock);
                  const isLow = available <= (v.lowStockThreshold || 5);
                  const pName = v.productName || v.productId?.name;
                  return (
                    <tr key={v._id} className="hover:bg-stone-50/50 transition">
                      <td className="py-3 px-4 font-mono font-bold text-stone-800 text-[11px]">{v.sku}</td>
                      <td className="py-3 px-4 font-semibold text-stone-900">{pName}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-stone-100 font-bold text-stone-700">
                          {v.size}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-stone-600">{v.color}</td>
                      <td className="py-3 px-4 text-center font-bold text-stone-900">{v.onHandStock}</td>
                      <td className="py-3 px-4 text-center font-medium text-amber-700">{v.reservedStock}</td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full font-black text-xs ${
                            isLow
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {available}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-stone-400 font-mono text-[11px]">
                        ≤ {v.lowStockThreshold || 5}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedVariant(v);
                            setQuantityChange(0);
                            setReason('');
                            setError(null);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 transition"
                        >
                          Adjust Stock
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      <Modal
        isOpen={Boolean(selectedVariant)}
        onClose={() => setSelectedVariant(null)}
        title={`Adjust Stock — ${selectedVariant?.sku}`}
        description={`Current on-hand: ${selectedVariant?.onHandStock} | Reserved: ${selectedVariant?.reservedStock}`}
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700">Adjustment Type</label>
            <select
              value={adjustType}
              onChange={(e: any) => setAdjustType(e.target.value)}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 bg-white"
            >
              <option value="receipt">Stock Receipt (New shipment arrived)</option>
              <option value="adjustment">Manual Adjustment / Stock Count</option>
              <option value="damaged">Damaged / Quarantine (Remove from sellable)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Quantity Change (e.g. +10 or -5)
            </label>
            <input
              type="number"
              required
              value={quantityChange}
              onChange={(e) => setQuantityChange(parseInt(e.target.value, 10))}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs font-bold text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Audit Reason *</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Received new lot from supplier, or physical audit mismatch"
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <button
              type="button"
              onClick={() => setSelectedVariant(null)}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={adjusting || quantityChange === 0}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
            >
              {adjusting ? 'Committing...' : 'Commit Stock Adjustment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
