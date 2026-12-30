import { BarChart3, BedDouble, Clock3, FileCheck2, Wrench } from 'lucide-react';
import { CAMPUS_IMAGES } from '../../constants/media.js';

const FEATURES = [
  {
    icon: BedDouble,
    title: 'Aggregate bed availability',
    description: 'Availability is calculated from active allocations for the current academic period, so published counts reflect real capacity.',
  },
  {
    icon: FileCheck2,
    title: 'Structured booking workflow',
    description: 'Submit semester applications within the published window and follow each status change with a traceable booking reference.',
  },
  {
    icon: Clock3,
    title: 'Waiting list and preferences',
    description: 'When demand exceeds capacity, ranked waiting lists and accommodation preferences support a consistent allocation process.',
  },
  {
    icon: Wrench,
    title: 'Maintenance reporting',
    description: 'Students can report room or facility issues and administrators can track resolution from one place.',
  },
  {
    icon: BarChart3,
    title: 'Institutional oversight',
    description: 'Administrators manage hostels, rooms, periods, approvals and occupancy with role-protected tools and reporting.',
  },
];

export function FeaturesSection() {
  return (
    <section
      className="relative bg-cover bg-center py-16 text-white"
      style={{ backgroundImage: `url(${CAMPUS_IMAGES.garden})` }}
    >
      <div className="absolute inset-0 bg-ulk-900/55" aria-hidden="true" />
      <div className="relative mx-auto max-w-6xl px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ulk-100">Built for the whole campus</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight">A clearer way to manage accommodation</h2>
          <p className="mt-3 text-sm leading-6 text-ulk-100">
            One system connecting students, hostel administrators and institutional accommodation planning.
          </p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="rounded-xl border border-white/15 bg-white/5 p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-emerald-300">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-base font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-ulk-100">{description}</p>
            </div>
          ))}
          <div className="rounded-xl border border-emerald-300/30 bg-emerald-300/10 p-6">
            <h3 className="text-base font-semibold">On-campus only</h3>
            <p className="mt-2 text-sm leading-6 text-ulk-100">
              This portal covers ULK-KIGALI on-campus hostels. Private off-campus housing is not listed or allocated here.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
