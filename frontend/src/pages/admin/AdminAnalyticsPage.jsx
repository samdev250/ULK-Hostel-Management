import { useState } from 'react';
import {
  BarChart3,
  BedDouble,
  Building2,
  ClipboardList,
  Download,
  FileText,
  RefreshCw,
  Users,
  Wrench,
} from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { analyticsApi, reportsApi } from '../../services/api/analytics.js';
import {
  Button,
  EmptyState,
  ErrorNotice,
  Feedback,
  Field,
  IconTile,
  MetricCard,
  PageHeader,
  Panel,
  ProgressBar,
  SelectInput,
  Skeleton,
  StatusBadge,
} from '../../components/common/DashboardUI.jsx';
import { formatNumber } from '../../utils/format.js';

const BREAKDOWN_TONES = {
  pending: 'amber',
  approved: 'green',
  rejected: 'sky',
  cancelled: 'gold',
  waitlisted: 'gold',
};

const EXPORT_FORMATS = [
  { format: 'json', label: 'JSON', description: 'Preview structured report data', icon: FileText, tone: 'slate', variant: 'secondary' },
  { format: 'pdf', label: 'PDF', description: 'Download a formatted document', icon: Download, tone: 'gold', variant: 'primary' },
  { format: 'excel', label: 'Excel', description: 'Download a spreadsheet', icon: BarChart3, tone: 'green', variant: 'primary' },
];

