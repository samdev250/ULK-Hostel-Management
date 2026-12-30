import { useState } from 'react';
import { BedDouble, Building2, DoorOpen, Plus, RefreshCw, Settings2, Sparkles, Trash2, Wrench } from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { bedsApi, hostelsApi, roomsApi } from '../../services/api/catalog.js';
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
  ProgressBar,
  SelectInput,
  Skeleton,
  StatusBadge,
  TableEmpty,
  Tabs,
  TextArea,
  TextInput,
} from '../../components/common/DashboardUI.jsx';
import { formatNumber, genderLabel, titleCase } from '../../utils/format.js';

const INITIAL_HOSTEL = { name: '', campus: 'Kigali', genderPolicy: 'mixed', description: '', location: '', campusZone: '', contactPhone: '', contactEmail: '' };
const INITIAL_ROOM = { roomNumber: '', floor: '', roomType: 'double', capacity: '2', monthlyRent: '', semesterRent: '' };
const BED_STATUSES = ['available', 'maintenance', 'out_of_service'];

function fieldChange(setter, key) {
  return (event) => setter((prev) => ({ ...prev, [key]: event.target.value }));
}

function facilityLabel(item) {
  return typeof item === 'string' ? item : item.facility;
}

function facilityId(item) {
  return typeof item === 'string' ? null : item.id;
}

