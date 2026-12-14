import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Settings, Save, Store, Shield, Check } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { business, reloadProfile } = useAuth();
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [defaultTaxRate, setDefaultTaxRate] = useState(5);
  const [lowStockDefault, setLowStockDefault] = useState(5);
  const [backordersEnabled, setBackordersEnabled] = useState(false);
  const [autoReserve, setAutoReserve] = useState(true);

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (business) {
      apiRequest('/workspaces/current').then((res) => {
        const b = res.business;
        setName(b.name || '');
        setCurrency(b.currency || 'INR');
        setTimezone(b.timezone || 'Asia/Kolkata');
        setContactEmail(b.contactEmail || '');
        setContactPhone(b.contactPhone || '');
        if (b.address) {
          setStreet(b.address.street || '');
          setCity(b.address.city || '');
          setState(b.address.state || '');
          setPostalCode(b.address.postalCode || '');
        }
        if (b.settings) {
          setDefaultTaxRate(b.settings.defaultTaxRatePercent ?? 5);
          setLowStockDefault(b.settings.lowStockThresholdDefault ?? 5);
          setBackordersEnabled(b.settings.backordersEnabled ?? false);
          setAutoReserve(b.settings.autoReserveOnOrder ?? true);
        }
      });
    }
  }, [business]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedSuccess(false);

    try {
      await apiRequest('/workspaces/current/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          currency,
          timezone,
          contactEmail,
          contactPhone,
          address: { street, city, state, postalCode, country: 'India' },
          settings: {
            defaultTaxRatePercent: Number(defaultTaxRate),
            lowStockThresholdDefault: Number(lowStockDefault),
            backordersEnabled,
            autoReserveOnOrder: autoReserve,
          },
        }),
      });
      setSavedSuccess(true);
      reloadProfile();
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const isOwner = business?.role === 'Owner';

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">Business & Store Settings</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Configure currency, tax policies, stock thresholds, and boutique identity
          </p>
        </div>
        {isOwner && (
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            {savedSuccess ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : savedSuccess ? 'Saved!' : 'Save Settings'}
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Workspace Identity */}
        <div className="bg-white border rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
            Store Identity & Currency
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700">Brand Name</label>
              <input
                type="text"
                disabled={!isOwner}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs disabled:bg-stone-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">Operating Currency</label>
              <select
                disabled={!isOwner}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs bg-white disabled:bg-stone-50"
              >
                <option value="INR">INR (₹) - Indian Rupee</option>
                <option value="USD">USD ($) - US Dollar</option>
                <option value="EUR">EUR (€) - Euro</option>
                <option value="GBP">GBP (£) - British Pound</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">Contact Email</label>
              <input
                type="email"
                disabled={!isOwner}
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs disabled:bg-stone-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">Timezone</label>
              <select
                disabled={!isOwner}
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs bg-white disabled:bg-stone-50"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Asia/Dubai">Asia/Dubai (GST)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Inventory & Operational Policies */}
        <div className="bg-white border rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
            Inventory & Tax Policies
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Default Apparel Tax Rate (%)
              </label>
              <input
                type="number"
                disabled={!isOwner}
                value={defaultTaxRate}
                onChange={(e) => setDefaultTaxRate(parseInt(e.target.value, 10))}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs disabled:bg-stone-50 font-bold"
              />
              <p className="text-[11px] text-stone-400 mt-1">Apparel standard GST is typically 5%</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Default Low-Stock Threshold
              </label>
              <input
                type="number"
                disabled={!isOwner}
                value={lowStockDefault}
                onChange={(e) => setLowStockDefault(parseInt(e.target.value, 10))}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs disabled:bg-stone-50 font-bold"
              />
              <p className="text-[11px] text-stone-400 mt-1">Triggers low stock warnings on variants</p>
            </div>
          </div>

          <div className="pt-2 border-t space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                disabled={!isOwner}
                checked={autoReserve}
                onChange={(e) => setAutoReserve(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <div>
                <span className="text-xs font-semibold text-stone-800">
                  Auto-reserve stock upon order creation
                </span>
                <p className="text-[11px] text-stone-400">
                  Instantly prevents overselling by locking variant inventory
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                disabled={!isOwner}
                checked={backordersEnabled}
                onChange={(e) => setBackordersEnabled(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <div>
                <span className="text-xs font-semibold text-stone-800">
                  Allow negative inventory / backorders (Disabled by default)
                </span>
                <p className="text-[11px] text-stone-400">
                  Permits orders when variant stock is 0
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Store Shipping & Dispatch Address */}
        <div className="bg-white border rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
            Dispatch Origin Address
          </h2>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700">Warehouse / Street Address</label>
              <input
                type="text"
                disabled={!isOwner}
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="42 Fashion Street, Indiranagar"
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs disabled:bg-stone-50"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700">City</label>
                <input
                  type="text"
                  disabled={!isOwner}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bengaluru"
                  className="mt-1 w-full px-3 py-2 border rounded-lg text-xs disabled:bg-stone-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">State</label>
                <input
                  type="text"
                  disabled={!isOwner}
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="Karnataka"
                  className="mt-1 w-full px-3 py-2 border rounded-lg text-xs disabled:bg-stone-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">Postal Code</label>
                <input
                  type="text"
                  disabled={!isOwner}
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="560038"
                  className="mt-1 w-full px-3 py-2 border rounded-lg text-xs disabled:bg-stone-50"
                />
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
