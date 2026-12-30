import { useState } from 'react';
import { ClipboardList, Eye, RefreshCw, XCircle } from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { bookingsApi } from '../../services/api/bookings.js';
import {
  Badge,
  Button,
  ErrorNotice,
  Feedback,
  Field,
  Modal,
  PageHeader,
  Panel,
  SelectInput,
  Skeleton,
  StatusBadge,
  TableEmpty,
  Tabs,
  TextArea,
  TextInput,
  Timeline,
} from '../../components/common/DashboardUI.jsx';
import { formatDate, titleCase } from '../../utils/format.js';

const STATUS_TABS = ['all', 'pending', 'approved', 'waitlisted', 'rejected', 'cancelled'];

function describeBed(bed) {
  const id = bed.bedId ?? bed.id;
  const label = bed.bedLabel ?? bed.bed_label ?? id;
  const hostel = bed.hostelName ?? bed.rooms?.hostels?.name;
  const room = bed.roomNumber ?? bed.rooms?.room_number;
  return { id, text: [hostel, room ? `Room ${room}` : null, label].filter(Boolean).join(' · ') };
}

function historyTone(status) {
  if (['approved', 'active'].includes(status)) return 'green';
  if (['pending', 'waitlisted', 'offered'].includes(status)) return 'gold';
  return 'slate';
}

