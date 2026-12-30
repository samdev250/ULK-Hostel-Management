import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck2, CalendarDays, CalendarRange } from 'lucide-react';
import { formatDate } from '../../utils/format.js';

const STATE_LABELS = {
  open: 'Accepting applications',
  upcoming: 'Opens soon',
  closed: 'Window closed',
  unscheduled: 'To be announced',
};

export function ApplicationSection({ period, upcomingPeriods }) {
  const dates = [
    { label: 'Applications open', value: period?.applicationStart, icon: CalendarDays },
    { label: 'Applications close', value: period?.applicationEnd, icon: CalendarRange },
    { label: 'Semester begins', value: period?.semesterStart, icon: CalendarCheck2 },
    { label: 'Semester ends', value: period?.semesterEnd, icon: CalendarCheck2 },
  ];

  return (
    <section id="application" className="scroll-mt-20 mx-auto max-w-6xl px-6 py-16">
      <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ulk-600">Academic calendar</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Key application dates</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Booking windows are set by the active academic period. Dates below are published directly from the system calendar.
          </p>

          {period ? (
            <div className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-ulk-50 px-5 py-4">
                <div>
                  <p className="text-xs font-medium text-ulk-700">Active period</p>
                  <h3 className="text-base font-semibold text-ulk-900">{period.name}</h3>
                </div>
                <span className="rounded-full bg-ulk-700 px-3 py-1 text-xs font-semibold text-white">
                  {STATE_LABELS[period.applicationState] ?? STATE_LABELS.unscheduled}
                </span>
              </div>
              <dl className="divide-y divide-slate-100 px-5">
                {dates.map(({ label, value, icon: Icon }) => (
                  <div key={label} className="flex items-center justify-between gap-4 py-4 text-sm">
                    <dt className="inline-flex items-center gap-2 text-slate-600">
                      <Icon className="h-4 w-4 text-ulk-600" aria-hidden="true" />
                      {label}
                    </dt>
                    <dd className="font-medium text-slate-900">{formatDate(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : (
            <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-sm text-slate-600">
              No active academic period has been published yet. Application dates will appear here once the next cycle is opened.
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">Ready to apply?</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Sign in to check your eligibility, submit a hostel booking application and view your allocation status.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-md bg-ulk-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-ulk-700">
              Create account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/login" className="rounded-md border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-ulk-600 hover:text-ulk-700">
              Sign in
            </Link>
          </div>

          {upcomingPeriods?.length > 0 && (
            <div className="mt-8 border-t border-slate-100 pt-5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Upcoming cycles</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {upcomingPeriods.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3">
                    <span>{item.name}</span>
                    <span className="text-xs text-slate-500">{formatDate(item.semesterStart)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
