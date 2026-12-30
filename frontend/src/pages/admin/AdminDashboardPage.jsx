import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BedDouble,
  Building2,
  CalendarRange,
  ClipboardList,
  KeyRound,
  ListOrdered,
  RefreshCw,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useApiResource } from '../../hooks/useApiResource.js';
import { analyticsApi } from '../../services/api/analytics.js';
import { bookingsApi } from '../../services/api/bookings.js';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  ErrorNotice,
  IconTile,
  MetricCard,
  PageHeader,
  Panel,
  ProgressBar,
  Skeleton,
  StatusBadge,
  TableEmpty,
} from '../../components/common/DashboardUI.jsx';
import { formatDate, formatNumber } from '../../utils/format.js';

const QUICK_LINKS = [
  { to: '/admin/bookings', label: 'Review bookings', description: 'Approve, waitlist or reject accommodation applications', icon: ClipboardList, tone: 'green' },
  { to: '/admin/allocations', label: 'Allocations & occupancy', description: 'Assign beds, record check-ins and check-outs', icon: BedDouble, tone: 'gold' },
  { to: '/admin/waiting-list', label: 'Waiting list', description: 'Prioritise students and send vacancy offers', icon: ListOrdered, tone: 'sky' },
  { to: '/admin/analytics', label: 'Analytics & reports', description: 'Compare semesters and export PDF, Excel or JSON', icon: BarChart3, tone: 'amber' },
];