function saveBlob(payload, filename) {
  const raw = payload instanceof Blob ? payload : (payload?.data ?? payload);
  const blob = raw instanceof Blob ? raw : new Blob([raw]);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function AdminAnalyticsPage() {
  const [periodId, setPeriodId] = useState('');
  const [jsonPreview, setJsonPreview] = useState(null);
  const [exporting, setExporting] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const overview = useApiResource(() => analyticsApi.overview(), []);
  const comparison = useApiResource(() => analyticsApi.semesterComparison(), []);

  const data = overview.data;
  const totals = data?.totals ?? null;
  const bookings = data?.bookings ?? null;
  const periods = Array.isArray(data?.periods) ? data.periods : [];
  const comparisonRows = Array.isArray(comparison.data) ? comparison.data : [];
  const maxBookings = bookings?.total > 0 ? bookings.total : 0;

  const kpis = [
    {
      label: 'Students',
      value: totals?.students,
      hint: totals?.verifiedStudents != null ? `${formatNumber(totals.verifiedStudents)} verified` : undefined,
      icon: Users,
      tone: 'green',
    },
    {
      label: 'Active hostels',
      value: totals?.hostels,
      hint: totals?.rooms != null ? `${formatNumber(totals.rooms)} rooms` : undefined,
      icon: Building2,
      tone: 'gold',
    },
    {
      label: 'Available beds',
      value: totals?.availableBeds,
      hint: totals?.beds != null ? `${formatNumber(totals.beds)} total beds` : undefined,
      icon: BedDouble,
      tone: 'sky',
    },
    {
      label: 'Allocated beds',
      value: totals?.allocatedBeds,
      hint: totals?.checkedIn != null ? `${formatNumber(totals.checkedIn)} checked in` : undefined,
      icon: BedDouble,
      tone: 'green',
    },
    {
      label: 'Total bookings',
      value: bookings?.total,
      hint: bookings?.approved != null ? `${formatNumber(bookings.approved)} approved` : undefined,
      icon: ClipboardList,
      tone: 'gold',
    },
    {
      label: 'Open maintenance',
      value: totals?.openMaintenance,
      hint: 'Reported, in review and in progress',
      icon: Wrench,
      tone: 'amber',
    },
  ];

  const breakdown = ['pending', 'approved', 'rejected', 'cancelled', 'waitlisted'].map((key) => {
    const count = Number(bookings?.[key] ?? 0);
    return { key, count, percent: maxBookings ? Math.round((count / maxBookings) * 100) : 0 };
  });

  async function runExport(format) {
    setExporting(format);
    setFeedback(null);
    try {
      const params = { periodId: periodId || undefined };
      if (format === 'json') {
        const result = await reportsApi.exportJson(params);
        setJsonPreview(JSON.stringify(result?.data ?? result, null, 2));
        setFeedback({ type: 'success', message: 'JSON report generated.' });
      } else {
        const result = await reportsApi.exportFile(format, params);
        saveBlob(result, format === 'pdf' ? 'ulk-hostel-report.pdf' : 'ulk-hostel-report.xlsx');
        setFeedback({ type: 'success', message: `${format === 'pdf' ? 'PDF' : 'Excel'} report downloaded.` });
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setExporting(null);
    }
  }

  const retryAll = () => { overview.refresh(); comparison.refresh(); };
  const errors = [overview.error, comparison.error].filter(Boolean);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reporting"
        title="Analytics & reports"
        subtitle="Institution-wide accommodation metrics, semester trends and report exports."
        actions={(
          <Button variant="secondary" size="sm" loading={overview.loading || comparison.loading} onClick={retryAll}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Refresh
          </Button>
        )}
      />

      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />
      <ErrorNotice error={errors.join(' · ') || null} onRetry={retryAll} />

      {overview.loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="surface p-5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-4 h-8 w-16" />
              <Skeleton className="mt-3 h-3 w-32" />
            </div>
          ))}
        </div>
      ) : data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {kpis.map(({ label, value, hint, icon, tone }) => (
            <MetricCard
              key={label}
              label={label}
              value={value != null ? formatNumber(value) : undefined}
              hint={hint}
              icon={icon}
              tone={tone}
            />
          ))}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Bookings breakdown"
          subtitle={bookings ? `${formatNumber(bookings.total)} total applications` : 'Distribution by decision status'}
          icon={BarChart3}
        >
          {overview.loading && !bookings ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}
            </div>
          ) : bookings ? (
            <div className="space-y-3">
              {breakdown.map(({ key, count, percent }) => (
                <div key={key} className="surface-muted p-3.5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={key} />
                    <span className="text-xs font-semibold text-slate-900">
                      {formatNumber(count)} <span className="font-normal text-slate-500">({percent}%)</span>
                    </span>
                  </div>
                  <ProgressBar value={percent} tone={BREAKDOWN_TONES[key] ?? 'green'} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState compact icon={BarChart3} title="Bookings data unavailable" description="Refresh analytics to load the latest breakdown." />
          )}
        </Panel>

        <Panel
          title="Export reports"
          subtitle="Download reports for all periods or a specific academic period"
          icon={Download}
        >
          <div className="surface-muted space-y-3 p-4">
            <p className="eyebrow">Report scope</p>
            <Field label="Academic period" hint="Leave as all periods to include every configured semester.">
              <SelectInput value={periodId} onChange={(event) => setPeriodId(event.target.value)}>
                <option value="">All periods</option>
                {periods.map((period) => <option key={period.id} value={period.id}>{period.name}</option>)}
              </SelectInput>
            </Field>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {EXPORT_FORMATS.map(({ format, label, description, icon, tone, variant }) => (
              <div key={format} className="surface-muted flex flex-col justify-between gap-3 p-4">
                <div className="flex items-start gap-3">
                  <IconTile icon={icon} tone={tone} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{label}</p>
                    <p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p>
                  </div>
                </div>
                <Button
                  variant={variant}
                  size="sm"
                  loading={exporting === format}
                  disabled={Boolean(exporting)}
                  onClick={() => runExport(format)}
                >
                  {exporting === format ? 'Preparing…' : `Export ${label}`}
                </Button>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="Semester comparison" subtitle="Bookings and active allocations by academic period" icon={ClipboardList}>
        {comparison.loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}
          </div>
        ) : comparisonRows.length ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">Academic year</th>
                  <th className="px-4 py-3">Semester</th>
                  <th className="px-4 py-3 text-right">Total bookings</th>
                  <th className="px-4 py-3 text-right">Approved</th>
                  <th className="px-4 py-3 text-right">Rejected</th>
                  <th className="px-4 py-3 text-right">Active allocations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {comparisonRows.map((row) => (
                  <tr key={row.periodId ?? row.id} className="transition hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{row.name}</td>
                    <td className="px-4 py-3 text-slate-600">{row.academicYear ?? row.academic_year}</td>
                    <td className="px-4 py-3 text-slate-600">{row.semester}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">{formatNumber(row.totalBookings)}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{formatNumber(row.approvedBookings)}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{formatNumber(row.rejectedBookings)}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{formatNumber(row.activeAllocations)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            compact
            icon={BarChart3}
            title="No semester comparison data"
            description="Refresh analytics to load comparison figures for configured periods."
            action={<Button variant="secondary" size="sm" onClick={retryAll}>Refresh data</Button>}
          />
        )}
      </Panel>

      {jsonPreview && (
        <Panel
          title="JSON report preview"
          subtitle="Structured report generated from the selected academic period."
          icon={FileText}
          actions={<Button variant="secondary" size="sm" onClick={() => setJsonPreview(null)}>Clear preview</Button>}
        >
          <pre className="max-h-96 overflow-auto rounded-xl bg-ulk-900 p-4 text-xs leading-5 text-slate-100">{jsonPreview}</pre>
        </Panel>
      )}
    </div>
  );
}
