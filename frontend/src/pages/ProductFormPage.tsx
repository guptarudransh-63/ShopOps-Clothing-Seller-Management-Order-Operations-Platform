import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { ArrowLeft, Plus, Trash2, Save, Shirt } from 'lucide-react';

interface VariantFormItem {
  size: string;
  color: string;
  sku: string;
  initialStock: number;
  priceOverrideCents?: number;
  costPriceCents?: number;
  barcode?: string;
}

export const ProductFormPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('T-Shirts');
  const [description, setDescription] = useState('');
  const [brand, setBrand] = useState('');
  const [season, setSeason] = useState('Autumn/Winter 2026');
  const [basePrice, setBasePrice] = useState('899');
  const [costPrice, setCostPrice] = useState('320');
  const [imageUrl, setImageUrl] = useState('');
  const [variants, setVariants] = useState<VariantFormItem[]>([
    { size: 'S', color: 'Black', sku: '', initialStock: 15 },
    { size: 'M', color: 'Black', sku: '', initialStock: 20 },
    { size: 'L', color: 'Black', sku: '', initialStock: 10 },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEdit && id) {
      apiRequest(`/products/${id}`)
        .then((res) => {
          const p = res.product;
          setName(p.name);
          setCategory(p.category);
          setDescription(p.description);
          setBrand(p.brand || '');
          setSeason(p.season || '');
          setBasePrice((p.basePriceCents / 100).toString());
          setCostPrice((p.costPriceCents / 100).toString());
          if (p.images && p.images[0]) setImageUrl(p.images[0]);
          if (res.variants) {
            setVariants(
              res.variants.map((v: any) => ({
                size: v.size,
                color: v.color,
                sku: v.sku,
                initialStock: v.onHandStock,
                priceOverrideCents: v.priceOverrideCents,
                costPriceCents: v.costPriceCents,
                barcode: v.barcode,
              }))
            );
          }
        })
        .catch((err) => setError(err.message));
    }
  }, [id, isEdit]);

  // Auto-generate SKUs when product name or variants change
  useEffect(() => {
    if (!name) return;
    const prefix = name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
    setVariants((prev) =>
      prev.map((v, idx) => {
        if (!v.sku || v.sku.startsWith(prefix) || !isEdit) {
          const colCode = v.color.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
          return {
            ...v,
            sku: `${prefix}-${colCode}-${v.size}-${100 + idx}`,
          };
        }
        return v;
      })
    );
  }, [name]);

  const handleAddVariant = () => {
    const prefix = name ? name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() : 'APP';
    setVariants((prev) => [
      ...prev,
      {
        size: 'M',
        color: 'White',
        sku: `${prefix}-WHT-M-${100 + prev.length}`,
        initialStock: 10,
      },
    ]);
  };

  const handleRemoveVariant = (index: number) => {
    if (variants.length <= 1) {
      alert('A product must have at least one variant');
      return;
    }
    setVariants(variants.filter((_, i) => i !== index));
  };

  const updateVariant = (index: number, field: keyof VariantFormItem, val: any) => {
    const copy = [...variants];
    copy[index] = { ...copy[index], [field]: val };
    setVariants(copy);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const basePriceCents = Math.round(parseFloat(basePrice || '0') * 100);
      const costPriceCents = Math.round(parseFloat(costPrice || '0') * 100);

      if (isEdit && id) {
        await apiRequest(`/products/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name,
            category,
            description,
            brand,
            season,
            basePriceCents,
            costPriceCents,
            images: imageUrl ? [imageUrl] : [],
          }),
        });
      } else {
        await apiRequest('/products', {
          method: 'POST',
          body: JSON.stringify({
            name,
            category,
            description,
            brand,
            season,
            basePriceCents,
            costPriceCents,
            images: imageUrl ? [imageUrl] : [],
            variants: variants.map((v) => ({
              size: v.size,
              color: v.color,
              sku: v.sku,
              barcode: v.barcode,
              initialStock: Number(v.initialStock),
              priceOverrideCents: v.priceOverrideCents
                ? Math.round(v.priceOverrideCents * 100)
                : undefined,
              costPriceCents: v.costPriceCents
                ? Math.round(v.costPriceCents * 100)
                : costPriceCents,
            })),
          }),
        });
      }

      navigate('/products');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/products')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Products
        </button>
        <button
          onClick={handleSubmit}
          disabled={saving}
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Publish Product'}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Details */}
        <div className="bg-white border rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
            Garment Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700">Product Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Heavyweight Boxy T-Shirt"
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none bg-white"
              >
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

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700">Default Selling Price (₹) *</label>
              <input
                type="number"
                required
                step="0.01"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">Cost Price (₹)</label>
              <input
                type="number"
                step="0.01"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">Brand / Collection</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Urban Loom"
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">Season</label>
              <input
                type="text"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Image URL</label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/photo-..."
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none font-mono text-[11px]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Fabric specifications, GSM, wash care instructions, fit description..."
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Apparel Variants Matrix */}
        <div className="bg-white border rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                Size & Color Variants
              </h2>
              <p className="text-[11px] text-stone-400 mt-0.5">
                Every variant has a unique SKU and its stock is tracked independently.
              </p>
            </div>
            {!isEdit && (
              <button
                type="button"
                onClick={handleAddVariant}
                className="px-2.5 py-1 rounded-lg border border-indigo-200 text-indigo-700 text-xs font-semibold hover:bg-indigo-50 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Variant
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-y">
                <tr>
                  <th className="py-2.5 px-3">Size</th>
                  <th className="py-2.5 px-3">Color</th>
                  <th className="py-2.5 px-3">SKU (Unique)</th>
                  <th className="py-2.5 px-3">Initial Stock</th>
                  <th className="py-2.5 px-3">Barcode</th>
                  {!isEdit && <th className="py-2.5 px-3 text-right">Remove</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {variants.map((v, index) => (
                  <tr key={index}>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        required
                        value={v.size}
                        onChange={(e) => updateVariant(index, 'size', e.target.value)}
                        className="w-16 px-2 py-1 border rounded text-xs"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        required
                        value={v.color}
                        onChange={(e) => updateVariant(index, 'color', e.target.value)}
                        className="w-28 px-2 py-1 border rounded text-xs"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        required
                        value={v.sku}
                        onChange={(e) => updateVariant(index, 'sku', e.target.value.toUpperCase())}
                        className="w-40 px-2 py-1 border rounded text-xs font-mono uppercase"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="number"
                        min="0"
                        required
                        disabled={isEdit}
                        value={v.initialStock}
                        onChange={(e) => updateVariant(index, 'initialStock', parseInt(e.target.value, 10))}
                        className="w-20 px-2 py-1 border rounded text-xs font-bold disabled:bg-stone-100"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        value={v.barcode || ''}
                        onChange={(e) => updateVariant(index, 'barcode', e.target.value)}
                        placeholder="Optional"
                        className="w-28 px-2 py-1 border rounded text-xs font-mono"
                      />
                    </td>
                    {!isEdit && (
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveVariant(index)}
                          className="p-1 rounded text-stone-400 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </form>
    </div>
  );
};
