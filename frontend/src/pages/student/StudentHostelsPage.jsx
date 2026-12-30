import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, Building2, DoorOpen, MapPin, Search, Sparkles, Wifi } from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { academicPeriodsApi, hostelsApi, roomsApi } from '../../services/api/catalog.js';
import {
  Badge,
  Button,
  EmptyState,
  ErrorNotice,
  Field,
  Modal,
  PageHeader,
  Panel,
  ProgressBar,
  SelectInput,
  Skeleton,
  StatusBadge,
  Tabs,
  TextInput,
} from '../../components/common/DashboardUI.jsx';
import { CAMPUS_GALLERY } from '../../constants/media.js';
import { formatDate, formatNumber, genderLabel, titleCase } from '../../utils/format.js';

function hostelImage(hostel, index) {
  const images = Array.isArray(hostel.hostel_images) ? hostel.hostel_images : [];
  const primary = images
    .map((image) => ({ ...image, url: image.url ?? (/^https?:\/\//i.test(image.storage_path ?? '') ? image.storage_path : null) }))
    .filter((image) => image.url)
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary))[0];
  return primary
    ? { src: primary.url, alt: primary.alt_text || hostel.name, fallback: false }
    : { ...CAMPUS_GALLERY[index % CAMPUS_GALLERY.length], fallback: true };
}

function hostelFacilities(hostel) {
  return (hostel.hostel_facilities ?? hostel.facilities ?? [])
    .map((item) => (typeof item === 'string' ? item : item?.facility))
    .filter(Boolean);
}

function HostelCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <Skeleton className="h-44 w-full rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    </div>
  );
}

