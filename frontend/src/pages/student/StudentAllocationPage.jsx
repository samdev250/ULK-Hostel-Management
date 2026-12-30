import { useState } from 'react';
import { BedDouble, Building2, CalendarDays, CheckCircle2, Clock, MapPin, ShieldCheck, XCircle } from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { allocationsApi, waitingListApi } from '../../services/api/bookings.js';
import { hostelsApi } from '../../services/api/catalog.js';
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
  ProgressBar,
  Skeleton,
  StatusBadge,
} from '../../components/common/DashboardUI.jsx';
import { formatDate, formatNumber, titleCase } from '../../utils/format.js';

function hostelNames(ids, hostels) {
  if (!Array.isArray(ids) || ids.length === 0) return 'Any hostel';
  const names = ids.map((id) => hostels.find((hostel) => hostel.id === id)?.name).filter(Boolean);
  return names.length ? names.join(', ') : 'Selected hostels';
}

function hostelTone(selected) {
  return selected
    ? 'border-ulk-600 bg-ulk-50 ring-1 ring-ulk-600/20'
    : 'border-slate-200 bg-white hover:border-ulk-300 hover:bg-slate-50';
}

function scoreTone(score) {
  const value = Number(score ?? 0);
  if (value >= 75) return 'green';
  if (value >= 40) return 'gold';
  return 'amber';
}

