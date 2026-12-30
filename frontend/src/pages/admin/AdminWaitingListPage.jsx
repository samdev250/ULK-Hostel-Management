import { useState } from 'react';
import { BedDouble, ListOrdered, RefreshCw, Send, Trash2 } from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { allocationsApi, waitingListApi } from '../../services/api/bookings.js';
import {
  Badge,
  Button,
  ErrorNotice,
  Feedback,
  Field,
  Modal,
  PageHeader,
  Panel,
  ProgressBar,
  SelectInput,
  Skeleton,
  StatusBadge,
  TableEmpty,
} from '../../components/common/DashboardUI.jsx';
import { formatNumber } from '../../utils/format.js';

function describeBed(bed) {
  const id = bed.bedId ?? bed.id;
  const label = bed.bedLabel ?? bed.bed_label ?? id;
  const hostel = bed.hostelName ?? bed.rooms?.hostels?.name;
  const room = bed.roomNumber ?? bed.rooms?.room_number;
  return { id, text: [hostel, room ? `Room ${room}` : null, `Bed ${label}`].filter(Boolean).join(' · ') };
}

function normalizeExplanations(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => (typeof item === 'string' ? item : item?.reason)).filter(Boolean);
}

export default function AdminWaitingListPage() {
  const [ranked, setRanked] = useState(true);
  const [offerTarget, setOfferTarget] = useState(null);
  const [bedId, setBedId] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [suggesting, setSuggesting] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const list = useApiResource(
    () => (ranked ? waitingListApi.list({ ranked: true, limit: 100 }) : waitingListApi.list({ limit: 100 })),
    [ranked],
  );

  const rows = Array.isArray(list.data) ? list.data : [];
  const maxScore = rows.reduce((max, row) => {
    const score = Number(row.ranking?.priorityScore ?? row.priority_score ?? 0);
    return score > max ? score : max;
  }, 0);

  async function runAction(id, action, successText, after) {
    setBusyId(id);
    setFeedback(null);
    try {
      await action();
      setFeedback({ type: 'success', message: successText });
      after?.();
      await list.refresh();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusyId(null);
    }
  }

  async function loadSuggestions() {
    if (!offerTarget?.booking_id) {
      setFeedback({ type: 'error', message: 'This waiting-list entry has no booking to suggest beds for.' });
      return;
    }
    setSuggesting(true);
    setFeedback(null);
    try {
      const response = await allocationsApi.suggest(offerTarget.booking_id);
      const next = Array.isArray(response?.data) ? response.data : (Array.isArray(response) ? response : []);
      setSuggestions(next);
      setBedId('');
      setFeedback({ type: next.length ? 'success' : 'error', message: next.length ? `${next.length} suggested bed(s) found.` : 'No available beds were suggested for this booking.' });
    } catch (err) {
      setSuggestions([]);
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setSuggesting(false);
    }
  }

  function openOffer(row) {
    setOfferTarget(row);
    setBedId('');
    setSuggestions([]);
    setFeedback(null);
  }

  function closeOffer() {
    setOfferTarget(null);
    setBedId('');
    setSuggestions([]);
  }

  function confirmOffer() {
    if (!offerTarget) return;
    if (!bedId) {
      setFeedback({ type: 'error', message: 'Select a suggested bed before sending the offer.' });
      return;
    }
    runAction(
      offerTarget.id,
      () => waitingListApi.offer(offerTarget.id, { bedId }),
      'Accommodation offer sent.',
      closeOffer,
    );
  }

  function confirmRemove() {
    if (!removeTarget) return;
    runAction(
      removeTarget.id,
      () => waitingListApi.remove(removeTarget.id),
      'Entry removed from waiting list.',
      () => setRemoveTarget(null),
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Priority queue"
        title="Waiting list"
        subtitle="Review the accommodation queue, understand priority, and send vacancy offers."
        actions={(
          <Button variant="secondary" onClick={() => list.refresh()} loading={list.loading}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
          </Button>
        )}
      />

      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />

      <Panel
        title="Queue"
        subtitle={`${rows.length} ${ranked ? 'ranked' : 'standard'} entr${rows.length === 1 ? 'y' : 'ies'}`}
        icon={ListOrdered}
        actions={(
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
            {[
              { value: true, label: 'Ranked' },
              { value: false, label: 'Standard' },
            ].map((option) => {
              const active = ranked === option.value;
              return (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => { setRanked(option.value); setFeedback(null); }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${active ? 'bg-ulk-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        )}
        noPadding
      >
        {list.error && (
          <div className="space-y-3 border-b border-slate-100 p-5">
            <ErrorNotice
              error={ranked ? `Ranked list unavailable (an open application period may be required): ${list.error}` : list.error}
              onRetry={list.refresh}
            />
            {ranked && <Button variant="secondary" size="sm" onClick={() => setRanked(false)}>Load standard list instead</Button>}
          </div>
        )}

        {list.loading && !rows.length ? (
          <div className="space-y-3 p-6">{Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Rank</th>
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-5 py-3 font-semibold">Priority</th>
                  <th className="px-5 py-3 font-semibold">Why</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row, index) => {
                  const explanations = normalizeExplanations(row.ranking?.explanations ?? row.explanations);
                  const score = Number(row.ranking?.priorityScore ?? row.priority_score ?? 0);
                  return (
                    <tr key={row.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-ulk-50 px-2 text-xs font-bold text-ulk-800">
                          {index + 1}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">{row.students?.profiles?.full_name ?? '—'}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{row.students?.student_number ?? 'No student number'}{row.students?.profiles?.email ? ` · ${row.students.profiles.email}` : ''}</p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="min-w-[140px]">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm font-semibold text-slate-900">{formatNumber(score)}</span>
                            <Badge tone={score >= (maxScore * 0.75) ? 'green' : score >= (maxScore * 0.4) ? 'gold' : 'slate'}>
                              {score >= (maxScore * 0.75) ? 'High' : score >= (maxScore * 0.4) ? 'Medium' : 'Normal'}
                            </Badge>
                          </div>
                          <ProgressBar value={score} max={Math.max(maxScore, 1)} tone={score >= (maxScore * 0.75) ? 'green' : 'gold'} className="mt-2" />
                        </div>
                      </td>
                      <td className="max-w-sm px-5 py-4">
                        {explanations.length ? (
                          <div className="flex flex-wrap gap-1.5">
                            {explanations.slice(0, 3).map((item) => (
                              <span key={item} className="inline-flex rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-700">{item}</span>
                            ))}
                            {explanations.length > 3 && <span className="text-[11px] text-slate-500">+{explanations.length - 3} more</span>}
                          </div>
                        ) : <span className="text-xs text-slate-400">No ranking explanation</span>}
                      </td>
                      <td className="px-5 py-4"><StatusBadge status={row.status} /></td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button variant="secondary" size="sm" onClick={() => openOffer(row)} disabled={busyId === row.id || row.status === 'offered'}>
                            <Send className="h-3.5 w-3.5" aria-hidden="true" /> Offer bed
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => setRemoveTarget(row)} disabled={busyId === row.id}>
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!rows.length && <TableEmpty colSpan={6} label={list.error ? 'Queue unavailable. Switch to standard list or retry.' : 'The waiting list is empty.'} />}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal
        open={Boolean(offerTarget)}
        onClose={closeOffer}
        title="Send vacancy offer"
        subtitle={offerTarget ? `${offerTarget.students?.profiles?.full_name ?? 'Student'} · ${offerTarget.students?.student_number ?? 'No student number'}` : undefined}
        maxWidth="max-w-2xl"
        actions={(
          <>
            <Button variant="secondary" onClick={closeOffer} disabled={busyId === offerTarget?.id}>Cancel</Button>
            <Button onClick={confirmOffer} loading={busyId === offerTarget?.id} disabled={!bedId}>
              <Send className="h-4 w-4" aria-hidden="true" /> Send offer
            </Button>
          </>
        )}
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-ulk-200 bg-ulk-50/60 px-4 py-3 text-sm text-ulk-900">
            Load suggested beds for the student's booking, then select the bed to offer.
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[260px] flex-1">
              <Field label="Suggested bed" required hint={suggestions.length ? `${suggestions.length} bed(s) available to offer.` : 'Load suggestions to select a real bed.'}>
                <SelectInput value={bedId} onChange={(event) => setBedId(event.target.value)}>
                  <option value="">{suggestions.length ? 'Select a bed' : 'No suggestions loaded'}</option>
                  {suggestions.map((bed) => {
                    const option = describeBed(bed);
                    return <option key={option.id} value={option.id}>{option.text}</option>;
                  })}
                </SelectInput>
              </Field>
            </div>
            <Button type="button" variant="secondary" onClick={loadSuggestions} loading={suggesting}>
              <BedDouble className="h-4 w-4" aria-hidden="true" /> Suggest beds
            </Button>
          </div>
          {offerTarget?.booking_id && <p className="text-xs text-slate-500">Booking: <span className="font-mono">{offerTarget.booking_id}</span></p>}
        </div>
      </Modal>

      <Modal
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        title="Remove from waiting list"
        subtitle={removeTarget ? `${removeTarget.students?.profiles?.full_name ?? 'Student'} will be removed from the queue.` : undefined}
        maxWidth="max-w-lg"
        actions={(
          <>
            <Button variant="secondary" onClick={() => setRemoveTarget(null)} disabled={busyId === removeTarget?.id}>Keep entry</Button>
            <Button variant="danger" onClick={confirmRemove} loading={busyId === removeTarget?.id}>Remove entry</Button>
          </>
        )}
      >
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          This removes the student from the waiting list. Use this only when the request should no longer be considered.
        </div>
      </Modal>
    </div>
  );
}
