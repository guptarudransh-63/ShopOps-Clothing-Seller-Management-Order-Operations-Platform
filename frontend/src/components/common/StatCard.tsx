import React from 'react';
import { cn } from '../../utils/cn';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  onClick?: () => void;
  variant?: 'default' | 'alert' | 'highlight';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  onClick,
  variant = 'default',
}) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-white border rounded-xl p-4 transition-all duration-150',
        onClick && 'cursor-pointer hover:border-indigo-400 hover:shadow-sm',
        variant === 'alert' && 'border-amber-200 bg-amber-50/30',
        variant === 'highlight' && 'border-indigo-200 bg-indigo-50/20'
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">{title}</span>
        <div
          className={cn(
            'p-2 rounded-lg',
            variant === 'alert' ? 'bg-amber-100 text-amber-700' : 'bg-stone-100 text-stone-700'
          )}
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-2 flex items-baseline justify-between">
        <span className="text-2xl font-bold tracking-tight text-stone-900">{value}</span>
        {trend && (
          <span
            className={cn(
              'text-xs font-medium',
              trend.isPositive ? 'text-emerald-600' : 'text-rose-600'
            )}
          >
            {trend.value}
          </span>
        )}
      </div>
      {subtitle && <p className="mt-1 text-xs text-stone-500">{subtitle}</p>}
    </div>
  );
};
