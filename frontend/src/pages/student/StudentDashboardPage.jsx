import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  MapPin,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useApiResource } from '../../hooks/useApiResource.js';
import { studentsApi } from '../../services/api/students.js';
import { allocationsApi, bookingsApi } from '../../services/api/bookings.js';
import { academicPeriodsApi, hostelsApi } from '../../services/api/catalog.js';
import { notificationsApi } from '../../services/api/operations.js';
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
  StatusBadge,
  Timeline,
} from '../../components/common/DashboardUI.jsx';
import { CAMPUS_GALLERY } from '../../constants/media.js';
import { formatDate, formatNumber, genderLabel, titleCase } from '../../utils/format.js';

const QUICK_LINKS = [
  { to: '/student/hostels', label: 'Discover hostels', description: 'Compare residences, facilities and bed availability', icon: Building2, tone: 'green' },
  { to: '/student/bookings', label: 'My applications', description: 'Submit, track and manage accommodation requests', icon: ClipboardList, tone: 'gold' },
  { to: '/student/allocation', label: 'Allocation & waiting list', description: 'View your bed placement and vacancy offers', icon: BedDouble, tone: 'sky' },
  { to: '/student/maintenance', label: 'Maintenance', description: 'Report and follow up on residence issues', icon: Wrench, tone: 'amber' },
];

const APPLICATION_STEPS = [
  { key: 'submitted', label: 'Submitted', icon: FileText },
  { key: 'review', label: 'Under review', icon: ClipboardList },
  { key: 'decision', label: 'Decision', icon: CheckCircle2 },
  { key: 'allocation', label: 'Allocation', icon: BedDouble },
];

function applicationStepIndex(status, hasAllocation) {
  if (hasAllocation) return 3;
  if (status === 'approved') return 3;
  if (status === 'waitlisted') return 2;
  if (status === 'pending') return 1;
  return 0;
}

function windowProgress(period) {
  const start = new Date(period?.application_start).getTime();
  const end = new Date(period?.application_end).getTime();
  const now = Date.now();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
}

