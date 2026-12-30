import { useState } from 'react';
import {
  BedDouble,
  CheckCircle2,
  Droplets,
  History,
  RefreshCw,
  ShieldCheck,
  Wrench,
  Zap,
} from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { maintenanceApi } from '../../services/api/operations.js';
import {
  Avatar,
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
  TextArea,
  Timeline,
} from '../../components/common/DashboardUI.jsx';
import { formatDate, titleCase } from '../../utils/format.js';

const STATUSES = ['reported', 'in_review', 'in_progress', 'resolved', 'closed'];

const CATEGORY_STYLES = {
  plumbing: { icon: Droplets, tone: 'sky' },
  electrical: { icon: Zap, tone: 'amber' },
  furniture: { icon: BedDouble, tone: 'gold' },
  security: { icon: ShieldCheck, tone: 'green' },
};

function categoryStyle(category) {
  return CATEGORY_STYLES[category] ?? { icon: Wrench, tone: 'slate' };
}

export default function AdminMaintenancePage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [status, setStatus] = useState('reported');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const maintenance = useApiResource(() => maintenanceApi.list({ limit: 100 }), []);
  const updates = useApiResource(() => (selectedId ? maintenanceApi.updates(selectedId) : Promise.resolve(null)), [selectedId]);

  const allRows = Array.isArray(maintenance.data) ? maintenance.data : [];
  const rows = statusFilter === 'all' ? allRows : allRows.filter((row) => row.status === statusFilter);
  const updateRows = Array.isArray(updates.data) ? updates.data : [];
  const selected = allRows.find((row) => row.id === selectedId) ?? null;
  const tabs = [
    { id: 'all', label: 'All', count: allRows.length },
    ...STATUSES.map((value) => ({
      id: value,
      label: titleCase(value).replaceAll('_', ' '),
      count: allRows.filter((row) => row.status === value).length,
    })),
  ];
  const timelineItems = updateRows.map((item) => ({
    id: item.id,
    title: titleCase(item.status ?? 'status update').replaceAll('_', ' '),
    description: item.note,
    time: formatDate(item.created_at),
    tone: item.status === 'resolved' ? 'green' : 'gold',
    icon: item.status === 'resolved' ? CheckCircle2 : Wrench,
    badge: item.profiles?.full_name ? <Badge tone="slate">By {item.profiles.full_name}</Badge> : undefined,
  }));

  function selectRequest(row) {
    setSelectedId(row.id);
    setStatus(row.status ?? 'reported');
    setNote('');
    setFeedback(null);
  }

  async function submitUpdate(event) {
    event.preventDefault();
    if (!selectedId) return;
    setBusy(true);
    setFeedback(null);
    try {
      await maintenanceApi.updateStatus(selectedId, { status, note: note.trim() || undefined });
      setFeedback({ type: 'success', message: 'Maintenance status updated.' });
      setNote('');
      await Promise.all([maintenance.refresh(), updates.refresh()]);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Residence care"
        title="Maintenance requests"
        subtitle="Track reported issues, update resolution status and review maintenance history."
        actions={(
          <Button variant="secondary" size="sm" loading={maintenance.loading} onClick={() => maintenance.refresh()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Refresh
          </Button>
        )}
      />

      {!selectedId && <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />}

      <Tabs tabs={tabs} value={statusFilter} onChange={setStatusFilter} />

      <Panel
        title="Requests"
        subtitle={`${rows.length} request${rows.length === 1 ? '' : 's'}${statusFilter === 'all' ? '' : ` · ${titleCase(statusFilter).replaceAll('_', ' ')}`}`}
        icon={Wrench}
      >
        <ErrorNotice error={maintenance.error} onRetry={maintenance.refresh} />

        {maintenance.loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}
          </div>
        ) : rows.length ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Issue</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reporter</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const { icon: CategoryIcon, tone } = categoryStyle(row.category);
                  return (
                    <tr key={row.id} className={`transition hover:bg-slate-50/70 ${selectedId === row.id ? 'bg-ulk-50/60' : ''}`}>
                      <td className="max-w-xs px-4 py-3 font-semibold text-slate-900">{row.title}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <IconTile icon={CategoryIcon} tone={tone} size="sm" />
                          <span className="whitespace-nowrap text-slate-700">{titleCase(row.category)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={row.priority} /></td>
                      <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={row.students?.profiles?.full_name} size="sm" tone="slate" />
                          <span className="whitespace-nowrap text-slate-700">{row.students?.profiles?.full_name ?? '—'}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(row.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="secondary" size="sm" onClick={() => selectRequest(row)}>
                          Update status
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Wrench}
            title="No requests match this filter"
            description="Switch status tabs or clear the filter to see all maintenance issues."
            action={statusFilter !== 'all' ? (
              <Button variant="secondary" size="sm" onClick={() => setStatusFilter('all')}>Show all requests</Button>
            ) : undefined}
          />
        )}
      </Panel>

      <Modal
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={selected?.title ?? 'Maintenance request'}
        subtitle={selected ? `${titleCase(selected.category)} · Reported ${formatDate(selected.created_at)}` : undefined}
        maxWidth="max-w-3xl"
        actions={<Button variant="secondary" size="sm" onClick={() => setSelectedId(null)}>Close</Button>}
      >
        <div className="space-y-6">
          <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />

          {selected && (
            <div className="surface-muted flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
              <IconTile icon={categoryStyle(selected.category).icon} tone={categoryStyle(selected.category).tone} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={selected.priority} />
                  <StatusBadge status={selected.status} />
                  <Badge tone="slate">{titleCase(selected.category)}</Badge>
                </div>
                {selected.description && <p className="mt-2 text-sm leading-6 text-slate-700">{selected.description}</p>}
                <p className="mt-2 text-xs text-slate-500">Reported by {selected.students?.profiles?.full_name ?? 'Student'}</p>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={submitUpdate} className="space-y-4">
              <div className="flex items-center gap-2">
                <IconTile icon={Wrench} tone="gold" size="sm" />
                <h3 className="text-sm font-semibold text-slate-900">Status update</h3>
              </div>
              <Field label="New status">
                <SelectInput value={status} onChange={(event) => setStatus(event.target.value)}>
                  {STATUSES.map((value) => <option key={value} value={value}>{titleCase(value).replaceAll('_', ' ')}</option>)}
                </SelectInput>
              </Field>
              <Field label="Update note" hint="Optional technician notes or resolution details">
                <TextArea rows={4} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add technician notes or resolution details" />
              </Field>
              <Button type="submit" loading={busy}>Save status update</Button>
            </form>

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <IconTile icon={History} tone="sky" size="sm" />
                <h3 className="text-sm font-semibold text-slate-900">Update history</h3>
              </div>
              <ErrorNotice error={updates.error} onRetry={updates.refresh} />
              {updates.loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                </div>
              ) : (
                <Timeline items={timelineItems} emptyLabel="No status updates recorded yet." />
              )}
            </div>
          </div>
        </div>
      </Modal>

      {!selectedId && !maintenance.loading && !maintenance.error && rows.length > 0 && (
        <EmptyState
          icon={History}
          title="Select a request to update"
          description="Choose Update status on a request to record progress or resolution notes."
        />
      )}
    </div>
  );
}
