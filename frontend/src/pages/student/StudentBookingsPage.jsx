import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ClipboardList, FilePlus2, History, Sparkles, XCircle } from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { bookingsApi } from '../../services/api/bookings.js';
import { academicPeriodsApi, hostelsApi } from '../../services/api/catalog.js';
import {
  Badge,
  Button,
  EmptyState,
  ErrorNotice,
  Feedback,
  Field,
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

const ROOM_TYPES = ['single', 'double', 'triple', 'quad'];
const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'waitlisted', label: 'Waitlisted' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'cancelled', label: 'Cancelled' },
];

function buildPreferences(form) {
  return {
    preferredHostelIds: form.preferredHostelIds,
    preferredRoomType: form.preferredRoomType || undefined,
    maxMonthlyRent: form.maxMonthlyRent === '' ? undefined : Number(form.maxMonthlyRent),
    needsAccessibility: form.needsAccessibility,
    notes: form.notes.trim() || undefined,
  };
}

function hostelTone(selected) {
  return selected
    ? 'border-ulk-600 bg-ulk-50 ring-1 ring-ulk-600/20'
    : 'border-slate-200 bg-white hover:border-ulk-300 hover:bg-slate-50';
}

export default function StudentBookingsPage() {
  const { state } = useLocation();
  const bookings = useApiResource(() => bookingsApi.list({ limit: 100 }), []);
  const hostels = useApiResource(() => hostelsApi.list({ limit: 100 }), []);
  const period = useApiResource(() => academicPeriodsApi.active(), []);
  const [showRecommendations, setShowRecommendations] = useState(false);
  const recommendations = useApiResource(
    () => (showRecommendations ? bookingsApi.recommendations() : Promise.resolve(null)),
    [showRecommendations],
  );
  const [historyBookingId, setHistoryBookingId] = useState(null);
  const history = useApiResource(
    () => (historyBookingId ? bookingsApi.history(historyBookingId) : Promise.resolve(null)),
    [historyBookingId],
  );
  const [form, setForm] = useState({
    preferredHostelIds: state?.hostelId ? [state.hostelId] : [],
    preferredRoomType: '',
    maxMonthlyRent: '',
    needsAccessibility: false,
    notes: '',
  });
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [busy, setBusy] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const items = Array.isArray(bookings.data) ? bookings.data : [];
  const hostelItems = Array.isArray(hostels.data) ? hostels.data : [];
  const recData = recommendations.data;
  const recItems = Array.isArray(recData?.recommendations) ? recData.recommendations : (Array.isArray(recData) ? recData : []);
  const historyItems = Array.isArray(history.data) ? history.data : [];
  const historyBooking = items.find((item) => item.id === historyBookingId) ?? null;
  const resources = [bookings, hostels, period];
  const errors = resources.map((item) => item.error).filter(Boolean);
  const retryAll = () => resources.forEach((item) => item.refresh());

  const statusCounts = useMemo(() => {
    const source = Array.isArray(bookings.data) ? bookings.data : [];
    const counts = { all: source.length };
    STATUS_TABS.forEach((tab) => { if (tab.id !== 'all') counts[tab.id] = 0; });
    source.forEach((item) => { counts[item.status] = (counts[item.status] ?? 0) + 1; });
    return counts;
  }, [bookings.data]);

  const filteredItems = statusFilter === 'all' ? items : items.filter((item) => item.status === statusFilter);

  async function submitAction(action, message, after) {
    setFeedback(null);
    try {
      await action();
      setFeedback({ type: 'success', message });
      if (after) await after();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  }

  function toggleHostel(id) {
    setForm((previous) => ({
      ...previous,
      preferredHostelIds: previous.preferredHostelIds.includes(id)
        ? previous.preferredHostelIds.filter((item) => item !== id)
        : [...previous.preferredHostelIds, id],
    }));
  }

  const handleCreate = (event) => {
    event.preventDefault();
    setBusy('create');
    return submitAction(
      () => bookingsApi.create({ preferences: buildPreferences(form) }),
      'Application submitted successfully.',
      bookings.refresh,
    ).finally(() => setBusy(null));
  };

  const handleSavePreferences = () => {
    setBusy('preferences');
    return submitAction(
      () => bookingsApi.savePreferences(buildPreferences(form)),
      'Preferences saved for your next application.',
    ).finally(() => setBusy(null));
  };

  const handleCancel = () => {
    if (!cancelTarget) return undefined;
    setBusy('cancel');
    return submitAction(
      () => bookingsApi.cancel(cancelTarget.id, cancelReason.trim() || undefined),
      'Application cancelled.',
      async () => {
        const cancelledId = cancelTarget.id;
        setCancelTarget(null);
        setCancelReason('');
        await bookings.refresh();
        if (historyBookingId === cancelledId) await history.refresh();
      },
    ).finally(() => setBusy(null));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Applications"
        title="My applications"
        subtitle={period.data
          ? `${period.data.name} · ${formatDate(period.data.application_start)} – ${formatDate(period.data.application_end)}`
          : 'Submit, track, and manage your accommodation applications.'}
        actions={period.data ? <Badge tone={period.data.applicationState === 'open' ? 'green' : 'slate'}>{titleCase(period.data.applicationState ?? 'active')} window</Badge> : null}
      />
      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />
      <ErrorNotice error={errors.length ? errors.join(' ') : null} onRetry={retryAll} />

      <Panel title="Applications" subtitle={`${items.length} application${items.length === 1 ? '' : 's'} on record`} icon={ClipboardList}>
        <div className="space-y-4">
          <Tabs
            tabs={STATUS_TABS.map((tab) => ({ ...tab, count: statusCounts[tab.id] ?? 0 }))}
            value={statusFilter}
            onChange={setStatusFilter}
          />
          {bookings.loading ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}</div>
          ) : filteredItems.length === 0 ? (
            <EmptyState
              compact
              icon={ClipboardList}
              title={statusFilter === 'all' ? 'No applications yet' : `No ${statusFilter} applications`}
              description={statusFilter === 'all' ? 'Submit your first accommodation application using the form below.' : 'Try another status filter to see more applications.'}
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>{['Reference', 'Period', 'Status', 'Submitted', 'Actions'].map((label) => <th key={label} className="px-4 py-3">{label}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="align-top transition hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-mono text-[13px] font-semibold text-slate-900">{item.reference}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{item.academic_periods?.name ?? '—'}</td>
                      <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                      <td className="px-4 py-3 text-slate-600">{formatDate(item.submitted_at)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Button variant="secondary" size="sm" onClick={() => setHistoryBookingId(item.id)}>
                            <History className="h-3.5 w-3.5" aria-hidden="true" />History
                          </Button>
                          {item.status === 'pending' && (
                            <Button variant="danger" size="sm" onClick={() => { setCancelTarget(item); setCancelReason(''); }}>
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />Cancel
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <Panel title="New application" subtitle="Choose preferred hostels and your room requirements, then submit." icon={FilePlus2}
          actions={<Button variant="secondary" size="sm" loading={busy === 'preferences'} onClick={handleSavePreferences}>Save preferences</Button>}>
          <form onSubmit={handleCreate} className="space-y-5">
            <Field label="Preferred hostels" hint="Select one or more residences. Your first choice is used as your top preference.">
              {hostels.loading ? (
                <div className="mt-2 grid gap-2 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
              ) : hostelItems.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No hostels published yet.</p>
              ) : (
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {hostelItems.map((hostel) => {
                    const selected = form.preferredHostelIds.includes(hostel.id);
                    const order = form.preferredHostelIds.indexOf(hostel.id);
                    return (
                      <label key={hostel.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 text-sm transition ${hostelTone(selected)}`}>
                        <input type="checkbox" checked={selected} onChange={() => toggleHostel(hostel.id)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-ulk-700 focus:ring-ulk-600" />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-medium text-slate-900">{hostel.name}</span>
                            {selected && <span className="rounded-full bg-ulk-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">#{order + 1}</span>}
                          </span>
                          <span className="mt-0.5 block text-xs text-slate-500">{hostel.campus_zone || hostel.location || 'Published residence'}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Preferred room type">
                <SelectInput value={form.preferredRoomType} onChange={(event) => setForm({ ...form, preferredRoomType: event.target.value })}>
                  <option value="">No preference</option>
                  {ROOM_TYPES.map((type) => <option key={type} value={type}>{titleCase(type)}</option>)}
                </SelectInput>
              </Field>
              <Field label="Maximum monthly rent" hint="Optional. Leave blank for no limit.">
                <TextInput type="number" min="0" value={form.maxMonthlyRent}
                  onChange={(event) => setForm({ ...form, maxMonthlyRent: event.target.value })} placeholder="e.g. 50000" />
              </Field>
            </div>
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-700">
              <input type="checkbox" checked={form.needsAccessibility}
                onChange={(event) => setForm({ ...form, needsAccessibility: event.target.checked })} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-ulk-700 focus:ring-ulk-600" />
              <span>
                <span className="font-medium text-slate-900">Accessibility accommodations needed</span>
                <span className="mt-0.5 block text-xs text-slate-500">We will consider accessibility needs during review and allocation.</span>
              </span>
            </label>
            <Field label="Notes" hint="Optional context for the accommodation office.">
              <TextArea rows={3} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })}
                placeholder="Anything else we should know?" />
            </Field>
            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <Button type="submit" loading={busy === 'create'}><FilePlus2 className="h-4 w-4" aria-hidden="true" />Submit application</Button>
              <p className="text-xs text-slate-500">You can save preferences now and submit when ready.</p>
            </div>
          </form>
        </Panel>

        <Panel title="Recommendations" subtitle="Advisory matches based on your profile and preferences." icon={Sparkles}
          actions={<Button variant="secondary" size="sm" onClick={() => setShowRecommendations(true)}><Sparkles className="h-3.5 w-3.5" aria-hidden="true" />Get recommendations</Button>}>
          {!showRecommendations ? (
            <EmptyState compact icon={Sparkles} title="No recommendations loaded" description="Generate recommendations to see hostels that fit your preferences." action={<Button variant="secondary" size="sm" onClick={() => setShowRecommendations(true)}>Get recommendations</Button>} />
          ) : recommendations.loading ? (
            <div className="space-y-3">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-20 w-full" />)}</div>
          ) : recommendations.error ? (
            <ErrorNotice error={recommendations.error} onRetry={recommendations.refresh} />
          ) : recItems.length === 0 ? (
            <EmptyState compact icon={Sparkles} title="No recommendations" description="Recommendations become available once hostels are published." />
          ) : (
            <ul className="space-y-3">
              {recItems.map((rec) => (
                <li key={rec.hostelId} className="rounded-xl border border-slate-200 p-4 transition hover:border-ulk-200 hover:bg-slate-50/40">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{rec.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{rec.location || '—'} · {formatNumber(rec.availableBeds)} beds available</p>
                    </div>
                    <StatusBadge status={rec.eligible ? 'available' : 'closed'} />
                  </div>
                  {Array.isArray(rec.reasons) && rec.reasons.length > 0 && (
                    <p className="mt-3 text-xs leading-5 text-slate-600">{rec.reasons.join(' · ')}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Modal
        open={Boolean(historyBookingId)}
        onClose={() => setHistoryBookingId(null)}
        title="Application history"
        subtitle={historyBooking ? `${historyBooking.reference} · ${historyBooking.academic_periods?.name ?? 'Application record'}` : 'Status changes for this application.'}
        maxWidth="max-w-2xl"
        actions={<Button variant="secondary" onClick={() => setHistoryBookingId(null)}>Close</Button>}
      >
        {history.loading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
        ) : history.error ? (
          <ErrorNotice error={history.error} onRetry={history.refresh} />
        ) : (
          <Timeline
            items={historyItems.map((entry) => ({
              id: entry.id,
              title: `${titleCase(entry.from_status || 'new').replaceAll('_', ' ')} → ${titleCase(entry.to_status || '').replaceAll('_', ' ')}`,
              description: [entry.reason, entry.profiles?.full_name ? `By ${entry.profiles.full_name}` : null].filter(Boolean).join(' · ') || 'No additional note recorded.',
              time: formatDate(entry.created_at),
              tone: entry.to_status === 'approved' || entry.to_status === 'allocated' ? 'green' : entry.to_status === 'rejected' || entry.to_status === 'cancelled' ? 'slate' : 'gold',
              badge: <StatusBadge status={entry.to_status} />,
            }))}
            emptyLabel="Status changes will appear here once this application is reviewed."
          />
        )}
      </Modal>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => { if (busy !== 'cancel') { setCancelTarget(null); setCancelReason(''); } }}
        title="Cancel application"
        subtitle={cancelTarget ? `${cancelTarget.reference} · This action cannot be undone.` : ''}
        maxWidth="max-w-lg"
        actions={(
          <>
            <Button variant="secondary" onClick={() => { setCancelTarget(null); setCancelReason(''); }} disabled={busy === 'cancel'}>Keep application</Button>
            <Button variant="danger" loading={busy === 'cancel'} onClick={handleCancel}><XCircle className="h-4 w-4" aria-hidden="true" />Confirm cancellation</Button>
          </>
        )}
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Cancelling removes this pending application from the review queue. You can submit a new application later if the application window is open.
          </div>
          <Field label="Reason for cancellation" hint="Optional, but helpful for the accommodation office.">
            <TextArea rows={3} value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder="Reason (optional)" />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