export default function StudentHostelsPage() {
  const hostels = useApiResource(() => hostelsApi.list({ limit: 100 }), []);
  const period = useApiResource(() => academicPeriodsApi.active(), []);
  const [search, setSearch] = useState('');
  const [genderPolicy, setGenderPolicy] = useState('all');
  const [campusZone, setCampusZone] = useState('all');
  const [selectedHostelId, setSelectedHostelId] = useState(null);
  const [detailTab, setDetailTab] = useState('overview');
  const selectedRooms = useApiResource(
    () => (selectedHostelId ? roomsApi.list({ hostelId: selectedHostelId, limit: 100 }) : Promise.resolve(null)),
    [selectedHostelId],
  );

  const items = Array.isArray(hostels.data) ? hostels.data : [];
  const zones = [...new Set(items.map((item) => item.campus_zone).filter(Boolean))].sort();
  const term = search.trim().toLowerCase();
  const filtered = items.filter((hostel) => {
    if (genderPolicy !== 'all' && hostel.gender_policy !== genderPolicy) return false;
    if (campusZone !== 'all' && hostel.campus_zone !== campusZone) return false;
    if (!term) return true;
    return [hostel.name, hostel.location, hostel.campus_zone, ...hostelFacilities(hostel)]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(term));
  });

  const selectedHostel = items.find((item) => item.id === selectedHostelId) ?? null;
  const roomItems = Array.isArray(selectedRooms.data) ? selectedRooms.data : [];
  const rents = roomItems.map((room) => Number(room.monthly_rent)).filter(Number.isFinite);
  const rentRange = rents.length
    ? `${formatNumber(Math.min(...rents))}${Math.min(...rents) === Math.max(...rents) ? '' : ` – ${formatNumber(Math.max(...rents))}`} / month`
    : null;
  const resources = [hostels, period];
  const errors = resources.map((item) => item.error).filter(Boolean);
  const retryAll = () => resources.forEach((item) => item.refresh());

  const detailTabs = useMemo(() => ([
    { id: 'overview', label: 'Overview', icon: Building2 },
    { id: 'rooms', label: 'Rooms', icon: DoorOpen, count: roomItems.length || undefined },
    { id: 'facilities', label: 'Facilities', icon: Wifi, count: selectedHostel ? hostelFacilities(selectedHostel).length || undefined : undefined },
  ]), [roomItems.length, selectedHostel]);

  function openHostel(id) {
    setSelectedHostelId(id);
    setDetailTab('overview');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Accommodation catalogue"
        title="Discover hostels"
        subtitle={period.data
          ? `${period.data.name} · Applications ${formatDate(period.data.application_start)} – ${formatDate(period.data.application_end)}`
          : 'Browse published residences, compare facilities, and check live bed availability before applying.'}
        actions={period.data ? <StatusBadge status={period.data.applicationState ?? 'active'} /> : null}
      />
      <ErrorNotice error={errors.length ? errors.join(' ') : null} onRetry={retryAll} />

      <Panel title="Find a residence" subtitle="Filter by name, gender policy, or campus zone." icon={Search}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Search">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <TextInput type="search" value={search} onChange={(event) => setSearch(event.target.value)}
                placeholder="Name, location or facility" className="!pl-9" />
            </div>
          </Field>
          <Field label="Gender policy">
            <SelectInput value={genderPolicy} onChange={(event) => setGenderPolicy(event.target.value)}>
              <option value="all">All policies</option>
              {['male', 'female', 'mixed'].map((policy) => <option key={policy} value={policy}>{genderLabel(policy)}</option>)}
            </SelectInput>
          </Field>
          <Field label="Campus zone">
            <SelectInput value={campusZone} onChange={(event) => setCampusZone(event.target.value)}>
              <option value="all">All campus zones</option>
              {zones.map((zone) => <option key={zone} value={zone}>{zone}</option>)}
            </SelectInput>
          </Field>
        </div>
        <p className="mt-4 text-xs text-slate-500">Showing {filtered.length} of {items.length} published hostels.</p>
      </Panel>

      {hostels.loading ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => <HostelCardSkeleton key={index} />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No hostels found"
          description="Try clearing the search or changing the gender policy and campus zone filters."
          action={<Button variant="secondary" onClick={() => { setSearch(''); setGenderPolicy('all'); setCampusZone('all'); }}>Clear filters</Button>}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((hostel, index) => {
            const image = hostelImage(hostel, index);
            const facilities = hostelFacilities(hostel);
            const availability = hostel.availability;
            const total = Number(availability?.total_beds ?? 0);
            const available = Number(availability?.available_beds ?? 0);
            return (
              <article key={hostel.id} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,56,39,0.04)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-12px_rgba(16,56,39,0.18)]">
                <div className="relative h-44 bg-ulk-900">
                  <img src={image.src} alt={image.alt || hostel.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ulk-900/70 via-ulk-900/10 to-transparent" aria-hidden="true" />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ulk-900 shadow-sm">{genderLabel(hostel.gender_policy)}</span>
                    {hostel.campus_zone && <span className="rounded-full bg-ulk-900/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">{hostel.campus_zone}</span>}
                  </div>
                  <div className="absolute inset-x-4 bottom-3">
                    <p className="text-base font-bold tracking-tight text-white">{hostel.name}</p>
                    {hostel.location && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-white/85">
                        <MapPin className="h-3 w-3" aria-hidden="true" />{hostel.location}
                      </p>
                    )}
                  </div>
                  {image.fallback && <span className="absolute right-3 top-3 rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-medium text-white/90">ULK campus view</span>}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  {hostel.description && <p className="line-clamp-2 text-sm leading-6 text-slate-600">{hostel.description}</p>}
                  <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        <BedDouble className="h-4 w-4 text-ulk-600" aria-hidden="true" />Bed availability
                      </span>
                      <span className={available > 0 ? 'font-semibold text-ulk-700' : 'text-slate-500'}>
                        {availability ? `${formatNumber(available)} / ${formatNumber(total)} free` : 'Not published'}
                      </span>
                    </div>
                    {total > 0 && <ProgressBar value={available} max={total} className="mt-2.5" tone={available > 0 ? 'green' : 'amber'} />}
                  </div>
                  {facilities.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {facilities.slice(0, 4).map((facility) => <Badge key={facility} tone="green" className="!text-[11px]">{facility}</Badge>)}
                      {facilities.length > 4 && <Badge tone="slate" className="!text-[11px]">+{facilities.length - 4} more</Badge>}
                    </div>
                  )}
                  <div className="mt-auto pt-5">
                    <Button variant="secondary" className="w-full" onClick={() => openHostel(hostel.id)}>
                      <Building2 className="h-4 w-4" aria-hidden="true" />View rooms &amp; apply
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedHostel)}
        onClose={() => setSelectedHostelId(null)}
        title={selectedHostel?.name ?? 'Hostel details'}
        subtitle={selectedHostel ? `${genderLabel(selectedHostel.gender_policy)}${selectedHostel.campus_zone ? ` · ${selectedHostel.campus_zone}` : ''}${selectedHostel.location ? ` · ${selectedHostel.location}` : ''}` : ''}
        maxWidth="max-w-4xl"
        actions={selectedHostel ? (
          <>
            <Button variant="secondary" onClick={() => setSelectedHostelId(null)}>Close</Button>
            <Link to="/student/bookings" state={{ hostelId: selectedHostel.id }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-ulk-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-ulk-600">
              <Sparkles className="h-4 w-4" aria-hidden="true" />Apply for this hostel
            </Link>
          </>
        ) : null}
      >
        {selectedHostel && (
          <div className="space-y-5">
            <Tabs tabs={detailTabs} value={detailTab} onChange={setDetailTab} />
            {detailTab === 'overview' && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="surface-muted p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Bed availability</p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {selectedHostel.availability
                        ? `${formatNumber(selectedHostel.availability.available_beds)} available of ${formatNumber(selectedHostel.availability.total_beds)}`
                        : 'Not published'}
                    </p>
                    {selectedHostel.availability?.total_beds > 0 && (
                      <ProgressBar value={selectedHostel.availability.available_beds} max={selectedHostel.availability.total_beds} className="mt-3" />
                    )}
                    {selectedHostel.availability && <p className="mt-2 text-xs text-slate-500">{formatNumber(selectedHostel.availability.allocated_beds)} currently allocated</p>}
                  </div>
                  <div className="surface-muted p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Published room rent</p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">{rentRange ?? 'Not published'}</p>
                    <p className="mt-2 text-xs text-slate-500">Based on published room rates for this residence.</p>
                  </div>
                  <div className="surface-muted p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Location</p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">{selectedHostel.location || '—'}</p>
                    <p className="mt-2 text-xs text-slate-500">{selectedHostel.campus_zone || 'Campus zone not specified'}</p>
                  </div>
                </div>
                {selectedHostel.description && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">About this residence</p>
                    <p className="mt-2 text-sm leading-7 text-slate-700">{selectedHostel.description}</p>
                  </div>
                )}
              </div>
            )}
            {detailTab === 'rooms' && (
              <div>
                {selectedRooms.loading ? (
                  <div className="space-y-2">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />)}</div>
                ) : roomItems.length === 0 ? (
                  <EmptyState compact icon={DoorOpen} title="No rooms published" description="Room details will appear once the hostel catalog is populated." />
                ) : (
                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                        <tr>{['Room', 'Type', 'Capacity', 'Monthly rent'].map((label) => <th key={label} className="px-4 py-3">{label}</th>)}</tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {roomItems.map((room) => (
                          <tr key={room.id} className="hover:bg-slate-50/60">
                            <td className="px-4 py-3 font-semibold text-slate-900">{room.room_number}</td>
                            <td className="px-4 py-3 text-slate-700">{titleCase(room.room_type)}</td>
                            <td className="px-4 py-3 text-slate-700">{formatNumber(room.capacity)}</td>
                            <td className="px-4 py-3 text-slate-700">{formatNumber(room.monthly_rent)} / month</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {selectedRooms.error && <ErrorNotice error={selectedRooms.error} onRetry={selectedRooms.refresh} />}
              </div>
            )}
            {detailTab === 'facilities' && (
              <div>
                {hostelFacilities(selectedHostel).length === 0 ? (
                  <EmptyState compact icon={Wifi} title="No facilities listed" description="Facility information will appear once published by the hostel office." />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {hostelFacilities(selectedHostel).map((facility) => (
                      <span key={facility} className="inline-flex items-center gap-2 rounded-xl border border-ulk-100 bg-ulk-50 px-3 py-2 text-sm font-medium text-ulk-800">
                        <span className="h-1.5 w-1.5 rounded-full bg-ulk-600" aria-hidden="true" />{facility}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