export default function AdminHostelsPage() {
  const [showInactive, setShowInactive] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [manageTab, setManageTab] = useState('overview');
  const [hostelForm, setHostelForm] = useState(INITIAL_HOSTEL);
  const [roomForm, setRoomForm] = useState(INITIAL_ROOM);
  const [bedForm, setBedForm] = useState({ bedLabel: '', status: 'available' });
  const [facilityName, setFacilityName] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const hostels = useApiResource(() => hostelsApi.list({ limit: 100, is_active: showInactive ? 'false' : 'true' }), [showInactive]);
  const hostel = useApiResource(() => (selectedId ? hostelsApi.get(selectedId) : Promise.resolve(null)), [selectedId]);
  const rooms = useApiResource(() => (selectedId ? roomsApi.list({ hostelId: selectedId, limit: 100 }) : Promise.resolve(null)), [selectedId]);
  const beds = useApiResource(() => (selectedRoomId ? bedsApi.list({ roomId: selectedRoomId, limit: 100 }) : Promise.resolve(null)), [selectedRoomId]);

  const hostelRows = Array.isArray(hostels.data) ? hostels.data : [];
  const roomRows = Array.isArray(rooms.data) ? rooms.data : (Array.isArray(hostel.data?.rooms) ? hostel.data.rooms : []);
  const bedRows = Array.isArray(beds.data) ? beds.data : [];
  const detail = hostel.data;
  const rawFacilities = detail?.facilities ?? detail?.hostel_facilities ?? [];
  const selectedRoom = roomRows.find((room) => room.id === selectedRoomId) ?? null;

  async function runAction(action, successText, after) {
    setBusy(true);
    setFeedback(null);
    try {
      await action();
      setFeedback({ type: 'success', message: successText });
      after?.();
      const tasks = [hostels.refresh()];
      if (selectedId) tasks.push(hostel.refresh(), rooms.refresh());
      if (selectedRoomId) tasks.push(beds.refresh());
      await Promise.all(tasks);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  }

  function openManage(row) {
    setSelectedId(row.id);
    setSelectedRoomId(null);
    setManageTab('overview');
    setFeedback(null);
  }

  function closeManage() {
    setSelectedId(null);
    setSelectedRoomId(null);
    setManageTab('overview');
  }

  function submitHostel(event) {
    event.preventDefault();
    const payload = {
      name: hostelForm.name.trim(),
      campus: hostelForm.campus,
      genderPolicy: hostelForm.genderPolicy,
      description: hostelForm.description.trim(),
      location: hostelForm.location.trim(),
      campusZone: hostelForm.campusZone.trim() || undefined,
      contactPhone: hostelForm.contactPhone.trim() || undefined,
      contactEmail: hostelForm.contactEmail.trim() || undefined,
    };
    runAction(() => hostelsApi.create(payload), 'Hostel created.', () => setHostelForm(INITIAL_HOSTEL));
  }

  function submitRoom(event) {
    event.preventDefault();
    const payload = {
      hostelId: selectedId,
      roomNumber: roomForm.roomNumber.trim(),
      floor: roomForm.floor !== '' ? Number(roomForm.floor) : undefined,
      roomType: roomForm.roomType,
      capacity: Number(roomForm.capacity),
      monthlyRent: Number(roomForm.monthlyRent),
      semesterRent: Number(roomForm.semesterRent),
    };
    runAction(() => roomsApi.create(payload), 'Room added.', () => setRoomForm(INITIAL_ROOM));
  }

  function submitBed(event) {
    event.preventDefault();
    runAction(
      () => bedsApi.create({ roomId: selectedRoomId, bedLabel: bedForm.bedLabel.trim(), status: bedForm.status }),
      'Bed added.',
      () => setBedForm({ bedLabel: '', status: 'available' }),
    );
  }

  const manageTabs = [
    { id: 'overview', label: 'Overview', icon: Building2 },
    { id: 'rooms', label: 'Rooms', icon: DoorOpen, count: roomRows.length },
    { id: 'beds', label: 'Beds', icon: BedDouble, count: selectedRoomId ? bedRows.length : undefined },
    { id: 'facilities', label: 'Facilities', icon: Sparkles, count: rawFacilities.length },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Hostels & rooms"
        subtitle="Manage residences, rooms, beds, and facilities from one place."
        actions={(
          <Button variant="secondary" onClick={() => hostels.refresh()} loading={hostels.loading}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
          </Button>
        )}
      />

      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />
      <ErrorNotice error={hostels.error} onRetry={hostels.refresh} />

      <Panel
        title="Residence catalogue"
        subtitle={`${hostelRows.length} ${showInactive ? 'inactive' : 'active'} hostel(s)`}
        icon={Building2}
        actions={(
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
            {[
              { value: false, label: 'Active' },
              { value: true, label: 'Inactive' },
            ].map((option) => {
              const active = showInactive === option.value;
              return (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => { setShowInactive(option.value); closeManage(); }}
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
        {hostels.loading && !hostelRows.length ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Hostel</th>
                  <th className="px-5 py-3 font-semibold">Policy</th>
                  <th className="px-5 py-3 font-semibold">Location</th>
                  <th className="px-5 py-3 font-semibold">Campus</th>
                  <th className="px-5 py-3 font-semibold">Availability</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hostelRows.map((row) => {
                  const available = row.availability?.available_beds ?? 0;
                  const total = row.availability?.total_beds ?? 0;
                  return (
                    <tr key={row.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{row.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{row.campus_zone ?? 'Campus zone not set'}</p>
                      </td>
                      <td className="px-5 py-4"><Badge tone="slate">{genderLabel(row.gender_policy)}</Badge></td>
                      <td className="px-5 py-4 text-slate-600">{row.location || '—'}</td>
                      <td className="px-5 py-4 text-slate-600">{row.campus || 'Kigali'}</td>
                      <td className="px-5 py-4">
                        {row.availability ? (
                          <div className="min-w-[140px]">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-700">{available} / {total} free</span>
                              <span className="text-slate-400">{total ? Math.round((available / total) * 100) : 0}%</span>
                            </div>
                            <ProgressBar value={available} max={Math.max(total, 1)} className="mt-2" />
                          </div>
                        ) : <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-5 py-4"><StatusBadge status={row.is_active ? 'active' : 'inactive'} /></td>
                      <td className="px-5 py-4 text-right">
                        <Button variant="secondary" size="sm" onClick={() => openManage(row)}>
                          <Settings2 className="h-3.5 w-3.5" aria-hidden="true" /> Manage
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {!hostelRows.length && <TableEmpty colSpan={7} label="No hostels found for this view." />}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="New hostel" subtitle="Create a residence and then add rooms, beds, and facilities." icon={Plus}>
        <form onSubmit={submitHostel} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Name" required><TextInput value={hostelForm.name} onChange={fieldChange(setHostelForm, 'name')} required /></Field>
            <Field label="Campus" required><SelectInput value={hostelForm.campus} onChange={fieldChange(setHostelForm, 'campus')}><option value="Kigali">Kigali</option><option value="Gisenyi">Gisenyi</option></SelectInput></Field>
            <Field label="Gender policy" required>
              <SelectInput value={hostelForm.genderPolicy} onChange={fieldChange(setHostelForm, 'genderPolicy')}>
                {['male', 'female', 'mixed'].map((policy) => <option key={policy} value={policy}>{genderLabel(policy)}</option>)}
              </SelectInput>
            </Field>
            <Field label="Location"><TextInput value={hostelForm.location} onChange={fieldChange(setHostelForm, 'location')} placeholder="e.g. Main campus" /></Field>
            <Field label="Campus zone"><TextInput value={hostelForm.campusZone} onChange={fieldChange(setHostelForm, 'campusZone')} placeholder="e.g. North zone" /></Field>
            <Field label="Contact phone"><TextInput value={hostelForm.contactPhone} onChange={fieldChange(setHostelForm, 'contactPhone')} placeholder="+250..." /></Field>
            <Field label="Contact email"><TextInput type="email" value={hostelForm.contactEmail} onChange={fieldChange(setHostelForm, 'contactEmail')} placeholder="hostel@ulk.ac.rw" /></Field>
          </div>
          <Field label="Description" hint="A short summary shown to students."><TextArea rows={2} value={hostelForm.description} onChange={fieldChange(setHostelForm, 'description')} /></Field>
          <Button type="submit" loading={busy}>Create hostel</Button>
        </form>
      </Panel>

      <Modal
        open={Boolean(selectedId)}
        onClose={closeManage}
        title={detail?.name ?? 'Manage hostel'}
        subtitle={detail ? `${genderLabel(detail.gender_policy)} · ${detail.location || 'Location not set'}` : 'Hostel details and setup.'}
        maxWidth="max-w-6xl"
        actions={detail ? (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => runAction(() => hostelsApi.update(selectedId, { isActive: !detail.is_active }), `Hostel ${detail.is_active ? 'deactivated' : 'activated'}.`)}
          >
            {detail.is_active ? 'Deactivate hostel' : 'Activate hostel'}
          </Button>
        ) : null}
      >
        <ErrorNotice error={hostel.error || rooms.error} onRetry={() => { hostel.refresh(); rooms.refresh(); }} />
        {hostel.loading && !detail ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-56" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <div className="space-y-5">
            <Tabs tabs={manageTabs} value={manageTab} onChange={setManageTab} />

            {manageTab === 'overview' && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="surface-muted p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Status</p>
                  <div className="mt-2"><StatusBadge status={detail?.is_active ? 'active' : 'inactive'} /></div>
                </div>
                <div className="surface-muted p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Gender policy</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{genderLabel(detail?.gender_policy)}</p>
                </div>
                <div className="surface-muted p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Rooms</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{formatNumber(roomRows.length)}</p>
                </div>
                <div className="surface-muted p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Contact</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{detail?.contact_phone || detail?.contact_email || '—'}</p>
                  {detail?.contact_phone && detail?.contact_email && <p className="mt-1 text-xs text-slate-500">{detail.contact_email}</p>}
                </div>
                <div className="surface-muted p-4 sm:col-span-2 lg:col-span-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Description</p>
                  <p className="mt-1 text-sm leading-6 text-slate-700">{detail?.description || 'No description provided yet.'}</p>
                </div>
              </div>
            )}

            {manageTab === 'rooms' && (
              <div className="space-y-5">
                <form onSubmit={submitRoom} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="flex items-center gap-2">
                    <DoorOpen className="h-4 w-4 text-ulk-700" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-slate-900">Add a room</h3>
                  </div>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Field label="Room number" required><TextInput value={roomForm.roomNumber} onChange={fieldChange(setRoomForm, 'roomNumber')} required /></Field>
                    <Field label="Floor"><TextInput type="number" value={roomForm.floor} onChange={fieldChange(setRoomForm, 'floor')} /></Field>
                    <Field label="Room type" required>
                      <SelectInput value={roomForm.roomType} onChange={fieldChange(setRoomForm, 'roomType')}>
                        {['single', 'double', 'triple', 'quad'].map((type) => <option key={type} value={type}>{titleCase(type)}</option>)}
                      </SelectInput>
                    </Field>
                    <Field label="Capacity" required><TextInput type="number" min="1" max="10" value={roomForm.capacity} onChange={fieldChange(setRoomForm, 'capacity')} required /></Field>
                    <Field label="Monthly rent" required><TextInput type="number" min="0" value={roomForm.monthlyRent} onChange={fieldChange(setRoomForm, 'monthlyRent')} required /></Field>
                    <Field label="Semester rent" required><TextInput type="number" min="0" value={roomForm.semesterRent} onChange={fieldChange(setRoomForm, 'semesterRent')} required /></Field>
                  </div>
                  <div className="mt-4">
                    <Button type="submit" loading={busy}>Add room</Button>
                  </div>
                </form>

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Room</th>
                        <th className="px-4 py-3 font-semibold">Type</th>
                        <th className="px-4 py-3 font-semibold">Floor</th>
                        <th className="px-4 py-3 font-semibold">Capacity</th>
                        <th className="px-4 py-3 font-semibold">Monthly</th>
                        <th className="px-4 py-3 font-semibold">Semester</th>
                        <th className="px-4 py-3 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {roomRows.map((room) => (
                        <tr key={room.id} className={`transition hover:bg-slate-50/70 ${selectedRoomId === room.id ? 'bg-ulk-50/60' : ''}`}>
                          <td className="px-4 py-3 font-semibold text-slate-900">Room {room.room_number}</td>
                          <td className="px-4 py-3 text-slate-600">{titleCase(room.room_type)}</td>
                          <td className="px-4 py-3 text-slate-600">{room.floor ?? '—'}</td>
                          <td className="px-4 py-3 text-slate-600">{room.capacity}</td>
                          <td className="px-4 py-3 text-slate-600">{formatNumber(room.monthly_rent)}</td>
                          <td className="px-4 py-3 text-slate-600">{formatNumber(room.semester_rent)}</td>
                          <td className="px-4 py-3 text-right">
                            <Button variant="secondary" size="sm" onClick={() => { setSelectedRoomId(room.id); setManageTab('beds'); }}>
                              <BedDouble className="h-3.5 w-3.5" aria-hidden="true" /> Beds
                            </Button>
                          </td>
                        </tr>
                      ))}
                      {!roomRows.length && <TableEmpty colSpan={7} label="No rooms in this hostel yet." />}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {manageTab === 'beds' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {selectedRoom ? `Beds · Room ${selectedRoom.room_number}` : 'Select a room'}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">Choose a room from the Rooms tab, then add or update beds here.</p>
                  </div>
                  {roomRows.length > 0 && (
                    <div className="w-full max-w-xs">
                      <Field label="Room">
                        <SelectInput value={selectedRoomId ?? ''} onChange={(event) => setSelectedRoomId(event.target.value || null)}>
                          <option value="">Select a room</option>
                          {roomRows.map((room) => <option key={room.id} value={room.id}>Room {room.room_number}</option>)}
                        </SelectInput>
                      </Field>
                    </div>
                  )}
                </div>

                {selectedRoomId ? (
                  <>
                    <ErrorNotice error={beds.error} onRetry={beds.refresh} />
                    <form onSubmit={submitBed} className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                      <Field label="Bed label" required><TextInput value={bedForm.bedLabel} onChange={fieldChange(setBedForm, 'bedLabel')} placeholder="A1" className="w-40" required /></Field>
                      <Field label="Status">
                        <SelectInput value={bedForm.status} onChange={fieldChange(setBedForm, 'status')} className="w-44">
                          {BED_STATUSES.map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
                        </SelectInput>
                      </Field>
                      <Button type="submit" loading={busy}>Add bed</Button>
                    </form>

                    {beds.loading ? (
                      <div className="space-y-3">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />)}</div>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                              <th className="px-4 py-3 font-semibold">Bed label</th>
                              <th className="px-4 py-3 font-semibold">Status</th>
                              <th className="px-4 py-3 font-semibold">Update status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 bg-white">
                            {bedRows.map((bed) => (
                              <tr key={bed.id} className="transition hover:bg-slate-50/70">
                                <td className="px-4 py-3 font-semibold text-slate-900">{bed.bed_label}</td>
                                <td className="px-4 py-3"><StatusBadge status={bed.status} /></td>
                                <td className="px-4 py-3">
                                  <SelectInput
                                    value={bed.status}
                                    aria-label={`Status for bed ${bed.bed_label}`}
                                    disabled={busy}
                                    onChange={(event) => runAction(() => bedsApi.update(bed.id, { status: event.target.value }), 'Bed status updated.')}
                                    className="mt-0 w-48 py-1.5"
                                  >
                                    {BED_STATUSES.map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
                                  </SelectInput>
                                </td>
                              </tr>
                            ))}
                            {!bedRows.length && <TableEmpty colSpan={3} label="No beds in this room yet." />}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                ) : (
                  <EmptyState compact icon={BedDouble} title="No room selected" description="Pick a room to manage its beds." action={<Button variant="secondary" size="sm" onClick={() => setManageTab('rooms')}>Go to rooms</Button>} />
                )}
              </div>
            )}

            {manageTab === 'facilities' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Facilities</h3>
                  <p className="mt-0.5 text-xs text-slate-500">Amenities shown to students on the hostel profile.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {rawFacilities.map((item) => {
                    const label = facilityLabel(item);
                    const fid = facilityId(item);
                    return (
                      <span key={fid ?? label} className="inline-flex items-center gap-2 rounded-full border border-ulk-200 bg-ulk-50 px-3 py-1.5 text-xs font-medium text-ulk-800">
                        <Wrench className="h-3 w-3" aria-hidden="true" />
                        {label}
                        {fid && (
                          <button type="button" aria-label={`Remove ${label}`} disabled={busy} onClick={() => runAction(() => hostelsApi.removeFacility(selectedId, fid), 'Facility removed.')} className="rounded-full p-0.5 text-ulk-700 transition hover:bg-white hover:text-red-600">
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </span>
                    );
                  })}
                  {!rawFacilities.length && <EmptyState compact icon={Sparkles} title="No facilities listed" description="Add facilities such as Wi-Fi, security, or study rooms." />}
                </div>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (facilityName.trim()) runAction(() => hostelsApi.addFacility(selectedId, facilityName.trim()), 'Facility added.', () => setFacilityName(''));
                  }}
                  className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                >
                  <div className="min-w-[240px] flex-1">
                    <Field label="New facility">
                      <TextInput value={facilityName} onChange={(event) => setFacilityName(event.target.value)} placeholder="e.g. Wi-Fi, Laundry, 24/7 security" required />
                    </Field>
                  </div>
                  <Button type="submit" loading={busy}><Plus className="h-4 w-4" aria-hidden="true" /> Add facility</Button>
                </form>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
