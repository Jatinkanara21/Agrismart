import React from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div className={`rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm ${className}`}>
    {children}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  accent?: 'emerald' | 'amber' | 'sky' | 'rose';
}> = ({ label, value, sublabel, icon, accent = 'emerald' }) => {
  const colors = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
    sky: 'bg-sky-50 text-sky-700 border-sky-100',
    rose: 'bg-rose-50 text-rose-700 border-rose-100',
  }[accent];

  return (
    <Card className="flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
        <p className="mt-1.5 text-2xl font-bold text-slate-900">{value}</p>
        {sublabel && <p className="mt-1 text-xs text-slate-500">{sublabel}</p>}
      </div>
      {icon && <div className={`rounded-xl border p-2.5 ${colors}`}>{icon}</div>}
    </Card>
  );
};

export const ProvenanceBadge: React.FC<{
  type: 'live' | 'historical' | 'predicted' | 'fallback';
  label?: string;
}> = ({ type, label }) => {
  const styles = {
    live: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    historical: 'bg-amber-50 text-amber-800 border-amber-200',
    predicted: 'bg-sky-50 text-sky-700 border-sky-200',
    fallback: 'bg-slate-100 text-slate-700 border-slate-300',
  }[type];

  const defaultLabels = {
    live: 'Live API Data',
    historical: 'Historical Reference',
    predicted: 'ML Prediction',
    fallback: 'Fallback Guidance',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          type === 'live'
            ? 'bg-emerald-500'
            : type === 'historical'
            ? 'bg-amber-500'
            : type === 'predicted'
            ? 'bg-sky-500'
            : 'bg-slate-500'
        }`}
      />
      {label || defaultLabels[type]}
    </span>
  );
};

export const LoadingState: React.FC<{ message?: string }> = ({ message = 'Loading data...' }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-500">
    <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
    <p className="text-sm font-medium">{message}</p>
  </div>
);

export const ErrorBanner: React.FC<{ message: string }> = ({ message }) => (
  <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
    <div>{message}</div>
  </div>
);

export const InfoBanner: React.FC<{ message: string; variant?: 'info' | 'success' }> = ({
  message,
  variant = 'info',
}) => (
  <div
    className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm ${
      variant === 'success'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
        : 'border-sky-200 bg-sky-50 text-sky-900'
    }`}
  >
    {variant === 'success' ? (
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
    ) : (
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
    )}
    <div>{message}</div>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <Card className="py-10 text-center">
    <p className="text-base font-semibold text-slate-800">{title}</p>
    <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </Card>
);
