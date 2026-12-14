import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { Customer } from '../api/types';
import { formatCents, formatDate } from '../utils/formatters';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { Users, Search, Plus, Phone, Mail, ChevronRight, UserCheck } from 'lucide-react';

export const CustomerDirectoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // New Customer Form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [street1, setStreet1] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [preferredChannel, setPreferredChannel] = useState('instagram');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCustomers = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (tag) params.append('tag', tag);

    apiRequest(`/customers?${params.toString()}`)
      .then((res) => setCustomers(res.customers))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCustomers();
  }, [tag]);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      await apiRequest('/customers', {
        method: 'POST',
        body: JSON.stringify({
          name,
          phone,
          email,
          preferredChannel,
          defaultAddress: {
            fullName: name,
            phone,
            street1,
            city,
            state,
            postalCode,
            country: 'India',
          },
        }),
      });
      setShowCreateModal(false);
      setName('');
      setPhone('');
      setEmail('');
      setCity('');
      setStreet1('');
      loadCustomers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">Customer CRM Directory</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Identify repeat buyers, manage Instagram/WhatsApp customer profiles, and track LTV
          </p>
        </div>
        <button
          onClick={() => {
            setShowCreateModal(true);
            setError(null);
          }}
          className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Customer
        </button>
      </div>

      {/* Search & Tag Filter */}
      <div className="bg-white border rounded-xl p-3 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-xs">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadCustomers();
          }}
          className="relative flex-1 w-full sm:w-auto"
        >
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, phone number, or email..."
            className="w-full pl-9 pr-3 py-1.5 border border-stone-200 rounded-lg text-xs"
          />
        </form>

        <select
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          className="px-3 py-1.5 border border-stone-200 rounded-lg text-xs bg-white text-stone-700"
        >
          <option value="">All Customer Segments</option>
          <option value="repeat">Repeat Buyers</option>
          <option value="new">New Customers</option>
          <option value="vip">VIP Buyers</option>
        </select>
      </div>

      {/* Customers Table */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-xs text-stone-500">Loading customers...</p>
        </div>
      ) : customers.length === 0 ? (
        <div className="p-12 text-center bg-white border border-dashed rounded-xl">
          <Users className="w-8 h-8 text-stone-400 mx-auto mb-2" />
          <p className="text-xs font-semibold text-stone-700">No customers found</p>
        </div>
      ) : (
        <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
              <tr>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-center">Total Orders</th>
                <th className="py-3 px-4 text-right">Lifetime Spend</th>
                <th className="py-3 px-4 text-right">View Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {customers.map((c) => (
                <tr
                  key={c._id}
                  onClick={() => navigate(`/customers/${c._id}`)}
                  className="hover:bg-stone-50/50 cursor-pointer transition"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">
                        {c.name.slice(0, 1)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-stone-900">{c.name}</span>
                          {c.totalOrders > 1 && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold">
                              Repeat
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-400">{c.email || 'No email'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-stone-700">{c.phone}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={c.preferredChannel} type="channel" />
                  </td>
                  <td className="py-3 px-4 text-stone-500">
                    {c.defaultAddress?.city ? `${c.defaultAddress.city}, ${c.defaultAddress.state}` : '-'}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-stone-900">{c.totalOrders}</td>
                  <td className="py-3 px-4 text-right font-bold text-emerald-700">
                    {formatCents(c.totalSpentCents)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <ChevronRight className="w-4 h-4 text-stone-400 inline" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Customer Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Add Customer"
        description="Duplicate phone numbers within this workspace are automatically prevented"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sanya Mirza"
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Phone Number *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98200 12345"
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sanya@gmail.com"
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Preferred Channel</label>
              <select
                value={preferredChannel}
                onChange={(e) => setPreferredChannel(e.target.value)}
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs bg-white"
              >
                <option value="instagram">Instagram</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="website">Website</option>
                <option value="walk_in">Walk-in</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Street Address</label>
            <input
              type="text"
              value={street1}
              onChange={(e) => setStreet1(e.target.value)}
              placeholder="Flat 101, Palm Court"
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai"
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">State</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="Maharashtra"
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">PIN Code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="400050"
                className="mt-1 w-full px-3 py-2 border rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
            >
              {creating ? 'Saving...' : 'Add Customer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
