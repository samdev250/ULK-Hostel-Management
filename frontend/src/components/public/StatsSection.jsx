import { BedDouble, Building2, DoorOpen, MapPin } from 'lucide-react';
import { formatNumber } from '../../utils/format.js';

const CARDS = [
  { key: 'hostels', label: 'Active hostels', icon: Building2 },
  { key: 'availableBeds', label: 'Beds available', icon: BedDouble },
  { key: 'rooms', label: 'Rooms catalogued', icon: DoorOpen },
  { key: 'campusZones', label: 'Campus zones', icon: MapPin },
];

export function StatsSection({ stats, live }) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-14" aria-label="Hostel catalog summary">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map(({ key, label, icon: Icon }) => (
          <div key={key} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">{label}</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ulk-50 text-ulk-600">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold tracking-tight text-ulk-900">
              {live ? formatNumber(stats[key]) : '—'}
            </p>
          </div>
        ))}
      </div>
      {live ? (
        <p className="mt-4 text-xs text-slate-500">
          {formatNumber(stats.beds)} total beds &middot; {formatNumber(stats.allocatedBeds)} allocated &middot;{' '}
          {formatNumber(stats.genderPolicies.male)} male, {formatNumber(stats.genderPolicies.female)} female and{' '}
          {formatNumber(stats.genderPolicies.mixed)} mixed hostels
        </p>
      ) : (
        <p className="mt-4 text-xs text-slate-500">
          Live figures are displayed once the hostel catalog is connected. No sample statistics are shown.
        </p>
      )}
    </section>
  );
}
