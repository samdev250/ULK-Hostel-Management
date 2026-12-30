import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Armchair,
  BedDouble,
  CheckCircle2,
  Clock3,
  Droplets,
  Plus,
  RefreshCw,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { maintenanceApi } from '../../services/api/operations.js';
import { allocationsApi } from '../../services/api/bookings.js';
import {
  Badge,
  Button,
  EmptyState,
  ErrorNotice,
  Feedback,
  Field,
  IconTile,
  MetricCard,
  Modal,
  PageHeader,
  Panel,
  SelectInput,
  Skeleton,
  StatusBadge,
  Tabs,
  TextArea,
  TextInput,
  Timeline,
} from '../../components/common/DashboardUI.jsx';
import { formatDate, formatNumber, titleCase } from '../../utils/format.js';

const CATEGORIES = [
  { value: 'plumbing', label: 'Plumbing', icon: Droplets, tone: 'sky' },
  { value: 'electrical', label: 'Electrical', icon: Zap, tone: 'amber' },
  { value: 'furniture', label: 'Furniture', icon: Armchair, tone: 'slate' },
  { value: 'cleaning', label: 'Cleaning', icon: Sparkles, tone: 'green' },
  { value: 'other', label: 'Other', icon: Wrench, tone: 'slate' },
];

const PRIORITIES = [
  { value: 'low', label: 'Low', tone: 'slate' },
  { value: 'medium', label: 'Medium', tone: 'amber' },
  { value: 'high', label: 'High', tone: 'red' },
  { value: 'urgent', label: 'Urgent', tone: 'red' },
];

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Open' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'resolved', label: 'Resolved' },
];

const INITIAL_FORM = {
  title: '',
  description: '',
  category: 'other',
  priority: 'medium',
  allocationId: '',
};

function allocationLabel(item) {
  const hostel = item?.beds?.rooms?.hostels?.name ?? 'Hostel';
  const room = item?.beds?.rooms?.room_number ? `Room ${item.beds.rooms.room_number}` : 'Room —';
  const bed = item?.beds?.bed_label ? `Bed ${item.beds.bed_label}` : 'Bed —';
  const status = item?.status ? ` · ${titleCase(item.status)}` : '';
  return `${hostel} · ${room} · ${bed}${status}`;
}

function categoryMeta(value) {
  return CATEGORIES.find((item) => item.value === value) ?? CATEGORIES[CATEGORIES.length - 1];
}