export default function StudentAllocationPage() {
  const allocations = useApiResource(() => allocationsApi.list({ limit: 50 }), []);
  const waitingList = useApiResource(() => waitingListApi.list({ limit: 50 }), []);
  const hostels = useApiResource(() => hostelsApi.list({ limit: 100 }), []);
  const [preferredHostelIds, setPreferredHostelIds] = useState([]);
  const [busy, setBusy] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [declineTarget, setDeclineTarget] = useState(null);

  const allocationItems = Array.isArray(allocations.data) ? allocations.data : [];
  const waitingItems = Array.isArray(waitingList.data) ? waitingList.data : [];
  const hostelItems = Array.isArray(hostels.data) ? hostels.data : [];
  const activeAllocation = allocationItems.find((item) => item.status === 'active') ?? null;
  const pastAllocations = allocationItems.filter((item) => item.status !== 'active');
  const activeWaiting = waitingItems.find((item) => ['waiting', 'offered'].includes(item.status)) ?? null;
  const isWaiting = Boolean(activeWaiting);
  const offeredEntry = waitingItems.find((item) => item.status === 'offered') ?? null;
  const errors = [allocations.error, waitingList.error, hostels.error].filter(Boolean);
  const loading = allocations.loading || waitingList.loading;
  const refreshAll = () => [allocations, waitingList, hostels].forEach((item) => item.refresh());

  function toggleHostel(id) {
    setPreferredHostelIds((previous) => previous.includes(id)
      ? previous.filter((item) => item !== id)
      : [...previous, id]);
  }

  async function handleRespond(id, accept) {
    setBusy(`${accept ? 'accept' : 'decline'}:${id}`);
    setFeedback(null);
    try {
      await waitingListApi.respond(id, accept);
      setFeedback({ type: 'success', message: accept ? 'Offer accepted. Your allocation is being confirmed.' : 'Offer declined.' });
      setDeclineTarget(null);
      await Promise.all([waitingList.refresh(), allocations.refresh()]);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusy(null);
    }
  }

  async function handleJoin(event) {
    event.preventDefault();
    setBusy('join');
    setFeedback(null);
    try {
      await waitingListApi.join({ preferredHostelIds });
      setFeedback({ type: 'success', message: 'You have joined the waiting list.' });
      setPreferredHostelIds([]);
      await waitingList.refresh();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Allocation"
        title="Allocation & waiting list"
        subtitle="Track your confirmed bed placement, priority status, and vacancy offers."
        actions={activeAllocation ? <Badge tone="green"><CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />Allocated</Badge> : isWaiting ? <Badge tone="amber">On waiting list</Badge> : <Badge tone="slate">No active allocation</Badge>}
      />
      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />
      <ErrorNotice error={errors.length ? errors.join(' ') : null} onRetry={refreshAll} />

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-40 w-full lg:col-span-2" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : activeAllocation ? (
        <section className="overflow-hidden rounded-2xl border border-ulk-200 bg-gradient-to-br from-ulk-800 to-ulk-900 text-white shadow-sm">
          <div className="flex flex-col gap-5 p-6 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <IconTile icon={BedDouble} tone="gold" size="lg" />
              <div>
                <p className="eyebrow !text-gold-100">Confirmed allocation</p>
                <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                  {activeAllocation.beds?.rooms?.hostels?.name ?? 'Hostel'} · Room {activeAllocation.beds?.rooms?.room_number ?? '—'}
                </h2>
                <p className="mt-1 text-sm text-white/80">
                  Bed {activeAllocation.beds?.bed_label ?? '—'}{activeAllocation.beds?.rooms?.room_type ? ` · ${titleCase(activeAllocation.beds.rooms.room_type)}` : ''}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusBadge status={activeAllocation.status} />
                  <span className="inline-flex items-center gap-1.5 text-xs text-white/75"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />Allocated {formatDate(activeAllocation.allocated_at)}</span>
                </div>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:min-w-[320px]">
              <div className="rounded-xl border border-white/10 bg-white/10 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Room</p>
                <p className="mt-1 text-sm font-semibold text-white">{activeAllocation.beds?.rooms?.room_number ?? '—'}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/10 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Bed label</p>
                <p className="mt-1 text-sm font-semibold text-white">{activeAllocation.beds?.bed_label ?? '—'}</p>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <Panel title="Allocation status" subtitle="Your confirmed placement will appear here once assigned." icon={BedDouble}>
          <EmptyState
            compact
            icon={BedDouble}
            title={isWaiting ? 'No allocation yet' : 'No active allocation'}
            description={isWaiting ? 'You are on the waiting list. Accept an offer below when one becomes available.' : 'When the accommodation office assigns you a bed, the details will appear here.'}
          />
        </Panel>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Panel title="Active allocation details" subtitle="Bed, room, and residence information." icon={ShieldCheck}>
          {loading ? <Skeleton className="h-24 w-full" /> : !activeAllocation ? (
            <EmptyState compact icon={Building2} title="No confirmed bed yet" description="Allocation details are shown after an offer is accepted or an assignment is confirmed." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="surface-muted p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Residence</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">{activeAllocation.beds?.rooms?.hostels?.name ?? 'Hostel'}</p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" aria-hidden="true" />{activeAllocation.beds?.rooms?.hostels?.location || activeAllocation.beds?.rooms?.hostels?.campus_zone || 'Location not specified'}</p>
              </div>
              <div className="surface-muted p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Room & bed</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">Room {activeAllocation.beds?.rooms?.room_number ?? '—'} · Bed {activeAllocation.beds?.bed_label ?? '—'}</p>
                <p className="mt-1 text-xs text-slate-500">{titleCase(activeAllocation.beds?.rooms?.room_type) || 'Room type not specified'}</p>
              </div>
              <div className="surface-muted p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Allocated on</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">{formatDate(activeAllocation.allocated_at)}</p>
                <p className="mt-1 text-xs text-slate-500">Status: {titleCase(activeAllocation.status).replaceAll('_', ' ')}</p>
              </div>
              <div className="surface-muted p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Notes</p>
                <p className="mt-2 text-sm text-slate-700">{activeAllocation.notes || 'No notes recorded for this allocation.'}</p>
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Waiting list status" subtitle="Priority score and vacancy offers." icon={Clock}>
          {loading ? <Skeleton className="h-24 w-full" /> : waitingItems.length === 0 ? (
            <EmptyState compact icon={Clock} title="Not on the waiting list" description="Join the waiting list below to be considered when beds become available." />
          ) : (
            <ul className="space-y-3">
              {waitingItems.map((item) => (
                <li key={item.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">Priority score {formatNumber(item.priority_score)}</span>
                        <StatusBadge status={item.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">Preferred: {hostelNames(item.preferred_hostel_ids, hostelItems)}</p>
                      <p className="mt-1 text-xs text-slate-500">Joined {formatDate(item.created_at)}</p>
                      {item.offer_expires_at && (
                        <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-900">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />Offer expires {formatDate(item.offer_expires_at)}
                        </p>
                      )}
                      <div className="mt-3">
                        <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
                          <span>Priority indicator</span>
                          <span>{formatNumber(item.priority_score)}</span>
                        </div>
                        <ProgressBar value={Math.min(Number(item.priority_score ?? 0), 100)} max={100} tone={scoreTone(item.priority_score)} />
                      </div>
                    </div>
                    {item.status === 'offered' && (
                      <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                        <Button loading={busy === `accept:${item.id}`} disabled={Boolean(busy) && busy !== `accept:${item.id}`} onClick={() => handleRespond(item.id, true)}>
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />Accept offer
                        </Button>
                        <Button variant="danger" disabled={Boolean(busy)} onClick={() => setDeclineTarget(item)}>
                          <XCircle className="h-4 w-4" aria-hidden="true" />Decline
                        </Button>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Join waiting list" subtitle="Register for vacancy notifications for the active semester." icon={Clock}>
        {isWaiting ? (
          <EmptyState compact icon={CheckCircle2} title="You are already registered" description={offeredEntry ? 'You have an active offer above. Accept or decline it to continue.' : 'Your active waiting list entry is shown above. We will notify you when a matching bed becomes available.'} />
        ) : (
          <form onSubmit={handleJoin} className="space-y-5">
            <Field label="Preferred hostels" hint="Optional. Leave empty to be considered for any hostel with an available bed.">
              {hostels.loading ? (
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
              ) : hostelItems.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No hostels published.</p>
              ) : (
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {hostelItems.map((hostel) => {
                    const selected = preferredHostelIds.includes(hostel.id);
                    return (
                      <label key={hostel.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 text-sm transition ${hostelTone(selected)}`}>
                        <input type="checkbox" checked={selected} onChange={() => toggleHostel(hostel.id)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-ulk-700 focus:ring-ulk-600" />
                        <span className="min-w-0">
                          <span className="block font-medium text-slate-900">{hostel.name}</span>
                          <span className="mt-0.5 block text-xs text-slate-500">{hostel.campus_zone || hostel.location || 'Published residence'}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </Field>
            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <Button type="submit" loading={busy === 'join'}><Clock className="h-4 w-4" aria-hidden="true" />Join waiting list</Button>
              <p className="text-xs text-slate-500">You can keep your preferences broad to improve your chances.</p>
            </div>
          </form>
        )}
      </Panel>

      {pastAllocations.length > 0 && (
        <Panel title="Past allocations" subtitle="Released or closed placements." icon={Building2}>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>{['Residence', 'Room / Bed', 'Allocated', 'Released', 'Status'].map((label) => <th key={label} className="px-4 py-3">{label}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {pastAllocations.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-medium text-slate-900">{item.beds?.rooms?.hostels?.name ?? 'Hostel'}</td>
                    <td className="px-4 py-3 text-slate-700">Room {item.beds?.rooms?.room_number ?? '—'} · Bed {item.beds?.bed_label ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(item.allocated_at)}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(item.released_at)}</td>
                    <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Modal
        open={Boolean(declineTarget)}
        onClose={() => { if (!String(busy).startsWith('decline')) setDeclineTarget(null); }}
        title="Decline vacancy offer"
        subtitle={declineTarget ? `Priority score ${formatNumber(declineTarget.priority_score)} · ${hostelNames(declineTarget.preferred_hostel_ids, hostelItems)}` : ''}
        maxWidth="max-w-lg"
        actions={(
          <>
            <Button variant="secondary" onClick={() => setDeclineTarget(null)} disabled={String(busy).startsWith('decline')}>Keep offer</Button>
            <Button variant="danger" loading={busy === `decline:${declineTarget?.id}`} onClick={() => declineTarget && handleRespond(declineTarget.id, false)}>
              <XCircle className="h-4 w-4" aria-hidden="true" />Decline offer
            </Button>
          </>
        )}
      >
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Declining this offer passes the vacancy to the next eligible student. You may remain on the waiting list depending on the system rules, but this specific offer will be lost.
        </div>
      </Modal>
    </div>
  );
}

