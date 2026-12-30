import { useState } from 'react';
import { BedDouble, Building2, KeyRound, LogIn, LogOut, Plus, RefreshCw, Search } from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { allocationsApi, bookingsApi } from '../../services/api/bookings.js';
import { occupancyApi } from '../../services/api/operations.js';
import {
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
} from '../../components/common/DashboardUI.jsx';
import { formatDate, titleCase } from '../../utils/format.js';

function describeBed(bed) {
  const id = bed.bedId ?? bed.id;
  const label = bed.bedLabel ?? bed.bed_label ?? id;
  const hostel = bed.hostelName ?? bed.rooms?.hostels?.name;
  const room = bed.roomNumber ?? bed.rooms?.room_number;
  return { id, text: [hostel, room ? `Room ${room}` : null, `Bed ${label}`].filter(Boolean).join(' · ') };
}

function bookingLabel(row) {
  const student = row.students?.profiles?.full_name ?? 'Student';
  const number = row.students?.student_number ? ` (${row.students.student_number})` : '';
  const period = row.academic_periods?.name ? ` · ${row.academic_periods.name}` : '';
  return `${row.reference} — ${student}${number}${period}`;
}

export default function AdminAllocationsPage() {
  const [tab, setTab] = useState('allocations');
  const [allocateOpen, setAllocateOpen] = useState(false);
  const [bookingId, setBookingId] = useState('');
  const [bedId, setBedId] = useState('');
  const [notes, setNotes] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [suggesting, setSuggesting] = useState(false);
  const [releaseTarget, setReleaseTarget] = useState(null);
  const [releaseReason, setReleaseReason] = useState('');
  const [checkoutStatus, setCheckoutStatus] = useState('checked_out');
  const [occupancyNotes, setOccupancyNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const allocations = useApiResource(() => allocationsApi.list({ limit: 100 }), []);
  const occupancy = useApiResource(() => occupancyApi.list({ limit: 100 }), []);
  const approvedBookings = useApiResource(() => bookingsApi.list({ status: 'approved', limit: 100 }), []);

  const allocationRows = Array.isArray(allocations.data) ? allocations.data : [];
  const occupancyRows = Array.isArray(occupancy.data) ? occupancy.data : [];
  const bookingOptions = Array.isArray(approvedBookings.data) ? approvedBookings.data : [];

  const tabs = [
    { id: 'allocations', label: 'Allocations', icon: BedDouble, count: allocationRows.length },
    { id: 'occupancy', label: 'Occupancy', icon: KeyRound, count: occupancyRows.length },
  ];

  async function runAction(action, successText, after) {
    setBusy(true);
    setFeedback(null);
    try {
      await action();
      setFeedback({ type: 'success', message: successText });
      after?.();
      await Promise.all([allocations.refresh(), occupancy.refresh(), approvedBookings.refresh()]);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function suggestBeds() {
    if (!bookingId.trim()) {
      setFeedback({ type: 'error', message: 'Select an approved booking before requesting suggestions.' });
      return;
    }
    setSuggesting(true);
    setFeedback(null);
    try {
      const response = await allocationsApi.suggest(bookingId.trim());
      const list = Array.isArray(response?.data) ? response.data : (Array.isArray(response) ? response : []);
      setSuggestions(list);
      setBedId('');
      setFeedback({ type: list.length ? 'success' : 'error', message: list.length ? `${list.length} suggested bed(s) found.` : 'No available beds were suggested for this booking.' });
    } catch (err) {
      setSuggestions([]);
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setSuggesting(false);
    }
  }

  function openAllocate() {
    setAllocateOpen(true);
    setBookingId('');
    setBedId('');
    setNotes('');
    setSuggestions([]);
    setFeedback(null);
  }

  function closeAllocate() {
    setAllocateOpen(false);
    setBookingId('');
    setBedId('');
    setNotes('');
    setSuggestions([]);
  }

  function allocateBed(event) {
    event.preventDefault();
    if (!bookingId.trim() || !bedId) {
      setFeedback({ type: 'error', message: 'Select both an approved booking and a bed.' });
      return;
    }
    runAction(
      () => allocationsApi.create({ bookingId: bookingId.trim(), bedId, notes: notes.trim() || undefined }),
      'Bed allocated to student.',
      closeAllocate,
    );
  }

  function confirmRelease() {
    if (!releaseTarget) return;
    runAction(
      () => allocationsApi.release(releaseTarget.id, releaseReason.trim() || undefined),
      'Allocation released.',
      () => { setReleaseTarget(null); setReleaseReason(''); },
    );
  }

  const selectedBooking = bookingOptions.find((row) => row.id === bookingId);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Placements"
        title="Allocations & occupancy"
        subtitle="Assign approved bookings to beds and track check-in and check-out activity."
        actions={(
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => { allocations.refresh(); occupancy.refresh(); approvedBookings.refresh(); }} loading={allocations.loading || occupancy.loading}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
            </Button>
            <Button onClick={openAllocate}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Allocate bed
            </Button>
          </div>
        )}
      />

      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />

      <Panel
        title="Placement records"
        subtitle="Switch between bed allocations and occupancy tracking."
        icon={Building2}
        actions={<Tabs tabs={tabs} value={tab} onChange={setTab} />}
        noPadding
      >
        {tab === 'allocations' && (
          <div>
            <ErrorNotice error={allocations.error} onRetry={allocations.refresh} />
            {allocations.loading && !allocationRows.length ? (
              <div className="space-y-3 p-6">{Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Booking</th>
                      <th className="px-5 py-3 font-semibold">Hostel</th>
                      <th className="px-5 py-3 font-semibold">Room</th>
                      <th className="px-5 py-3 font-semibold">Bed</th>
                      <th className="px-5 py-3 font-semibold">Allocated</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allocationRows.map((row) => (
                      <tr key={row.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-900">{row.booking_id}</p>
                        </td>
                        <td className="px-5 py-4 text-slate-700">{row.beds?.rooms?.hostels?.name ?? '—'}</td>
                        <td className="px-5 py-4 text-slate-600">{row.beds?.rooms?.room_number ? `${row.beds.rooms.room_number}${row.beds.rooms.room_type ? ` (${titleCase(row.beds.rooms.room_type)})` : ''}` : '—'}</td>
                        <td className="px-5 py-4 text-slate-700">{row.beds?.bed_label ?? '—'}</td>
                        <td className="px-5 py-4 text-slate-600">{formatDate(row.allocated_at)}</td>
                        <td className="px-5 py-4"><StatusBadge status={row.status} /></td>
                        <td className="px-5 py-4 text-right">
                          {row.status === 'active' ? (
                            <Button variant="danger" size="sm" disabled={busy} onClick={() => { setReleaseTarget(row); setReleaseReason(''); }}>
                              Release
                            </Button>
                          ) : <span className="text-xs text-slate-400">—</span>}
                        </td>
                      </tr>
                    ))}
                    {!allocationRows.length && <TableEmpty colSpan={7} label="No allocations found." />}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'occupancy' && (
          <div>
            <div className="border-b border-slate-100 px-5 py-4">
              <div className="grid gap-3 lg:grid-cols-[220px_minmax(0,1fr)_auto] lg:items-end">
                <Field label="Check-out status">
                  <SelectInput value={checkoutStatus} onChange={(event) => setCheckoutStatus(event.target.value)} aria-label="Check-out status">
                    {['checked_out', 'early_departure', 'no_show'].map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
                  </SelectInput>
                </Field>
                <Field label="Occupancy notes" hint="Applied when you record a check-in or check-out action.">
                  <TextInput value={occupancyNotes} onChange={(event) => setOccupancyNotes(event.target.value)} placeholder="Optional notes for the next action" aria-label="Occupancy notes" />
                </Field>
                <div className="flex items-center gap-2 pb-1 text-xs text-slate-500">
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Use row actions to record movement.</span>
                </div>
              </div>
            </div>
            <ErrorNotice error={occupancy.error} onRetry={occupancy.refresh} />
            {occupancy.loading && !occupancyRows.length ? (
              <div className="space-y-3 p-6">{Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Student</th>
                      <th className="px-5 py-3 font-semibold">Hostel / room</th>
                      <th className="px-5 py-3 font-semibold">Bed</th>
                      <th className="px-5 py-3 font-semibold">Check-in</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {occupancyRows.map((row) => (
                      <tr key={row.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-900">{row.students?.profiles?.full_name ?? '—'}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{row.students?.student_number ?? 'No student number'}</p>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          <p>{row.beds?.rooms?.hostels?.name ?? '—'}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{row.beds?.rooms?.room_number ? `Room ${row.beds.rooms.room_number}` : 'Room —'}</p>
                        </td>
                        <td className="px-5 py-4 text-slate-700">{row.beds?.bed_label ?? '—'}</td>
                        <td className="px-5 py-4 text-slate-600">{formatDate(row.check_in_at)}</td>
                        <td className="px-5 py-4"><StatusBadge status={row.status} /></td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap justify-end gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={busy}
                              onClick={() => runAction(() => occupancyApi.checkIn({ allocationId: row.allocation_id, notes: occupancyNotes.trim() || undefined }), 'Student checked in.')}
                            >
                              <LogIn className="h-3.5 w-3.5" aria-hidden="true" /> Check in
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={busy}
                              onClick={() => runAction(() => occupancyApi.checkOut({ allocationId: row.allocation_id, status: checkoutStatus, notes: occupancyNotes.trim() || undefined }), 'Check-out recorded.')}
                            >
                              <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Check out
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!occupancyRows.length && <TableEmpty colSpan={6} label="No occupancy records found." />}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Panel>

      <Modal
        open={allocateOpen}
        onClose={closeAllocate}
        title="Allocate a bed"
        subtitle="Select an approved booking, load suggested beds, then confirm the placement."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={allocateBed} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Approved booking" required hint={approvedBookings.loading ? 'Loading approved bookings…' : `${bookingOptions.length} approved booking(s) available.`}>
              <SelectInput value={bookingId} onChange={(event) => { setBookingId(event.target.value); setBedId(''); setSuggestions([]); }} required>
                <option value="">Select an approved booking</option>
                {bookingOptions.map((row) => <option key={row.id} value={row.id}>{bookingLabel(row)}</option>)}
              </SelectInput>
            </Field>
            <div className="flex items-end">
              <Button type="button" variant="secondary" onClick={suggestBeds} loading={suggesting} disabled={!bookingId}>
                <Search className="h-4 w-4" aria-hidden="true" /> Suggest beds
              </Button>
            </div>
          </div>

          {selectedBooking && (
            <div className="rounded-xl border border-ulk-200 bg-ulk-50/60 px-4 py-3 text-xs text-ulk-900">
              <span className="font-semibold">{selectedBooking.reference}</span>
              <span className="text-ulk-700"> · {selectedBooking.students?.profiles?.full_name ?? 'Student'} · {selectedBooking.academic_periods?.name ?? 'Academic period'}</span>
            </div>
          )}

          <Field label="Suggested bed" required hint={suggestions.length ? 'Pick one of the suggested available beds.' : 'Load suggestions to choose from real available beds.'}>
            <SelectInput value={bedId} onChange={(event) => setBedId(event.target.value)} required disabled={!suggestions.length}>
              <option value="">{suggestions.length ? 'Select a bed' : 'No suggestions loaded'}</option>
              {suggestions.map((bed) => {
                const option = describeBed(bed);
                return <option key={option.id} value={option.id}>{option.text}</option>;
              })}
            </SelectInput>
          </Field>

          <Field label="Allocation notes" hint="Optional note recorded with the allocation.">
            <TextArea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="e.g. Ground-floor preference accommodated" />
          </Field>

          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" onClick={closeAllocate}>Cancel</Button>
            <Button type="submit" loading={busy} disabled={!bookingId || !bedId}>Allocate bed</Button>
          </div>
        </form>
        <ErrorNotice error={approvedBookings.error} onRetry={approvedBookings.refresh} />
      </Modal>

      <Modal
        open={Boolean(releaseTarget)}
        onClose={() => { setReleaseTarget(null); setReleaseReason(''); }}
        title="Release allocation"
        subtitle={releaseTarget ? `Bed ${releaseTarget.beds?.bed_label ?? '—'} · ${releaseTarget.beds?.rooms?.hostels?.name ?? 'Hostel'}` : undefined}
        maxWidth="max-w-lg"
        actions={(
          <>
            <Button variant="secondary" onClick={() => { setReleaseTarget(null); setReleaseReason(''); }} disabled={busy}>Keep allocation</Button>
            <Button variant="danger" onClick={confirmRelease} loading={busy}>Release allocation</Button>
          </>
        )}
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Releasing this allocation frees the bed and updates the placement record. This action should include a reason when possible.
          </div>
          <Field label="Release reason" hint="Optional, but recommended for the audit trail.">
            <TextInput value={releaseReason} onChange={(event) => setReleaseReason(event.target.value)} placeholder="Reason for releasing this allocation" />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