export default function StudentMaintenancePage() {
  const requests = useApiResource(() => maintenanceApi.list({ limit: 50 }), []);
  const allocations = useApiResource(() => allocationsApi.list({ limit: 20 }), []);
  const [statusFilter, setStatusFilter] = useState('all');
  const [updatesId, setUpdatesId] = useState(null);
  const updates = useApiResource(
    () => (updatesId ? maintenanceApi.updates(updatesId) : Promise.resolve(null)),
    [updatesId],
  );
  const [form, setForm] = useState(INITIAL_FORM);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const items = useMemo(() => (Array.isArray(requests.data) ? requests.data : []), [requests.data]);
  const allocationItems = useMemo(() => (Array.isArray(allocations.data) ? allocations.data : []), [allocations.data]);
  const updateItems = useMemo(() => (Array.isArray(updates.data) ? updates.data : []), [updates.data]);
  const selectedRequest = items.find((item) => item.id === updatesId) ?? null;

  const counts = useMemo(() => ({
    all: items.length,
    open: items.filter((item) => ['reported', 'pending', 'open'].includes(item.status)).length,
    in_progress: items.filter((item) => ['in_progress', 'in_review'].includes(item.status)).length,
    resolved: items.filter((item) => ['resolved', 'closed'].includes(item.status)).length,
  }), [items]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return items;
    if (statusFilter === 'open') return items.filter((item) => ['reported', 'pending', 'open'].includes(item.status));
    if (statusFilter === 'in_progress') return items.filter((item) => ['in_progress', 'in_review'].includes(item.status));
    if (statusFilter === 'resolved') return items.filter((item) => ['resolved', 'closed'].includes(item.status));
    return items;
  }, [items, statusFilter]);

  const errors = [requests.error, updates.error].filter(Boolean);
  const retryAll = () => {
    requests.refresh();
    if (updatesId) updates.refresh();
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    const selectedAllocation = allocationItems.find((item) => item.id === form.allocationId);
    try {
      await maintenanceApi.create({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        priority: form.priority,
        ...(selectedAllocation?.bed_id ? { bedId: selectedAllocation.bed_id } : {}),
        ...(form.allocationId ? { allocationId: form.allocationId } : {}),
      });
      setForm(INITIAL_FORM);
      setFeedback({ type: 'success', message: 'Maintenance request submitted.' });
      await requests.refresh();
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
        title="Maintenance"
        subtitle="Report issues in your accommodation and follow progress from the residence team."
        actions={(
          <Button variant="secondary" size="sm" onClick={retryAll}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        )}
      />

      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />
      <ErrorNotice error={errors.length ? errors.join(' ') : null} onRetry={retryAll} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Open requests" value={requests.loading ? '—' : formatNumber(counts.open)} hint="Awaiting attention" icon={AlertTriangle} tone="amber" />
        <MetricCard label="In progress" value={requests.loading ? '—' : formatNumber(counts.in_progress)} hint="Being handled by staff" icon={Clock3} tone="sky" />
        <MetricCard label="Resolved" value={requests.loading ? '—' : formatNumber(counts.resolved)} hint="Completed or closed" icon={CheckCircle2} tone="green" />
        <MetricCard label="Total reports" value={requests.loading ? '—' : formatNumber(counts.all)} hint="All maintenance requests" icon={Wrench} tone="slate" />
      </div>

      <Panel
        title="My requests"
        subtitle="Track the status of issues you have reported."
        icon={Wrench}
        actions={<Badge tone="slate">{filtered.length} shown</Badge>}
      >
        <div className="space-y-4">
          <Tabs
            tabs={STATUS_TABS.map((tab) => ({ ...tab, count: counts[tab.id] ?? 0 }))}
            value={statusFilter}
            onChange={setStatusFilter}
          />

          {requests.loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((row) => <Skeleton key={row} className="h-16 w-full rounded-xl" />)}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Wrench}
              title={items.length === 0 ? 'No maintenance requests yet' : 'No requests in this filter'}
              description={items.length === 0 ? 'Report a residence issue below and the accommodation team will follow up.' : 'Try another status filter to see more requests.'}
              action={items.length > 0 ? <Button variant="secondary" size="sm" onClick={() => setStatusFilter('all')}>Show all</Button> : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Request</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Reported</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((item) => {
                    const meta = categoryMeta(item.category);
                    return (
                      <tr key={item.id} className="align-top">
                        <td className="px-4 py-3">
                          <div className="flex items-start gap-3">
                            <IconTile icon={meta.icon} tone={meta.tone} size="sm" />
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900">{item.title}</p>
                              {item.description && <p className="mt-0.5 line-clamp-2 max-w-md text-xs leading-5 text-slate-500">{item.description}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{titleCase(item.category)}</td>
                        <td className="px-4 py-3"><StatusBadge status={item.priority} /></td>
                        <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                        <td className="px-4 py-3 text-slate-600">{formatDate(item.created_at)}</td>
                        <td className="px-4 py-3">
                          <Button variant="secondary" size="sm" onClick={() => setUpdatesId(item.id)}>
                            View updates
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Panel>

      <Modal
        open={Boolean(updatesId)}
        onClose={() => setUpdatesId(null)}
        title={selectedRequest?.title ?? 'Request updates'}
        subtitle={selectedRequest ? `${titleCase(selectedRequest.category)} · ${titleCase(selectedRequest.priority)} priority · Reported ${formatDate(selectedRequest.created_at)}` : 'Status notes from the residence team.'}
        maxWidth="max-w-2xl"
        actions={<Button variant="secondary" onClick={() => setUpdatesId(null)}>Close</Button>}
      >
        {updates.loading ? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : (
          <div className="space-y-4">
            {selectedRequest?.description && (
              <div className="surface-muted p-4">
                <p className="eyebrow mb-1.5">Issue details</p>
                <p className="text-sm leading-6 text-slate-700">{selectedRequest.description}</p>
              </div>
            )}
            <Timeline
              items={updateItems.map((entry) => ({
                id: entry.id,
                title: titleCase(String(entry.status || 'update').replaceAll('_', ' ')),
                description: entry.note || (entry.profiles?.full_name ? `Updated by ${entry.profiles.full_name}` : 'Status updated.'),
                time: formatDate(entry.created_at),
                tone: ['resolved', 'closed', 'completed'].includes(entry.status) ? 'green' : 'slate',
                badge: <StatusBadge status={entry.status} />,
              }))}
              emptyLabel="No status updates have been posted for this request yet."
            />
          </div>
        )}
      </Modal>
      <Panel title="Report an issue" subtitle="Give the residence team enough detail to act quickly." icon={Plus}>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <p className="eyebrow">Issue details</p>
              <span className="h-px flex-1 bg-slate-100" aria-hidden="true" />
            </div>
            <Field label="Title" required>
              <TextInput
                required
                minLength={3}
                maxLength={200}
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="e.g. Leaking tap in room 12"
              />
            </Field>
            <Field label="Description" hint="Include location details and when the issue started, if known.">
              <TextArea
                rows={4}
                maxLength={3000}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Describe the issue so staff can resolve it faster"
              />
            </Field>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <p className="eyebrow">Classification</p>
              <span className="h-px flex-1 bg-slate-100" aria-hidden="true" />
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-700">Category</p>
              <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-5">
                {CATEGORIES.map((category) => {
                  const active = form.category === category.value;
                  return (
                    <button
                      key={category.value}
                      type="button"
                      onClick={() => setForm({ ...form, category: category.value })}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${active ? 'border-ulk-600 bg-ulk-50 ring-1 ring-ulk-600/20' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}`}
                    >
                      <IconTile icon={category.icon} tone={active ? category.tone : 'slate'} size="sm" />
                      <span className={`text-xs font-semibold ${active ? 'text-ulk-900' : 'text-slate-700'}`}>{category.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-slate-700">Priority</p>
              <div className="flex flex-wrap gap-2">
                {PRIORITIES.map((priority) => {
                  const active = form.priority === priority.value;
                  return (
                    <button
                      key={priority.value}
                      type="button"
                      onClick={() => setForm({ ...form, priority: priority.value })}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${active ? 'border-ulk-600 bg-ulk-700 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : priority.value === 'urgent' || priority.value === 'high' ? 'bg-red-500' : priority.value === 'medium' ? 'bg-amber-500' : 'bg-slate-400'}`} aria-hidden="true" />
                      {priority.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <p className="eyebrow">Location context</p>
              <span className="h-px flex-1 bg-slate-100" aria-hidden="true" />
            </div>
            {allocations.loading ? (
              <Skeleton className="h-16 w-full rounded-xl" />
            ) : allocationItems.length > 0 ? (
              <Field label="Related allocation" hint="Optional. Helps staff locate the issue faster.">
                <SelectInput value={form.allocationId} onChange={(event) => setForm({ ...form, allocationId: event.target.value })}>
                  <option value="">No specific allocation</option>
                  {allocationItems.map((item) => (
                    <option key={item.id} value={item.id}>{allocationLabel(item)}</option>
                  ))}
                </SelectInput>
              </Field>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-2">
                  <BedDouble className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  No allocation on record. Your request can still be submitted without a room reference.
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">Staff will post updates you can review from the request list.</p>
            <Button type="submit" loading={busy}>
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              Submit request
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