export default function AdminBookingsPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [decision, setDecision] = useState('approved');
  const [bedId, setBedId] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const list = useApiResource(() => bookingsApi.list({ limit: 100 }), []);
  const detail = useApiResource(() => (selectedId ? bookingsApi.get(selectedId) : Promise.resolve(null)), [selectedId]);
  const recommended = useApiResource(() => (selectedId ? bookingsApi.recommendedBeds(selectedId) : Promise.resolve(null)), [selectedId]);

  const allRows = Array.isArray(list.data) ? list.data : [];
  const rows = statusFilter === 'all' ? allRows : allRows.filter((row) => row.status === statusFilter);
  const beds = Array.isArray(recommended.data) ? recommended.data : [];
  const history = Array.isArray(detail.data?.history) ? detail.data.history : [];
  const current = detail.data ?? allRows.find((row) => row.id === selectedId) ?? null;
  const listRow = allRows.find((row) => row.id === selectedId) ?? null;
  const studentName = current?.students?.profiles?.full_name ?? listRow?.students?.profiles?.full_name ?? 'Student';
  const studentEmail = current?.students?.profiles?.email ?? listRow?.students?.profiles?.email;
  const studentNumber = current?.students?.student_number ?? listRow?.students?.student_number;
  const canReview = ['pending', 'waitlisted'].includes(current?.status);
  const canCancel = ['pending', 'approved', 'waitlisted'].includes(current?.status);

  const tabs = STATUS_TABS.map((value) => ({
    id: value,
    label: value === 'all' ? 'All' : titleCase(value),
    count: value === 'all' ? allRows.length : allRows.filter((row) => row.status === value).length,
  }));

  function resetForm() {
    setDecision('approved');
    setBedId('');
    setRejectionReason('');
    setReviewNotes('');
    setCancelReason('');
    setCancelOpen(false);
  }

  function selectBooking(row) {
    setSelectedId(row.id);
    resetForm();
    setFeedback(null);
  }

  function closeModal() {
    setSelectedId(null);
    resetForm();
  }

  async function runAction(action, successText, after) {
    setBusy(true);
    setFeedback(null);
    try {
      await action();
      setFeedback({ type: 'success', message: successText });
      after?.();
      await Promise.all([list.refresh(), selectedId ? detail.refresh() : Promise.resolve(), selectedId ? recommended.refresh() : Promise.resolve()]);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  }

  function submitReview(event) {
    event.preventDefault();
    if (!selectedId) return;
    if (decision === 'approved' && beds.length > 0 && !bedId) {
      setFeedback({ type: 'error', message: 'Select a recommended bed to approve this booking.' });
      return;
    }
    if (decision === 'rejected' && !rejectionReason.trim()) {
      setFeedback({ type: 'error', message: 'A rejection reason is required.' });
      return;
    }
    const payload = { decision };
    if (decision === 'approved' && bedId) payload.bedId = bedId;
    if (rejectionReason.trim()) payload.rejectionReason = rejectionReason.trim();
    if (reviewNotes.trim()) payload.reviewNotes = reviewNotes.trim();
    runAction(() => bookingsApi.review(selectedId, payload), 'Booking decision recorded.');
  }

  function submitCancel() {
    if (!selectedId) return;
    runAction(
      () => bookingsApi.cancel(selectedId, cancelReason.trim() || undefined),
      'Booking cancelled.',
      () => { setCancelOpen(false); setCancelReason(''); },
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Applications"
        title="Booking reviews"
        subtitle="Review accommodation applications, assign a recommended bed, and keep a clear decision trail."
        actions={(
          <Button variant="secondary" onClick={() => list.refresh()} loading={list.loading}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
          </Button>
        )}
      />

      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />
      <ErrorNotice error={list.error} onRetry={list.refresh} />

      <Panel
        title="Applications queue"
        subtitle="Filter by status and open a booking to review the full context."
        icon={ClipboardList}
        actions={<Tabs tabs={tabs} value={statusFilter} onChange={setStatusFilter} />}
        noPadding
      >
        {list.loading && !allRows.length ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Reference</th>
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-5 py-3 font-semibold">Student No.</th>
                  <th className="px-5 py-3 font-semibold">Period</th>
                  <th className="px-5 py-3 font-semibold">Submitted</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{row.reference}</p>
                    </td>
                    <td className="px-5 py-4 text-slate-700">{row.students?.profiles?.full_name ?? '—'}</td>
                    <td className="px-5 py-4 text-slate-600">{row.students?.student_number ?? '—'}</td>
                    <td className="px-5 py-4 text-slate-600">{row.academic_periods?.name ?? '—'}</td>
                    <td className="px-5 py-4 text-slate-600">{formatDate(row.submitted_at ?? row.created_at)}</td>
                    <td className="px-5 py-4"><StatusBadge status={row.status} /></td>
                    <td className="px-5 py-4 text-right">
                      <Button variant="secondary" size="sm" onClick={() => selectBooking(row)}>
                        {['pending', 'waitlisted'].includes(row.status) ? <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                        {['pending', 'waitlisted'].includes(row.status) ? 'Review' : 'View'}
                      </Button>
                    </td>
                  </tr>
                ))}
                {!rows.length && <TableEmpty colSpan={7} label="No bookings match this filter." />}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal
        open={Boolean(selectedId)}
        onClose={closeModal}
        title={`Booking ${current?.reference ?? listRow?.reference ?? ''}`}
        subtitle="Review the application, record a decision, or cancel when appropriate."
        maxWidth="max-w-5xl"
        actions={canCancel ? (
          <Button variant="danger" onClick={() => setCancelOpen(true)} disabled={busy}>
            <XCircle className="h-4 w-4" aria-hidden="true" /> Cancel booking
          </Button>
        ) : null}
      >
        {detail.loading && !current ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <div className="space-y-6">
            <ErrorNotice error={detail.error} onRetry={detail.refresh} />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="surface-muted p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Student</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{studentName}</p>
                <p className="mt-1 text-xs text-slate-500">{studentEmail ?? '—'}</p>
              </div>
              <div className="surface-muted p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Student number</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{studentNumber ?? '—'}</p>
                <p className="mt-1 text-xs text-slate-500">{current?.academic_periods?.name ?? listRow?.academic_periods?.name ?? '—'}</p>
              </div>
              <div className="surface-muted p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Status</p>
                <div className="mt-2"><StatusBadge status={current?.status ?? listRow?.status} /></div>
                <p className="mt-2 text-xs text-slate-500">Submitted {formatDate(current?.submitted_at ?? listRow?.submitted_at ?? current?.created_at)}</p>
              </div>
              <div className="surface-muted p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Preferred room</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{current?.preferred_room_type ? titleCase(current.preferred_room_type) : 'No preference'}</p>
                {current?.notes && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{current.notes}</p>}
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-5">
              <form onSubmit={submitReview} className="space-y-4 lg:col-span-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Decision</h3>
                    <p className="mt-0.5 text-xs text-slate-500">Record the review outcome for this application.</p>
                  </div>
                  {!canReview && <Badge tone="slate">Review closed</Badge>}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Decision" required>
                    <SelectInput value={decision} onChange={(event) => setDecision(event.target.value)} disabled={!canReview || busy}>
                      {['approved', 'rejected', 'waitlisted', 'cancelled'].map((value) => (
                        <option key={value} value={value}>{titleCase(value)}</option>
                      ))}
                    </SelectInput>
                  </Field>
                  <div>
                    <Field label="Recommended bed" hint={beds.length ? `${beds.length} suggested bed(s) available.` : 'No recommended beds available for this booking.'}>
                      <SelectInput value={bedId} onChange={(event) => setBedId(event.target.value)} disabled={!canReview || busy || recommended.loading}>
                        <option value="">{recommended.loading ? 'Loading beds…' : 'Select a bed'}</option>
                        {beds.map((bed) => {
                          const option = describeBed(bed);
                          return <option key={option.id} value={option.id}>{option.text}</option>;
                        })}
                      </SelectInput>
                    </Field>
                    <ErrorNotice error={recommended.error} onRetry={recommended.refresh} />
                  </div>
                </div>
                <Field label="Rejection reason" hint="Required when rejecting an application." required={decision === 'rejected'}>
                  <TextInput value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} placeholder="Explain the rejection reason" disabled={!canReview || busy} />
                </Field>
                <Field label="Review notes" hint="Optional internal notes stored with the decision.">
                  <TextArea rows={3} value={reviewNotes} onChange={(event) => setReviewNotes(event.target.value)} placeholder="Add context for the student or operations team" disabled={!canReview || busy} />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" loading={busy} disabled={!canReview}>Submit review</Button>
                  <Button variant="secondary" onClick={closeModal}>Close</Button>
                </div>
              </form>

              <div className="space-y-4 lg:col-span-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Status history</h3>
                  <p className="mt-0.5 text-xs text-slate-500">Recorded transitions for this application.</p>
                </div>
                <Timeline
                  items={history.map((item) => ({
                    id: item.id,
                    title: item.to_status ? titleCase(item.to_status) : 'Status update',
                    description: [item.from_status ? `From ${titleCase(item.from_status)}` : null, item.reason, item.profiles?.full_name ? `By ${item.profiles.full_name}` : null].filter(Boolean).join(' · '),
                    time: formatDate(item.created_at),
                    tone: historyTone(item.to_status),
                  }))}
                  emptyLabel="No status history has been recorded for this booking yet."
                />
              </div>
            </div>

            {cancelOpen && (
              <div className="rounded-xl border border-red-200 bg-red-50/60 p-4">
                <h3 className="text-sm font-semibold text-red-900">Cancel this booking</h3>
                <p className="mt-1 text-xs text-red-800">This action records a cancellation reason and updates the booking status.</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                  <Field label="Cancellation reason">
                    <TextInput value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder="Reason for cancelling" />
                  </Field>
                  <Button variant="danger" onClick={submitCancel} loading={busy}>Confirm cancellation</Button>
                  <Button variant="secondary" onClick={() => setCancelOpen(false)} disabled={busy}>Keep booking</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
