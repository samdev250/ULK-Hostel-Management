import { useEffect } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import LoadingSpinner from './LoadingSpinner.jsx';

const STATUS_STYLES = {
  ok: { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-600' },
  connected: { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-600' },
  active: { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-600' },
  approved: { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-600' },
  resolved: { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-600' },
  checked_in: { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-600' },
  available: { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-600' },
  allocated: { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-600' },
  verified: { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-600' },
  open: { bg: 'bg-sky-50 text-sky-800 border-sky-200', dot: 'bg-sky-600' },
  in_review: { bg: 'bg-sky-50 text-sky-800 border-sky-200', dot: 'bg-sky-600' },
  in_progress: { bg: 'bg-sky-50 text-sky-800 border-sky-200', dot: 'bg-sky-600' },
  pending: { bg: 'bg-amber-50 text-amber-900 border-amber-200', dot: 'bg-amber-500' },
  reported: { bg: 'bg-amber-50 text-amber-900 border-amber-200', dot: 'bg-amber-500' },
  offered: { bg: 'bg-amber-50 text-amber-900 border-amber-200', dot: 'bg-amber-500' },
  medium: { bg: 'bg-amber-50 text-amber-900 border-amber-200', dot: 'bg-amber-500' },
  waitlisted: { bg: 'bg-violet-50 text-violet-800 border-violet-200', dot: 'bg-violet-600' },
  waiting: { bg: 'bg-violet-50 text-violet-800 border-violet-200', dot: 'bg-violet-600' },
  high: { bg: 'bg-orange-50 text-orange-900 border-orange-200', dot: 'bg-orange-600' },
  urgent: { bg: 'bg-red-50 text-red-800 border-red-200', dot: 'bg-red-600' },
  rejected: { bg: 'bg-red-50 text-red-800 border-red-200', dot: 'bg-red-600' },
  cancelled: { bg: 'bg-red-50 text-red-800 border-red-200', dot: 'bg-red-600' },
  no_show: { bg: 'bg-red-50 text-red-800 border-red-200', dot: 'bg-red-600' },
  error: { bg: 'bg-red-50 text-red-800 border-red-200', dot: 'bg-red-600' },
  out_of_service: { bg: 'bg-red-50 text-red-800 border-red-200', dot: 'bg-red-600' },
  maintenance: { bg: 'bg-amber-50 text-amber-900 border-amber-200', dot: 'bg-amber-500' },
  degraded: { bg: 'bg-amber-50 text-amber-900 border-amber-200', dot: 'bg-amber-500' },
  closed: { bg: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' },
  released: { bg: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' },
  checked_out: { bg: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' },
  early_departure: { bg: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' },
  low: { bg: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' },
  student: { bg: 'bg-ulk-50 text-ulk-800 border-ulk-200', dot: 'bg-ulk-600' },
  admin: { bg: 'bg-gold-50 text-gold-700 border-gold-100', dot: 'bg-gold-500' },
  staff: { bg: 'bg-sky-50 text-sky-800 border-sky-200', dot: 'bg-sky-600' },
};

export function StatusBadge({ status }) {
  if (!status) return <span className="text-xs text-slate-400">—</span>;
  const style = STATUS_STYLES[status] ?? { bg: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style.bg}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {String(status).replaceAll('_', ' ')}
    </span>
  );
}

export function Badge({ children, tone = 'green', className = '' }) {
  const tones = {
    green: 'bg-ulk-50 text-ulk-800 border-ulk-200',
    gold: 'bg-gold-50 text-gold-700 border-gold-100',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
    red: 'bg-red-50 text-red-800 border-red-200',
    amber: 'bg-amber-50 text-amber-900 border-amber-200',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone] ?? tones.green} ${className}`}>
      {children}
    </span>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions, badge }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-ulk-900 sm:text-[28px]">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, icon: Icon, actions, children, className = '', bodyClass = '', noPadding = false }) {
  return (
    <section className={`surface overflow-hidden ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            {Icon && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ulk-50 text-ulk-700">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
            <div>
              {title && <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-xs leading-5 text-slate-500">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={noPadding ? '' : `p-5 sm:p-6 ${bodyClass}`}>{children}</div>
    </section>
  );
}

const METRIC_TONES = {
  green: { icon: 'bg-ulk-50 text-ulk-700', border: 'border-t-ulk-600', value: 'text-ulk-900' },
  gold: { icon: 'bg-gold-50 text-gold-700', border: 'border-t-gold-500', value: 'text-slate-900' },
  sky: { icon: 'bg-sky-50 text-sky-700', border: 'border-t-sky-500', value: 'text-slate-900' },
  amber: { icon: 'bg-amber-50 text-amber-700', border: 'border-t-amber-500', value: 'text-slate-900' },
  slate: { icon: 'bg-slate-100 text-slate-700', border: 'border-t-slate-400', value: 'text-slate-900' },
};

export function MetricCard({ label, value, hint, icon: Icon, tone = 'green' }) {
  const palette = METRIC_TONES[tone] ?? METRIC_TONES.green;
  return (
    <div className={`surface border-t-2 ${palette.border} p-5`}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</span>
        {Icon && (
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${palette.icon}`}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className={`mt-3 truncate text-[26px] font-bold leading-tight tracking-tight ${palette.value}`} title={typeof value === 'string' ? value : undefined}>
        {value ?? '—'}
      </p>
      {hint && <p className="mt-1.5 text-xs leading-5 text-slate-500">{hint}</p>}
    </div>
  );
}

export function ErrorNotice({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900" role="alert">
      <span className="inline-flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
        <span>{error}</span>
      </span>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Retry
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing to show yet', description, action, compact = false }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-center ${compact ? 'px-4 py-6' : 'px-6 py-10'}`}>
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-ulk-600 shadow-sm ring-1 ring-slate-200">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <h3 className="mt-3 text-sm font-semibold text-slate-900">{title}</h3>
      {description && <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingBlock({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-slate-500">
      <LoadingSpinner label={label} />
      <p className="text-xs">{label}</p>
    </div>
  );
}

export function Skeleton({ className = 'h-4 w-full' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function Feedback({ message, type = 'success', onDismiss }) {
  if (!message) return null;
  const isError = type === 'error';
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${isError ? 'border-red-200 bg-red-50 text-red-900' : 'border-emerald-200 bg-emerald-50 text-emerald-900'}`}
      role={isError ? 'alert' : 'status'}
    >
      <span className="inline-flex items-center gap-2.5">
        {isError
          ? <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          : <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />}
        {message}
      </span>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss message" className="rounded-md p-1 hover:bg-black/5">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function Field({ label, hint, required, children }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-700">
        {label}{required && <span className="ml-0.5 text-red-500">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Button({ variant = 'primary', size = 'md', loading = false, className = '', children, disabled, ...props }) {
  const variants = {
    primary: 'bg-ulk-700 text-white shadow-sm hover:bg-ulk-600',
    secondary: 'border border-slate-300 bg-white text-slate-700 hover:border-ulk-600 hover:bg-ulk-50 hover:text-ulk-800',
    danger: 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
    ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    gold: 'bg-gold-500 text-ulk-900 shadow-sm hover:bg-gold-700 hover:text-white',
  };
  const sizes = { sm: 'px-2.5 py-1.5 text-xs', md: 'px-4 py-2 text-sm', lg: 'px-5 py-2.5 text-sm' };
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant] ?? variants.primary} ${sizes[size] ?? sizes.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Spinner({ className = '' }) {
  return <Loader2 className={`h-4 w-4 animate-spin ${className}`} aria-hidden="true" />;
}

export function TextInput({ className = '', ...props }) {
  return (
    <input
      className={`mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-ulk-600 focus:ring-2 focus:ring-ulk-600/15 ${className}`}
      {...props}
    />
  );
}

export function SelectInput({ className = '', children, ...props }) {
  return (
    <select
      className={`mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-ulk-600 focus:ring-2 focus:ring-ulk-600/15 ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function TextArea({ className = '', ...props }) {
  return (
    <textarea
      className={`mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-ulk-600 focus:ring-2 focus:ring-ulk-600/15 ${className}`}
      {...props}
    />
  );
}

export function TableEmpty({ colSpan, label = 'No records found.' }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-sm text-slate-500">{label}</td>
    </tr>
  );
}

export function Avatar({ name, email, size = 'md', tone = 'green' }) {
  const label = name || email || 'U';
  const initials = label.trim().split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('') || 'U';
  const tones = {
    green: 'bg-ulk-100 text-ulk-800 ring-ulk-200',
    gold: 'bg-gold-100 text-gold-700 ring-gold-100',
    slate: 'bg-slate-200 text-slate-700 ring-slate-300',
  };
  const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-12 w-12 text-base' };
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ring-1 ${tones[tone] ?? tones.green} ${sizes[size] ?? sizes.md}`} aria-hidden="true">
      {initials}
    </span>
  );
}

export function IconTile({ icon: Icon, tone = 'green', size = 'md' }) {
  const tones = {
    green: 'bg-ulk-50 text-ulk-700',
    gold: 'bg-gold-50 text-gold-700',
    sky: 'bg-sky-50 text-sky-700',
    amber: 'bg-amber-50 text-amber-700',
    slate: 'bg-slate-100 text-slate-700',
  };
  const sizes = { sm: 'h-8 w-8 rounded-lg', md: 'h-10 w-10 rounded-xl', lg: 'h-12 w-12 rounded-2xl' };
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${tones[tone] ?? tones.green} ${sizes[size] ?? sizes.md}`}>
      <Icon className={size === 'lg' ? 'h-5 w-5' : 'h-4 w-4'} aria-hidden="true" />
    </span>
  );
}

export function Modal({ open, onClose, title, subtitle, children, actions, maxWidth = 'max-w-2xl' }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ulk-900/50 p-4 backdrop-blur-[2px] sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`my-6 w-full ${maxWidth} overflow-hidden rounded-2xl bg-white shadow-2xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ulk-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
        {actions && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4">{actions}</div>}
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange, className = '' }) {
  return (
    <div className={`flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 ${className}`} role="tablist">
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${active ? 'bg-ulk-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
          >
            {tab.icon && <tab.icon className="h-3.5 w-3.5" aria-hidden="true" />}
            {tab.label}
            {tab.count !== undefined && (
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Timeline({ items, emptyLabel = 'No activity recorded yet.' }) {
  if (!items.length) return <EmptyState compact title="No activity" description={emptyLabel} />;
  return (
    <ol className="relative space-y-0">
      {items.map((item, index) => (
        <li key={item.id ?? index} className="relative flex gap-4 pb-5 last:pb-0">
          {index < items.length - 1 && <span className="absolute left-[11px] top-6 h-[calc(100%-1rem)] w-px bg-slate-200" aria-hidden="true" />}
          <span className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${item.tone === 'green' ? 'bg-ulk-600 text-white' : item.tone === 'gold' ? 'bg-gold-500 text-ulk-900' : 'bg-slate-200 text-slate-600'}`}>
            {item.icon
              ? <item.icon className="h-3 w-3" aria-hidden="true" />
              : <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">{item.title}</p>
              {item.time && <span className="text-xs text-slate-400">{item.time}</span>}
            </div>
            {item.description && <p className="mt-0.5 text-xs leading-5 text-slate-600">{item.description}</p>}
            {item.badge && <div className="mt-1.5">{item.badge}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ProgressBar({ value, max = 100, tone = 'green', className = '' }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (Number(value) / Number(max)) * 100)) : 0;
  const tones = { green: 'bg-ulk-600', gold: 'bg-gold-500', amber: 'bg-amber-500', sky: 'bg-sky-500' };
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-slate-100 ${className}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full transition-all duration-500 ${tones[tone] ?? tones.green}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
