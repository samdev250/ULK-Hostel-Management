import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, Building2, Mail, MapPin, Phone, Search, Users } from 'lucide-react';
import { CAMPUS_GALLERY } from '../../constants/media.js';
import { formatNumber, genderLabel, titleCase } from '../../utils/format.js';

function formatRentRange(range) {
  if (!range) return null;
  if (range.minMonthlyRent || range.maxMonthlyRent) {
    const min = formatNumber(range.minMonthlyRent);
    return range.minMonthlyRent === range.maxMonthlyRent ? `${min} / month` : `${min} – ${formatNumber(range.maxMonthlyRent)} / month`;
  }
  if (range.minSemesterRent || range.maxSemesterRent) {
    const min = formatNumber(range.minSemesterRent);
    return range.minSemesterRent === range.maxSemesterRent ? `${min} / semester` : `${min} – ${formatNumber(range.maxSemesterRent)} / semester`;
  }
  return null;
}

function HostelCard({ hostel, index }) {
  const primaryImage = hostel.images?.find((image) => image.isPrimary && image.url) ?? hostel.images?.find((image) => image.url);
  const campusFallback = CAMPUS_GALLERY[index % CAMPUS_GALLERY.length];
  const availability = hostel.availability;
  const percentage = availability?.totalBeds
    ? Math.round((availability.availableBeds / availability.totalBeds) * 100)
    : 0;
  const rent = formatRentRange(hostel.rentRange);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <div
        className="relative flex h-40 items-center justify-center bg-cover bg-center"
        style={primaryImage ? undefined : { backgroundImage: `url(${campusFallback.src})` }}
      >
        {primaryImage ? (
          <img src={primaryImage.url} alt={primaryImage.altText || hostel.name} className="h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 bg-ulk-900/50" aria-hidden="true" />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-ulk-900">
          {genderLabel(hostel.genderPolicy)}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-ulk-900/80 px-3 py-1 text-xs font-semibold text-white">
          {hostel.campus || 'Kigali'} campus
        </span>
        {hostel.campusZone && (
          <span className="absolute bottom-3 right-3 rounded-full bg-ulk-900/80 px-3 py-1 text-xs font-medium text-white">
            {hostel.campusZone}
          </span>
        )}
        {!primaryImage && (
          <span className="absolute bottom-3 left-3 text-[11px] font-medium text-white/90">ULK campus view</span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold text-slate-900">{hostel.name}</h3>
        {hostel.location && (
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {hostel.location}
          </p>
        )}
        {hostel.description && <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{hostel.description}</p>}

        <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-3">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <BedDouble className="h-4 w-4 text-ulk-600" aria-hidden="true" />
              Bed availability
            </span>
            <span className={availability?.availableBeds ? 'text-ulk-700' : 'text-slate-500'}>
              {availability ? `${formatNumber(availability.availableBeds)} / ${formatNumber(availability.totalBeds)} free` : 'Not published'}
            </span>
          </div>
          {availability?.totalBeds > 0 && (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100} aria-label={`${hostel.name} available beds`}>
              <div className="h-full rounded-full bg-ulk-600" style={{ width: `${percentage}%` }} />
            </div>
          )}
        </div>

        {hostel.facilities?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {hostel.facilities.slice(0, 4).map((facility) => (
              <span key={facility} className="rounded-md bg-ulk-50 px-2 py-1 text-xs font-medium text-ulk-700">
                {facility}
              </span>
            ))}
            {hostel.facilities.length > 4 && (
              <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">
                +{hostel.facilities.length - 4} more
              </span>
            )}
          </div>
        )}

        <dl className="mt-4 space-y-1.5 text-xs text-slate-600">
          {hostel.roomTypes?.length > 0 && (
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Room types
              </dt>
              <dd className="font-medium text-slate-800">{hostel.roomTypes.map(titleCase).join(', ')}</dd>
            </div>
          )}
          {rent && (
            <div className="flex items-center justify-between gap-3">
              <dt>Published rate</dt>
              <dd className="font-medium text-slate-800">{rent}</dd>
            </div>
          )}
        </dl>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ulk-700 hover:text-ulk-900">
            Sign in to apply
            <span aria-hidden="true">&rarr;</span>
          </Link>
          <div className="flex items-center gap-2 text-slate-400">
            {hostel.contactPhone && (
              <a href={`tel:${hostel.contactPhone}`} aria-label={`Call ${hostel.name}`} className="hover:text-ulk-700">
                <Phone className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            {hostel.contactEmail && (
              <a href={`mailto:${hostel.contactEmail}`} aria-label={`Email ${hostel.name}`} className="hover:text-ulk-700">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function HostelShowcase({ hostels, filters, loading, live }) {
  const [query, setQuery] = useState('');
  const [genderPolicy, setGenderPolicy] = useState('all');
  const [campus, setCampus] = useState('all');
  const [campusZone, setCampusZone] = useState('all');

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (hostels ?? []).filter((hostel) => {
      if (genderPolicy !== 'all' && hostel.genderPolicy !== genderPolicy) return false;
      if (campus !== 'all' && hostel.campus !== campus) return false;
      if (campusZone !== 'all' && hostel.campusZone !== campusZone) return false;
      if (!term) return true;
      return [hostel.name, hostel.location, hostel.campusZone, ...(hostel.facilities ?? [])]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term));
    });
  }, [hostels, query, genderPolicy, campus, campusZone]);

  return (
    <section id="hostels" className="scroll-mt-20 bg-white py-16">
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ulk-600">On-campus residences</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Explore hostels and bed availability</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Compare gender policies, facilities, campus zones and published rates from the live hostel catalog.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search hostels, zones or facilities"
              aria-label="Search hostels"
              className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ulk-600 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={campus} onChange={(event) => setCampus(event.target.value)} aria-label="Filter by campus" className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-ulk-600 focus:outline-none">
              <option value="all">All campuses</option>
              {(filters?.campuses ?? ['Kigali', 'Gisenyi']).map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
            {['all', ...(filters?.genderPolicies ?? [])].map((policy) => (
              <button
                key={policy}
                type="button"
                onClick={() => setGenderPolicy(policy)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  genderPolicy === policy ? 'bg-ulk-700 text-white' : 'bg-white text-slate-700 hover:bg-ulk-50'
                }`}
              >
                {policy === 'all' ? 'All policies' : genderLabel(policy)}
              </button>
            ))}
            <select
              value={campusZone}
              onChange={(event) => setCampusZone(event.target.value)}
              aria-label="Filter by campus zone"
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-ulk-600 focus:outline-none"
            >
              <option value="all">All campus zones</option>
              {(filters?.campusZones ?? []).map((zone) => (
                <option key={zone} value={zone}>{zone}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p className="mt-10 text-center text-sm text-slate-500">Loading hostels…</p>
        ) : filtered.length > 0 ? (
          <>
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((hostel, index) => <HostelCard key={hostel.id} hostel={hostel} index={index} />)}
            </div>
            <p className="mt-6 text-xs text-slate-500">
              Showing {filtered.length} of {hostels.length} active hostels. Published rates are shown as recorded in the catalog.
            </p>
          </>
        ) : (
          <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
            <Building2 className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              {!live ? 'Hostel catalog not available yet' : 'No hostels match your filters'}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              {!live
                ? 'Sign in once the database is connected to view published on-campus residences and bed availability.'
                : 'Try clearing the search or changing the gender policy and campus zone filters.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
