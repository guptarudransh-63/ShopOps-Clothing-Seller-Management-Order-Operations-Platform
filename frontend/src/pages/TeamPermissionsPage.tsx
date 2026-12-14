import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { ShieldAlert, UserPlus, Trash2, Mail, ShieldCheck } from 'lucide-react';

export const TeamPermissionsPage: React.FC = () => {
  const { business } = useAuth();
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Order Staff');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTeam = () => {
    setLoading(true);
    apiRequest('/workspaces/current')
      .then((res) => setMembers(res.members || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTeam();
  }, []);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest('/workspaces/members/invite', {
        method: 'POST',
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      setShowInviteModal(false);
      setInviteEmail('');
      loadTeam();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await apiRequest(`/workspaces/members/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole }),
      });
      loadTeam();
    } catch (err: any) {
      alert('Error updating role: ' + err.message);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!confirm('Are you sure you want to remove this member?')) return;
    try {
      await apiRequest(`/workspaces/members/${userId}`, { method: 'DELETE' });
      loadTeam();
    } catch (err: any) {
      alert('Error removing member: ' + err.message);
    }
  };

  const isOwner = business?.role === 'Owner';

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900 tracking-tight">Team & Permissions</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Role-based access control for boutique owners, managers, packing staff, and inventory controllers
          </p>
        </div>
        {isOwner && (
          <button
            onClick={() => {
              setShowInviteModal(true);
              setError(null);
            }}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 flex items-center gap-1.5 shadow-sm"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Invite Member
          </button>
        )}
      </div>

      {/* Role Definitions Card */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="bg-white border rounded-xl p-3.5 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 block">
            Owner
          </span>
          <p className="text-xs text-stone-600 mt-1">Full access to finances, team roles, and refunds</p>
        </div>
        <div className="bg-white border rounded-xl p-3.5 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 block">
            Manager
          </span>
          <p className="text-xs text-stone-600 mt-1">Manages orders, inventory, returns, and shipments</p>
        </div>
        <div className="bg-white border rounded-xl p-3.5 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 block">
            Order Staff
          </span>
          <p className="text-xs text-stone-600 mt-1">Order creation, packing checklist, and fulfillment</p>
        </div>
        <div className="bg-white border rounded-xl p-3.5 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
            Inventory Staff
          </span>
          <p className="text-xs text-stone-600 mt-1">Stock receipts, adjustments, and counting</p>
        </div>
      </div>

      {/* Members Table */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-xs text-stone-500">Loading team members...</p>
        </div>
      ) : (
        <div className="bg-white border rounded-xl shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px] border-b">
              <tr>
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Current Role</th>
                <th className="py-3 px-4">Status</th>
                {isOwner && <th className="py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {members.map((m) => (
                <tr key={m._id} className="hover:bg-stone-50/50">
                  <td className="py-3 px-4 font-semibold text-stone-900">
                    {m.userId?.name || 'Invited User'}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-stone-600">
                    {m.userId?.email}
                  </td>
                  <td className="py-3 px-4">
                    {isOwner && m.role !== 'Owner' ? (
                      <select
                        value={m.role}
                        onChange={(e) => handleRoleChange(m.userId._id, e.target.value)}
                        className="px-2 py-1 border rounded text-xs bg-white font-semibold text-stone-800"
                      >
                        <option value="Manager">Manager</option>
                        <option value="Order Staff">Order Staff</option>
                        <option value="Inventory Staff">Inventory Staff</option>
                      </select>
                    ) : (
                      <StatusBadge status={m.role} type="role" />
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-emerald-700 font-semibold text-xs capitalize">
                      {m.status}
                    </span>
                  </td>
                  {isOwner && (
                    <td className="py-3 px-4 text-right">
                      {m.role !== 'Owner' && (
                        <button
                          onClick={() => handleRemoveMember(m.userId._id)}
                          className="p-1 rounded text-stone-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Remove Member"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Invite Member Modal */}
      <Modal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        title="Invite New Team Member"
        description="The team member will be granted operational access scoped strictly to this workspace"
      >
        <form onSubmit={handleInviteSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700">Member Email Address *</label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@shopops.com"
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Assign Role *</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="mt-1 w-full px-3 py-2 border rounded-lg text-xs bg-white font-semibold"
            >
              <option value="Manager">Manager (Orders, Inventory, Returns, Reports)</option>
              <option value="Order Staff">Order Staff (Order Creation, Packing & Shipping)</option>
              <option value="Inventory Staff">Inventory Staff (Stock Receipts & Adjustments)</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <button
              type="button"
              onClick={() => setShowInviteModal(false)}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Sending...' : 'Invite to Workspace'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
