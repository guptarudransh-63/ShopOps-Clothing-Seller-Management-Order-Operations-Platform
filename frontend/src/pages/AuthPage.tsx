import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { Shirt, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isRegister) {
        const res = await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password, name, businessName }),
        });
        login(res.token, res.user, res.business);
      } else {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        login(res.token, res.user, res.business);
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: 'password123' }),
      });
      login(res.token, res.user, res.business);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xl mx-auto shadow-md">
          S
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-stone-900">
          ShopOps Commerce Operations
        </h2>
        <p className="mt-1 text-xs text-stone-500">
          Centralized inventory, orders, and fulfillment platform for clothing brands
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-stone-200 rounded-2xl sm:px-10">
          {/* Tabs */}
          <div className="flex border-b border-stone-200 mb-6">
            <button
              onClick={() => {
                setIsRegister(false);
                setError(null);
              }}
              className={`flex-1 pb-3 text-xs font-semibold border-b-2 transition ${
                !isRegister
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-stone-400 hover:text-stone-600'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setIsRegister(true);
                setError(null);
              }}
              className={`flex-1 pb-3 text-xs font-semibold border-b-2 transition ${
                isRegister
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-stone-400 hover:text-stone-600'
              }`}
            >
              Register Workspace
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <>
                <div>
                  <label className="block text-xs font-medium text-stone-700">Your Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    placeholder="e.g. Priya Roy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">Clothing Brand / Workspace Name</label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    placeholder="e.g. Urban Bloom Apparel"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-stone-700">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                placeholder="seller@shopops.com"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2.5 px-4 rounded-lg shadow-sm text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition disabled:opacity-50"
            >
              {loading ? 'Processing...' : isRegister ? 'Create Workspace' : 'Sign In to Workspace'}
            </button>
          </form>

          {/* Quick Demo Logins for Interviewers / Reviewers */}
          <div className="mt-6 pt-6 border-t border-stone-100">
            <div className="flex items-center gap-1.5 mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                1-Click Role Logins (Demo Data)
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('owner@shopops.com')}
                className="p-2 rounded-lg border border-stone-200 hover:border-indigo-400 hover:bg-indigo-50/20 text-left transition text-xs"
              >
                <span className="font-semibold text-stone-800 block">Owner</span>
                <span className="text-[10px] text-stone-500">Full business access</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('manager@shopops.com')}
                className="p-2 rounded-lg border border-stone-200 hover:border-indigo-400 hover:bg-indigo-50/20 text-left transition text-xs"
              >
                <span className="font-semibold text-stone-800 block">Manager</span>
                <span className="text-[10px] text-stone-500">Orders, stock & returns</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('orders@shopops.com')}
                className="p-2 rounded-lg border border-stone-200 hover:border-indigo-400 hover:bg-indigo-50/20 text-left transition text-xs"
              >
                <span className="font-semibold text-stone-800 block">Order Staff</span>
                <span className="text-[10px] text-stone-500">Packing & dispatch</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('inventory@shopops.com')}
                className="p-2 rounded-lg border border-stone-200 hover:border-indigo-400 hover:bg-indigo-50/20 text-left transition text-xs"
              >
                <span className="font-semibold text-stone-800 block">Inventory Staff</span>
                <span className="text-[10px] text-stone-500">Stock counts & ledger</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
