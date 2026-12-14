import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Inbox,
  PlusCircle,
  PackageCheck,
  Truck,
  Shirt,
  Layers,
  History,
  Users,
  CreditCard,
  RotateCcw,
  BarChart3,
  ShieldAlert,
  Settings,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../utils/cn';

interface NavItem {
  name: string;
  href: string;
  icon: any;
  badge?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navigation: NavSection[] = [
  {
    title: 'Operations',
    items: [
      { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Orders Inbox', href: '/orders', icon: Inbox },
      { name: 'Create Order', href: '/orders/new', icon: PlusCircle },
      { name: 'Packing Queue', href: '/packing', icon: PackageCheck },
      { name: 'Shipping', href: '/shipping', icon: Truck },
    ],
  },
  {
    title: 'Catalog & Inventory',
    items: [
      { name: 'Product Catalog', href: '/products', icon: Shirt },
      { name: 'Variant Stock', href: '/inventory/variants', icon: Layers },
      { name: 'Inventory Ledger', href: '/inventory/ledger', icon: History },
    ],
  },
  {
    title: 'Customers & Finance',
    items: [
      { name: 'Customers CRM', href: '/customers', icon: Users },
      { name: 'Payment Ledger', href: '/payments', icon: CreditCard },
      { name: 'Returns & Exchanges', href: '/returns', icon: RotateCcw },
      { name: 'Refunds', href: '/refunds', icon: RotateCcw },
    ],
  },
  {
    title: 'Insights & Settings',
    items: [
      { name: 'Analytics & Reports', href: '/analytics', icon: BarChart3 },
      { name: 'Team & Roles', href: '/team', icon: ShieldAlert },
      { name: 'Store Settings', href: '/settings', icon: Settings },
    ],
  },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="w-60 bg-stone-900 text-stone-300 flex flex-col shrink-0 h-screen sticky top-0 border-r border-stone-800">
      {/* Brand Header */}
      <div className="h-14 flex items-center px-5 gap-2.5 border-b border-stone-800">
        <div className="w-7 h-7 rounded-lg bg-indigo-500 flex items-center justify-center text-white font-black text-sm tracking-wider shadow-sm">
          S
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-bold text-sm tracking-tight text-white">ShopOps</span>
          <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-400">
            PRO
          </span>
        </div>
      </div>

      {/* Nav Items */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navigation.map((section) => (
          <div key={section.title}>
            <div className="px-2 mb-1.5 text-[10px] font-bold text-stone-500 uppercase tracking-widest">
              {section.title}
            </div>
            <nav className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.href}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors',
                      isActive
                        ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                        : 'text-stone-400 hover:text-stone-100 hover:bg-stone-800/60'
                    )
                  }
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        ))}
      </div>

      {/* Footer Info */}
      <div className="p-3 border-t border-stone-800/80 bg-stone-950/40 text-[11px] text-stone-400 flex items-center justify-between">
        <span>Apparel Engine v1.0</span>
        <span className="flex items-center gap-1 text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Live
        </span>
      </div>
    </aside>
  );
};
