import LoadingSpinner from './LoadingSpinner.jsx';

export function StatusBanner({ status, error }) {
  if (status === 'loading') return <LoadingSpinner label="Checking backend connectivity..." />;

  if (status === 'error') {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">
        Backend connection unavailable: {error}
      </div>
    );
  }

  if (status === 'degraded') {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
        Backend reachable, but the Supabase database is not configured.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">
      Backend API connected ({status})
    </div>
  );
}
