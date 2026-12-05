import React from 'react';
import { cn } from '../../utils/cn';

/**
 * Reusable Badge component for status, tags, and metrics
 */
export const Badge = ({
  children,
  variant = 'default',
  size = 'md',
  className = '',
  icon: Icon,
}) => {
  const baseStyles = 'inline-flex items-center gap-1 font-medium rounded-md tracking-wide uppercase';

  const variants = {
    default: 'bg-slate-100 text-slate-800 border border-slate-300',
    primary: 'bg-slate-900 text-white border border-slate-900',
    success: 'bg-emerald-50 text-emerald-800 border border-emerald-300/80',
    emerald: 'bg-emerald-50 text-emerald-800 border border-emerald-300/80',
    warning: 'bg-amber-50 text-amber-900 border border-amber-300/80',
    amber: 'bg-amber-50 text-amber-900 border border-amber-300/80 font-semibold',
    danger: 'bg-red-50 text-red-800 border border-red-300/80',
    rose: 'bg-red-50 text-red-800 border border-red-300/80',
    info: 'bg-blue-50 text-blue-800 border border-blue-300/80',
    blue: 'bg-blue-50 text-blue-800 border border-blue-300/80',
    purple: 'bg-purple-50 text-purple-800 border border-purple-300/80',
    neutral: 'bg-slate-100 text-slate-700 border border-slate-300',
    slate: 'bg-slate-100 text-slate-700 border border-slate-300',
    outline: 'bg-white text-slate-700 border border-slate-300',
  };

  const sizes = {
    xs: 'text-[10px] px-1.5 py-0.5 leading-tight',
    sm: 'text-[10px] px-1.5 py-0.5 leading-tight',
    md: 'text-xs px-2 py-0.5 leading-snug',
    lg: 'text-xs px-2.5 py-1 leading-normal font-semibold',
  };

  return (
    <span className={cn(baseStyles, variants[variant], sizes[size], className)}>
      {Icon && <Icon className="w-3 h-3 shrink-0" />}
      {children}
    </span>
  );
};
