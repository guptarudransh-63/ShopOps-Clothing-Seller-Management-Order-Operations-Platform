import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { Product } from '../api/types';
import { formatCents } from '../utils/formatters';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { EmptyState } from '../components/common/EmptyState';
import {
  Plus,
  Upload,
  Download,
  Search,
  Filter,
  Copy,
  ChevronRight,
  Shirt,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';

export const ProductCatalogPage: React.FC = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvContent, setCsvContent] = useState('');
  const [csvPreview, setCsvPreview] = useState<any>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (category) params.append('category', category);

    apiRequest(`/products?${params.toString()}`)
      .then((res) => setProducts(res.products))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
  }, [category]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadProducts();
  };

  const handleDuplicate = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await apiRequest(`/products/${id}/duplicate`, { method: 'POST' });
      loadProducts();
    } catch (err: any) {
      alert('Failed to duplicate product: ' + err.message);
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await apiRequest('/products/export/csv');
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ShopOps_Variants_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
    } catch (err: any) {
      alert('Failed to export CSV: ' + err.message);
    }
  };

  const handlePreviewCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      setCsvContent(content);
      try {
        const preview = await apiRequest('/products/import/preview', {
          method: 'POST',
          body: JSON.stringify({ csvContent: content }),
        });
        setCsvPreview(preview);
      } catch (err: any) {
        setError(err.message);
      }
    };
    reader.readAsText(file);
  };

  const handleCommitCsv = async () => {
    if (!csvPreview) return;
    setImporting(true);
    try {
      await apiRequest('/products/import/commit', {
        method: 'POST',
        body: JSON.stringify({ rows: csvPreview.rows }),
      });
      setShowCsvModal(false);
      setCsvPreview(null);
      setCsvContent('');
      loadProducts();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">Product Catalog</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Manage clothing garments, variant sizing, colors, and live stock availability
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => {
              setShowCsvModal(true);
              setCsvPreview(null);
              setError(null);
            }}
            className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            Import CSV
          </button>
          <button
            onClick={() => navigate('/products/new')}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Product
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border rounded-xl p-3 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-xs">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full sm:w-auto">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name, tag, or brand..."
            className="w-full pl-9 pr-3 py-1.5 border border-stone-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </form>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-1.5 border border-stone-200 rounded-lg text-xs text-stone-700 focus:outline-none"
          >
            <option value="">All Categories</option>
            <option value="T-Shirts">T-Shirts</option>
            <option value="Hoodies">Hoodies & Sweatshirts</option>
            <option value="Bottoms">Bottoms & Pants</option>
            <option value="Shirts">Shirts & Overshirts</option>
            <option value="Dresses">Dresses</option>
            <option value="Ethnic">Ethnic & Kurtis</option>
            <option value="Outerwear">Jackets & Outerwear</option>
          </select>
        </div>
      </div>

      {/* Product List */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-xs text-stone-500">Loading catalog...</p>
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          title="No Products Found"
          description="Create your first clothing product or adjust your filters."
          actionText="Add New Product"
          onAction={() => navigate('/products/new')}
        />
      ) : (
        <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
                <tr>
                  <th className="py-3 px-4">Garment</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Base Price</th>
                  <th className="py-3 px-4">Variants</th>
                  <th className="py-3 px-4 text-center">On-Hand</th>
                  <th className="py-3 px-4 text-center">Reserved</th>
                  <th className="py-3 px-4 text-center font-bold text-stone-900">Available</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {products.map((p) => (
                  <tr
                    key={p._id}
                    onClick={() => navigate(`/products/${p._id}`)}
                    className="hover:bg-stone-50/60 cursor-pointer transition"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {p.images && p.images[0] ? (
                          <img
                            src={p.images[0]}
                            alt={p.name}
                            className="w-10 h-10 rounded-lg object-cover border"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-stone-100 flex items-center justify-center text-stone-400">
                            <Shirt className="w-5 h-5" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-stone-900">{p.name}</p>
                          <p className="text-[11px] text-stone-400">{p.brand || 'In-House'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-stone-600">{p.category}</td>
                    <td className="py-3 px-4 font-semibold text-stone-900">{formatCents(p.basePriceCents)}</td>
                    <td className="py-3 px-4 text-stone-500">
                      <span className="font-semibold text-stone-800">{p.variantCount}</span> sizes/colors
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-stone-700">{p.totalOnHand}</td>
                    <td className="py-3 px-4 text-center font-medium text-amber-700">{p.totalReserved}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded font-bold ${
                          (p.totalAvailable || 0) <= 5
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {p.totalAvailable}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={(e) => handleDuplicate(p._id, e)}
                          title="Duplicate Product"
                          className="p-1.5 rounded text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <ChevronRight className="w-4 h-4 text-stone-400" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CSV Import Modal with Preview and Validation */}
      <Modal
        isOpen={showCsvModal}
        onClose={() => setShowCsvModal(false)}
        title="Import Apparel Variants from CSV"
        description="Upload a CSV with Product Name, Category, SKU, Size, Color, Price, and Stock columns"
        maxWidth="2xl"
      >
        <div className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!csvPreview ? (
            <div className="border-2 border-dashed border-stone-300 rounded-xl p-8 text-center hover:border-indigo-400 transition">
              <Upload className="w-8 h-8 text-stone-400 mx-auto mb-2" />
              <p className="text-xs font-semibold text-stone-700">Choose a CSV file to upload</p>
              <p className="text-[11px] text-stone-400 mt-1">Columns: Product Name, Category, SKU, Size, Color, Price, Stock</p>
              <input
                type="file"
                accept=".csv"
                onChange={handlePreviewCsv}
                className="mt-4 text-xs block mx-auto text-stone-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-stone-50 border text-xs">
                <div>
                  <span className="font-bold text-stone-900">{csvPreview.totalRows}</span> total rows |{' '}
                  <span className="text-emerald-700 font-bold">{csvPreview.validRowsCount} valid</span> |{' '}
                  <span className="text-rose-700 font-bold">{csvPreview.invalidRowsCount} invalid</span>
                </div>
                <button
                  onClick={() => setCsvPreview(null)}
                  className="text-stone-500 hover:underline text-xs"
                >
                  Upload different file
                </button>
              </div>

              {/* Preview Rows Table */}
              <div className="max-h-64 overflow-y-auto border rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500 text-[10px] uppercase sticky top-0 border-b">
                    <tr>
                      <th className="py-2 px-2.5">Row</th>
                      <th className="py-2 px-2.5">Product</th>
                      <th className="py-2 px-2.5">SKU</th>
                      <th className="py-2 px-2.5">Size/Color</th>
                      <th className="py-2 px-2.5">Price</th>
                      <th className="py-2 px-2.5">Stock</th>
                      <th className="py-2 px-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {csvPreview.rows.map((row: any) => (
                      <tr key={row.rowNumber} className={row.isValid ? 'bg-white' : 'bg-rose-50/40'}>
                        <td className="py-2 px-2.5 text-stone-400 font-mono text-[10px]">{row.rowNumber}</td>
                        <td className="py-2 px-2.5 font-medium">{row.productName}</td>
                        <td className="py-2 px-2.5 font-mono text-[11px]">{row.sku}</td>
                        <td className="py-2 px-2.5">
                          {row.size} / {row.color}
                        </td>
                        <td className="py-2 px-2.5">₹{row.price}</td>
                        <td className="py-2 px-2.5 font-bold">{row.stock}</td>
                        <td className="py-2 px-2.5">
                          {row.isValid ? (
                            <span className="text-emerald-600 flex items-center gap-1 font-semibold text-[10px]">
                              <CheckCircle className="w-3 h-3" /> Ready
                            </span>
                          ) : (
                            <span className="text-rose-600 font-semibold text-[10px]">
                              {row.errors.join(', ')}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowCsvModal(false)}
                  className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCommitCsv}
                  disabled={csvPreview.validRowsCount === 0 || importing}
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
                >
                  {importing ? 'Importing...' : `Commit ${csvPreview.validRowsCount} Valid Variants`}
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