export default function StudentDashboardPage() {
  const { profile } = useAuth();
  const student = useApiResource(() => studentsApi.me(), []);
  const bookings = useApiResource(() => bookingsApi.list({ limit: 5 }), []);
  const allocations = useApiResource(() => allocationsApi.list({ limit: 5 }), []);
  const hostels = useApiResource(() => hostelsApi.list({ limit: 100 }), []);
  const period = useApiResource(() => academicPeriodsApi.active(), []);
  const notifications = useApiResource(() => notificationsApi.list({ limit: 5 }), []);

  const resources = [student, bookings, allocations, hostels, period, notifications];
  const errors = resources.map((item) => item.error).filter(Boolean);
  const retryAll = () => resources.forEach((item) => item.refresh());

  const bookingItems = Array.isArray(bookings.data) ? bookings.data : [];
  const allocationItems = Array.isArray(allocations.data) ? allocations.data : [];
  const hostelItems = Array.isArray(hostels.data) ? hostels.data : [];
  const notificationItems = Array.isArray(notifications.data) ? notifications.data : [];
  const activeBooking = bookingItems.find((item) => ['pending', 'approved', 'waitlisted'].includes(item.status)) ?? bookingItems[0];
  const activeAllocation = allocationItems.find((item) => item.status === 'active');
  const availabilityRows = hostelItems.map((item) => item.availability).filter(Boolean);
  const availableBeds = availabilityRows.length
    ? formatNumber(availabilityRows.reduce((sum, row) => sum + Number(row.available_beds ?? 0), 0))
    : '—';
  const unreadCount = notifications.data ? formatNumber(notificationItems.filter((item) => !item.is_read).length) : '—';
  const verified = Boolean(student.data?.profiles?.is_verified || profile?.isVerified);
  const progress = windowProgress(period.data);
  const stepIndex = activeBooking ? applicationStepIndex(activeBooking.status, Boolean(activeAllocation)) : -1;

  const checklist = [
    { label: 'Complete your student profile', done: Boolean(student.data), to: '/student/profile' },
    { label: 'Submit an accommodation application', done: bookingItems.length > 0, to: '/student/bookings' },
    { label: 'Confirm your bed allocation', done: Boolean(activeAllocation), to: '/student/allocation' },
  ];
  const completedSteps = checklist.filter((item) => item.done).length;

  const primaryAction = !student.data
    ? { to: '/student/profile', label: 'Complete student profile' }
    : !activeBooking
      ? { to: '/student/bookings', label: 'Start an application' }
      : { to: '/student/allocation', label: 'View allocation' };

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-ulk-900 px-6 py-7 text-white shadow-sm sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-gold-500/10 blur-2xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-white/5 blur-2xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <Avatar name={profile?.fullName} email={profile?.email} size="lg" tone="gold" />
            <div>
              <p className="eyebrow !text-gold-100">Student portal</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                {profile?.fullName ? `Welcome back, ${profile.fullName.split(' ')[0]}` : 'Welcome to ULK Hostels'}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-6 text-white/75">
                {period.data
                  ? `${period.data.name} · Applications ${formatDate(period.data.application_start)} – ${formatDate(period.data.application_end)}`
                  : 'Track your accommodation application, allocation and residence services in one place.'}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge tone={verified ? 'green' : 'gold'}>
                  {verified ? <ShieldCheck className="mr-1 h-3 w-3" aria-hidden="true" /> : null}
                  {verified ? 'Verified student' : 'Verification pending'}
                </Badge>
                {activeBooking && <StatusBadge status={activeBooking.status} />}
                {period.data && <Badge tone="slate">{titleCase(period.data.applicationState ?? 'active')} applications</Badge>}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link to={primaryAction.to} className="inline-flex items-center gap-2 rounded-lg bg-gold-500 px-4 py-2.5 text-sm font-semibold text-ulk-900 shadow-sm transition hover:bg-gold-700 hover:text-white">
              {primaryAction.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/student/hostels" className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20">
              Explore hostels
            </Link>
          </div>
        </div>
      </section>

      <PageHeader
        eyebrow="Overview"
        title="Your accommodation at a glance"
        subtitle="Live information from the ULK hostel service."
        actions={<Button variant="secondary" size="sm" onClick={retryAll}><Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Refresh</Button>}
      />

      <ErrorNotice error={errors.length ? errors.join(' ') : null} onRetry={retryAll} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Application status"
          value={activeBooking ? titleCase(activeBooking.status).replaceAll('_', ' ') : '—'}
          hint={activeBooking ? activeBooking.reference : 'No applications yet'}
          icon={ClipboardList}
          tone="green"
        />
        <MetricCard
          label="Available beds"
          value={availableBeds}
          hint={availabilityRows.length ? `Across ${hostelItems.length} published hostels` : 'Bed availability not published'}
          icon={BedDouble}
          tone="gold"
        />
        <MetricCard
          label="Active session"
          value={period.data?.name ?? '—'}
          hint={period.data ? `${formatDate(period.data.application_start)} – ${formatDate(period.data.application_end)}` : 'No active period'}
          icon={CalendarDays}
          tone="sky"
        />
        <MetricCard
          label="Unread notifications"
          value={unreadCount}
          hint={`${notificationItems.length} recent notification${notificationItems.length === 1 ? '' : 's'}`}
          icon={Bell}
          tone="amber"
        />
      </div>

      {completedSteps < checklist.length && !student.loading && (
        <Panel title="Getting started" subtitle={`${completedSteps} of ${checklist.length} steps complete`} icon={CheckCircle2}
          actions={<span className="text-xs font-semibold text-ulk-700">{Math.round((completedSteps / checklist.length) * 100)}%</span>}>
          <ProgressBar value={completedSteps} max={checklist.length} className="mb-4" />
          <div className="grid gap-2 sm:grid-cols-3">
            {checklist.map((step, index) => (
              <Link key={step.label} to={step.to}
                className={`flex items-center gap-3 rounded-xl border p-3 text-xs font-medium transition ${step.done ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900' : 'border-slate-200 bg-white text-slate-700 hover:border-ulk-600 hover:bg-ulk-50'}`}>
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${step.done ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {step.done ? '✓' : index + 1}
                </span>
                {step.label}
              </Link>
            ))}
          </div>
        </Panel>
      )}

      {activeBooking && (
        <Panel title="Application progress" subtitle={`Reference ${activeBooking.reference}`} icon={ClipboardList}>
          <div className="grid gap-3 sm:grid-cols-4">
            {APPLICATION_STEPS.map((step, index) => {
              const reached = index <= stepIndex;
              const current = index === stepIndex;
              return (
                <div key={step.key} className={`flex items-center gap-3 rounded-xl border p-3 ${current ? 'border-ulk-600 bg-ulk-50' : reached ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-200 bg-slate-50/60'}`}>
                  <IconTile icon={step.icon} tone={reached ? 'green' : 'slate'} size="sm" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Step {index + 1}</p>
                    <p className={`text-xs font-semibold ${reached ? 'text-ulk-900' : 'text-slate-500'}`}>{step.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      {activeAllocation && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ulk-200 bg-ulk-50 px-6 py-5">
          <div className="flex items-center gap-3">
            <IconTile icon={BedDouble} tone="green" size="lg" />
            <div>
              <p className="eyebrow">Confirmed allocation</p>
              <p className="mt-0.5 text-base font-bold text-ulk-900">
                {activeAllocation.beds?.rooms?.hostels?.name ?? 'Hostel'} · Room {activeAllocation.beds?.rooms?.room_number ?? '—'} · Bed {activeAllocation.beds?.bed_label ?? '—'}
              </p>
              <p className="mt-0.5 text-xs text-ulk-700">Allocated {formatDate(activeAllocation.allocated_at)}</p>
            </div>
          </div>
          <Link to="/student/allocation" className="inline-flex items-center gap-1.5 text-xs font-semibold text-ulk-800 hover:underline">
            View details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Application window" subtitle="Dates published for the active academic period." icon={CalendarDays} className="lg:col-span-1">
          {period.loading ? <div className="space-y-3"><div className="skeleton h-4 w-2/3" /><div className="skeleton h-20 w-full" /></div> : !period.data ? (
            <EmptyState compact title="No active period" description="Application dates appear once an academic period is active." />
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-50 p-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Applications open</span>
                  <StatusBadge status={period.data.applicationState} />
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">{formatDate(period.data.application_start)}</p>
                <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                  <span>Applications close</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">{formatDate(period.data.application_end)}</p>
                {progress !== null && <ProgressBar value={progress} tone="gold" className="mt-4" />}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="surface-muted p-3">
                  <p className="text-[11px] font-medium text-slate-500">Semester starts</p>
                  <p className="mt-1 text-xs font-semibold text-slate-900">{formatDate(period.data.semester_start)}</p>
                </div>
                <div className="surface-muted p-3">
                  <p className="text-[11px] font-medium text-slate-500">Semester ends</p>
                  <p className="mt-1 text-xs font-semibold text-slate-900">{formatDate(period.data.semester_end)}</p>
                </div>
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Quick actions" subtitle="Common tasks in your student portal." icon={Sparkles} className="lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-2">
            {QUICK_LINKS.map(({ to, label, description, icon: Icon, tone }) => (
              <Link key={to} to={to}
                className="group flex items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-ulk-600 hover:bg-ulk-50/40">
                <IconTile icon={Icon} tone={tone} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 group-hover:text-ulk-800">{label}</p>
                    <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-ulk-600" aria-hidden="true" />
                  </div>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
                </div>
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      {hostelItems.length > 0 && (
        <Panel title="Featured residences" subtitle="Published hostels with live bed availability."
          actions={<Link to="/student/hostels" className="text-xs font-semibold text-ulk-700 hover:underline">View all hostels →</Link>} icon={Building2}>
          <div className="grid gap-4 md:grid-cols-3">
            {hostelItems.slice(0, 3).map((hostel, index) => {
              const image = hostel.hostel_images?.[0]?.url ?? CAMPUS_GALLERY[index % CAMPUS_GALLERY.length].src;
              const availability = hostel.availability;
              return (
                <div key={hostel.id} className="overflow-hidden rounded-xl border border-slate-200">
                  <img src={image} alt={hostel.name} className="h-28 w-full object-cover" />
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold text-slate-900">{hostel.name}</h3>
                      <Badge tone="slate">{genderLabel(hostel.gender_policy)}</Badge>
                    </div>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3 w-3" aria-hidden="true" />{hostel.location || hostel.campus_zone || '—'}</p>
                    <p className="mt-3 text-xs font-medium text-ulk-700">
                      {availability ? `${formatNumber(availability.available_beds)} / ${formatNumber(availability.total_beds)} beds free` : 'Availability not published'}
                    </p>
                    {availability?.total_beds > 0 && <ProgressBar value={availability.available_beds} max={availability.total_beds} className="mt-2" />}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Recent applications" subtitle="Your latest submitted requests."
          actions={<Link to="/student/bookings" className="text-xs font-semibold text-ulk-700 hover:underline">View all →</Link>} icon={ClipboardList}>
          {bookings.loading ? <div className="space-y-3"><div className="skeleton h-12 w-full" /><div className="skeleton h-12 w-full" /></div> : bookingItems.length === 0 ? (
            <EmptyState compact title="No applications" description="Submit an application from the bookings page." action={<Link to="/student/bookings" className="text-xs font-semibold text-ulk-700 hover:underline">Start application →</Link>} />
          ) : (
            <ul className="divide-y divide-slate-100">
              {bookingItems.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{item.reference}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{item.academic_periods?.name ?? '—'} · {formatDate(item.submitted_at)}</p>
                  </div>
                  <StatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent notifications" subtitle="Latest updates on your account."
          actions={<Link to="/student/notifications" className="text-xs font-semibold text-ulk-700 hover:underline">View all →</Link>} icon={Bell}>
          {notifications.loading ? <div className="space-y-3"><div className="skeleton h-12 w-full" /><div className="skeleton h-12 w-full" /></div> : notificationItems.length === 0 ? (
            <EmptyState compact icon={Bell} title="No notifications" description="Updates about applications and allocations will appear here." />
          ) : (
            <Timeline items={notificationItems.slice(0, 4).map((item) => ({
              id: item.id,
              title: item.title,
              description: item.body,
              time: formatDate(item.created_at),
              tone: item.is_read ? 'slate' : 'green',
              badge: <StatusBadge status={item.type} />,
            }))} />
          )}
        </Panel>
      </div>
    </div>
  );
}