export default function AdminDashboardPage() {
  const { profile } = useAuth();
  const overview = useApiResource(() => analyticsApi.overview(), []);
  const pending = useApiResource(() => bookingsApi.list({ status: 'pending', limit: 5 }), []);
  const data = overview.data;
  const totals = data?.totals ?? null;
  const bookings = data?.bookings ?? null;
  const period = data?.activePeriod ?? null;
  const pendingRows = Array.isArray(pending.data) ? pending.data : [];
  const errors = [overview.error, pending.error].filter(Boolean);
  const retryAll = () => { overview.refresh(); pending.refresh(); };

  const metrics = [
    { label: 'Students', value: totals?.students, hint: totals ? `${formatNumber(totals.verifiedStudents)} verified` : undefined, icon: Users, tone: 'green' },
    { label: 'Active hostels', value: totals?.hostels, hint: totals ? `${formatNumber(totals.rooms)} rooms` : undefined, icon: Building2, tone: 'gold' },
    { label: 'Available beds', value: totals?.availableBeds, hint: totals ? `${formatNumber(totals.beds)} total beds` : undefined, icon: BedDouble, tone: 'sky' },
    { label: 'Allocated beds', value: totals?.allocatedBeds, hint: totals ? `${formatNumber(totals.checkedIn)} checked in` : undefined, icon: KeyRound, tone: 'green' },
    { label: 'Open maintenance', value: totals?.openMaintenance, hint: 'Reported, in review and in progress', icon: Wrench, tone: 'amber' },
    { label: 'Pending bookings', value: bookings?.pending, hint: bookings ? `${formatNumber(bookings.approved)} approved` : undefined, icon: ClipboardList, tone: 'gold' },
  ];

  const occupancy = totals?.beds > 0 ? Math.round(((totals.allocatedBeds ?? 0) / totals.beds) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-ulk-900 px-6 py-7 text-white shadow-sm sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-gold-500/10 blur-2xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-white/5 blur-2xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <Avatar name={profile?.fullName} email={profile?.email} size="lg" tone="gold" />
            <div>
              <p className="eyebrow !text-gold-100">Administration portal</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                {profile?.fullName ? `Good to see you, ${profile.fullName.split(' ')[0]}` : 'Hostel operations overview'}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-6 text-white/75">
                {period ? `${period.name} · ${formatDate(period.application_start)} – ${formatDate(period.application_end)}` : 'Manage applications, allocations and residence operations across ULK-Kigali.'}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge tone="gold"><ShieldCheck className="mr-1 h-3 w-3" aria-hidden="true" /> Administrator</Badge>
                {period && <Badge tone="green">{period.academic_year} · Semester {period.semester}</Badge>}
                {bookings && <Badge tone="slate">{formatNumber(bookings.pending)} pending reviews</Badge>}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link to="/admin/bookings" className="inline-flex items-center gap-2 rounded-lg bg-gold-500 px-4 py-2.5 text-sm font-semibold text-ulk-900 shadow-sm transition hover:bg-gold-700 hover:text-white">
              Review bookings <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Button variant="ghost" className="!border !border-white/20 !text-white hover:!bg-white/10" onClick={retryAll} loading={overview.loading}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
            </Button>
          </div>
        </div>
      </section>

      <PageHeader
        eyebrow="Operations"
        title="Institutional overview"
        subtitle="Live metrics from the hostel database."
        actions={<Button variant="secondary" size="sm" onClick={retryAll}><RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Refresh data</Button>}
      />

      <ErrorNotice error={errors.length ? errors.join(' ') : null} onRetry={retryAll} />

      {overview.loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => <div key={index} className="surface p-5"><Skeleton className="h-3 w-24" /><Skeleton className="mt-4 h-8 w-16" /><Skeleton className="mt-3 h-3 w-32" /></div>)}
        </div>
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {metrics.map(({ label, value, hint, icon, tone }) => (
              <MetricCard key={label} label={label} value={value != null ? formatNumber(value) : undefined} hint={hint} icon={icon} tone={tone} />
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Occupancy" subtitle="Share of published beds currently allocated." icon={BedDouble}>
              {totals ? (
                <div className="space-y-3">
                  <div className="flex items-end justify-between">
                    <p className="text-3xl font-bold tracking-tight text-ulk-900">{occupancy}%</p>
                    <p className="text-xs text-slate-500">{formatNumber(totals.allocatedBeds)} of {formatNumber(totals.beds)} beds</p>
                  </div>
                  <ProgressBar value={occupancy} tone="green" />
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="surface-muted p-3">
                      <p className="text-[11px] text-slate-500">Available</p>
                      <p className="mt-1 text-sm font-bold text-ulk-700">{formatNumber(totals.availableBeds)}</p>
                    </div>
                    <div className="surface-muted p-3">
                      <p className="text-[11px] text-slate-500">Checked in</p>
                      <p className="mt-1 text-sm font-bold text-slate-900">{formatNumber(totals.checkedIn)}</p>
                    </div>
                  </div>
                </div>
              ) : <EmptyState compact title="No occupancy data" />}
            </Panel>

            <Panel title="Active academic period" subtitle="Application and semester calendar." icon={CalendarRange}>
              {period ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-base font-bold text-ulk-900">{period.name}</p>
                      <p className="text-xs text-slate-500">{period.academic_year} · Semester {period.semester}</p>
                    </div>
                    <StatusBadge status={period.is_active ? 'active' : 'closed'} />
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div className="surface-muted p-3"><dt className="text-slate-500">Applications open</dt><dd className="mt-1 font-semibold text-slate-900">{formatDate(period.application_start)}</dd></div>
                    <div className="surface-muted p-3"><dt className="text-slate-500">Applications close</dt><dd className="mt-1 font-semibold text-slate-900">{formatDate(period.application_end)}</dd></div>
                    <div className="surface-muted p-3"><dt className="text-slate-500">Semester starts</dt><dd className="mt-1 font-semibold text-slate-900">{formatDate(period.semester_start)}</dd></div>
                    <div className="surface-muted p-3"><dt className="text-slate-500">Semester ends</dt><dd className="mt-1 font-semibold text-slate-900">{formatDate(period.semester_end)}</dd></div>
                  </dl>
                </div>
              ) : (
                <EmptyState compact icon={CalendarRange} title="No active academic period" description="Set a period as active to open applications." action={<Link to="/admin/periods" className="text-xs font-semibold text-ulk-700 hover:underline">Manage periods →</Link>} />
              )}
            </Panel>

            <Panel title="Quick actions" subtitle="Jump to key administrative tasks." icon={ArrowRight}>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                {QUICK_LINKS.map(({ to, label, icon: Icon, tone }) => (
                  <Link key={to} to={to} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-ulk-600 hover:bg-ulk-50/50">
                    <IconTile icon={Icon} tone={tone} size="sm" />
                    <span className="flex-1 text-xs font-semibold text-slate-800 group-hover:text-ulk-800">{label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-ulk-600" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </Panel>
          </div>
        </>
      ) : null}

      <Panel
        title="Recent pending bookings"
        subtitle="Latest accommodation applications awaiting review."
        icon={ClipboardList}
        actions={<Link to="/admin/bookings" className="text-xs font-semibold text-ulk-700 hover:underline">View all bookings →</Link>}
      >
        {pending.loading ? <div className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2">Reference</th>
                  <th className="px-4 py-2">Student</th>
                  <th className="px-4 py-2">Submitted</th>
                  <th className="px-4 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{row.reference}</td>
                    <td className="px-4 py-3 text-slate-700">{row.students?.profiles?.full_name ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(row.submitted_at)}</td>
                    <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                  </tr>
                ))}
                {!pendingRows.length && <TableEmpty colSpan={4} label="No pending bookings right now." />}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
