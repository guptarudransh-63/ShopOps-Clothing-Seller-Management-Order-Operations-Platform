import React from 'react';
import { cn } from '../../utils/cn';

interface StatusBadgeProps {
  status: string;
  type?: 'fulfillment' | 'payment' | 'channel' | 'stock' | 'role';
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, type = 'fulfillment', className }) => {
  const getStyles = () => {
    switch (status.toLowerCase()) {
      // Fulfillment
      case 'unfulfilled':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'packing':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'ready_to_ship':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'shipped':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'delivered':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'cancelled':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'returned':
        return 'bg-orange-50 text-orange-700 border-orange-200';

      // Payment
      case 'paid':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'partial':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'pending':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'refunded':
      case 'partially_refunded':
        return 'bg-rose-50 text-rose-700 border-rose-200';

      // Channels
      case 'instagram':
        return 'bg-pink-50 text-pink-700 border-pink-200';
      case 'whatsapp':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'website':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'marketplace':
        return 'bg-violet-50 text-violet-700 border-violet-200';
      case 'walk_in':
        return 'bg-stone-100 text-stone-700 border-stone-200';

      // Roles
      case 'owner':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold';
      case 'manager':
        return 'bg-teal-50 text-teal-700 border-teal-200 font-semibold';
      case 'order staff':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'inventory staff':
        return 'bg-amber-50 text-amber-700 border-amber-200';

      default:
        return 'bg-stone-50 text-stone-700 border-stone-200';
    }
  };

  const formatText = (text: string) => {
    return text.replace(/_/g, ' ').toUpperCase();
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border uppercase tracking-wider',
        getStyles(),
        className
      )}
    >
      {formatText(status)}
    </span>
  );
};
