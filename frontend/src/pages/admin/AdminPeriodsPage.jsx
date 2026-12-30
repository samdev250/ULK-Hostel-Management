import { useState } from 'react';
import { CalendarDays, CalendarRange, CheckCircle2, Plus, RefreshCw } from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { academicPeriodsApi } from '../../services/api/catalog.js';
import {
  Badge,
  Button,
  EmptyState,
  ErrorNotice,
  Feedback,
  Field,
  IconTile,
  Modal,
  PageHeader,
  Panel,
  SelectInput,
  Skeleton,
  StatusBadge,
  Tabs,
  TextInput,
} from '../../components/common/DashboardUI.jsx';
import { formatDate, formatNumber } from '../../utils/format.js';

const INITIAL_FORM = {
  name: '',
  academicYear: '',
  semester: '1',
  applicationStart: '',
  applicationEnd: '',
  semesterStart: '',
  semesterEnd: '',
  isActive: false,
};

export default function AdminPeriodsPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [filter, setFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [pendingId, setPendingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const periods = useApiResource(() => academicPeriodsApi.list({ limit: 100 }), []);
  const rows = Array.isArray(periods.data) ? periods.data : [];
  const activeCount = rows.filter((period) => period.is_active).length;
  const displayRows = filter === 'all'
    ? rows
    : rows.filter((period) => Boolean(period.is_active) === (filter === 'active'));
  const tabs = [
    { id: 'all', label: 'All periods', count: rows.length },
    { id: 'active', label: 'Active', count: activeCount },
    { id: 'inactive', label: 'Inactive', count: rows.length - activeCount },
  ];

  async function runAction(action, successText, after) {
    setBusy(true);
    setFeedback(null);
    try {
      await action();
      setFeedback({ type: 'success', message: successText });
      after?.();
      await periods.refresh();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  }

  function submitPeriod(event) {
    event.preventDefault();
    const payload = {
      name: form.name.trim(),
      academicYear: form.academicYear.trim(),
      semester: Number(form.semester),
      applicationStart: form.applicationStart,
      applicationEnd: form.applicationEnd,
      semesterStart: form.semesterStart,
      semesterEnd: form.semesterEnd,
      isActive: form.isActive,
    };
    runAction(() => academicPeriodsApi.create(payload), 'Academic period created.', () => {
      setForm(INITIAL_FORM);
      setShowCreate(false);
    });
  }

  async function activatePeriod(period) {
    setPendingId(period.id);
    try {
      await runAction(
        () => academicPeriodsApi.update(period.id, { isActive: true }),
        `${period.name} set as active period.`,
      );
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Calendar"
        title="Academic periods"
        subtitle="Configure semesters, application windows and the active period for accommodation requests."
        actions={(
          <>
            <Button variant="secondary" size="sm" loading={periods.loading} onClick={() => periods.refresh()}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Refresh
            </Button>
            <Button size="sm" onClick={() => setShowCreate(true)}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> New academic period
            </Button>
          </>
        )}
      />

      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />

      <Tabs tabs={tabs} value={filter} onChange={setFilter} />

      <Panel
        title="Configured periods"
        subtitle={`${formatNumber(displayRows.length)} of ${formatNumber(rows.length)} academic period${rows.length === 1 ? '' : 's'}`}
        icon={CalendarRange}
      >
        <ErrorNotice error={periods.error} onRetry={periods.refresh} />

        {periods.loading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="surface-muted space-y-3 p-5">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-8 w-28" />
              </div>
            ))}
          </div>
        ) : displayRows.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {displayRows.map((period) => (
              <div
                key={period.id}
                className={`surface flex flex-col gap-4 p-5 ${period.is_active ? 'border-ulk-600 ring-1 ring-ulk-200' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <IconTile icon={CalendarRange} tone={period.is_active ? 'green' : 'slate'} size="lg" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{period.name}</h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {period.academic_year} · Semester {period.semester}
                      </p>
                    </div>
                  </div>
                  {period.is_active ? <StatusBadge status="active" /> : <Badge tone="slate">Inactive</Badge>}
                </div>

                <div className="surface-muted space-y-2.5 p-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> Applications
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatDate(period.application_start)} – {formatDate(period.application_end)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
                    <span className="text-slate-500">Semester dates</span>
                    <span className="font-semibold text-slate-900">
                      {formatDate(period.semester_start)} – {formatDate(period.semester_end)}
                    </span>
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between gap-2">
                  {period.is_active ? (
                    <Badge tone="green"><CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" /> Open for applications</Badge>
                  ) : (
                    <span className="text-xs text-slate-400">Not active</span>
                  )}
                  <Button
                    variant={period.is_active ? 'secondary' : 'primary'}
                    size="sm"
                    loading={busy && pendingId === period.id}
                    onClick={() => activatePeriod(period)}
                  >
                    {period.is_active ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                    {period.is_active ? 'Active' : 'Set active'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CalendarRange}
            title="No academic periods found"
            description="Create an academic period to open the application calendar for students."
            action={(
              <Button size="sm" onClick={() => setShowCreate(true)}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> New academic period
              </Button>
            )}
          />
        )}
      </Panel>

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="New academic period"
        subtitle="Define a semester, its application window and activation state."
        maxWidth="max-w-2xl"
        actions={(
          <>
            <Button variant="secondary" size="sm" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit" form="period-form" size="sm" loading={busy}>Create period</Button>
          </>
        )}
      >
        <form id="period-form" onSubmit={submitPeriod} className="space-y-4">
          <div className="surface-muted space-y-3 p-4">
            <p className="eyebrow">Period details</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Name" required>
                <TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Semester 1 2026/2027" required />
              </Field>
              <Field label="Academic year" required>
                <TextInput value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} placeholder="2026-2027" required />
              </Field>
              <Field label="Semester">
                <SelectInput value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
                  {[1, 2, 3].map((value) => <option key={value} value={value}>{value}</option>)}
                </SelectInput>
              </Field>
            </div>
          </div>

          <div className="surface-muted space-y-3 p-4">
            <p className="eyebrow">Application window</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Application start" required>
                <TextInput type="date" value={form.applicationStart} onChange={(e) => setForm({ ...form, applicationStart: e.target.value })} required />
              </Field>
              <Field label="Application end" required>
                <TextInput type="date" value={form.applicationEnd} onChange={(e) => setForm({ ...form, applicationEnd: e.target.value })} required />
              </Field>
            </div>
          </div>

          <div className="surface-muted space-y-3 p-4">
            <p className="eyebrow">Semester dates</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Semester start" required>
                <TextInput type="date" value={form.semesterStart} onChange={(e) => setForm({ ...form, semesterStart: e.target.value })} required />
              </Field>
              <Field label="Semester end" required>
                <TextInput type="date" value={form.semesterEnd} onChange={(e) => setForm({ ...form, semesterEnd: e.target.value })} required />
              </Field>
            </div>
            <label className="flex items-center gap-2 pt-1 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="rounded border-slate-300 text-ulk-600"
              />
              Set as active period
            </label>
          </div>
        </form>
      </Modal>
    </div>
  );
}
