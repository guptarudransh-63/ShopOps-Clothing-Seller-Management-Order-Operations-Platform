import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Bell, ChevronDown, Store, LogOut, Check } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { StatusBadge } from '../common/StatusBadge';

export const Navbar: React.FC = () => {
  const { user, business, workspaces, switchWorkspace, logout } = useAuth();
  const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (business) {
      apiRequest('/notifications')
        .then(setNotifications)
        .catch(() => {});
    }
  }, [business]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (e) {}
  };

  return (
    <header className="h-14 bg-white border-b border-stone-200 px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Workspace Switcher */}
      <div className="relative">
        <button
          onClick={() => setShowWorkspaceMenu(!showWorkspaceMenu)}
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 transition-colors text-left"
        >
          <div className="w-6 h-6 rounded-md bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
            {business?.name.slice(0, 1) || 'S'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-stone-900">{business?.name}</span>
              {business?.role && <StatusBadge status={business.role} type="role" className="text-[10px] py-0" />}
            </div>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-stone-400 ml-1" />
        </button>

        {showWorkspaceMenu && (
          <div className="absolute top-full left-0 mt-1.5 w-64 bg-white border border-stone-200 rounded-xl shadow-lg py-1.5 z-50">
            <div className="px-3 py-1.5 text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
              Workspaces
            </div>
            {workspaces.map((ws) => {
              const wsId = ws.business._id || ws.business.id;
              return (
                <button
                  key={wsId}
                  onClick={() => {
                    setShowWorkspaceMenu(false);
                    switchWorkspace(wsId);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs text-left hover:bg-stone-50 transition"
                >
                  <div className="flex items-center gap-2">
                    <Store className="w-4 h-4 text-stone-400" />
                    <span className="font-medium text-stone-800">{ws.business.name}</span>
                  </div>
                  {wsId === (business?._id || business?.id) && <Check className="w-4 h-4 text-indigo-600" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right controls: Notifications & User Profile */}
      <div className="flex items-center gap-3">
        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute top-full right-0 mt-1.5 w-80 bg-white border border-stone-200 rounded-xl shadow-lg p-3 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100 mb-2">
                <span className="text-xs font-bold text-stone-900">Notifications ({unreadCount})</span>
                {unreadCount > 0 && (
                  <button onClick={markAllRead} className="text-[11px] text-indigo-600 hover:underline">
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {notifications.length === 0 ? (
                  <p className="text-xs text-stone-400 py-3 text-center">No notifications</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n._id}
                      className={`p-2 rounded-lg text-xs ${n.read ? 'bg-stone-50/50' : 'bg-indigo-50/40 border border-indigo-100'}`}
                    >
                      <p className="font-semibold text-stone-900">{n.title}</p>
                      <p className="text-stone-600 text-[11px] mt-0.5">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Info & Logout */}
        <div className="flex items-center gap-2 pl-2 border-l border-stone-200">
          <div className="text-right">
            <p className="text-xs font-semibold text-stone-900 leading-tight">{user?.name}</p>
            <p className="text-[10px] text-stone-400">{user?.email}</p>
          </div>
          <button
            onClick={logout}
            title="Log out"
            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
