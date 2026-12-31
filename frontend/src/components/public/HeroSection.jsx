import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { StatusBanner } from '../../components/common/StatusBanner.jsx';
import { HERO_SLIDES } from '../../constants/media.js';
import { formatDate, formatNumber } from '../../utils/format.js';

const APPLICATION_STATES = {
  open: { label: 'Applications open', className: 'bg-emerald-100 text-emerald-800' },
  upcoming: { label: 'Applications open soon', className: 'bg-amber-100 text-amber-900' },
  closed: { label: 'Application window closed', className: 'bg-slate-100 text-slate-700' },
  unscheduled: { label: 'Dates to be announced', className: 'bg-slate-100 text-slate-700' },
};

export function HeroSection({ period, stats, status, error, reason, loading }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const state = APPLICATION_STATES[period?.applicationState] ?? APPLICATION_STATES.unscheduled;
  const live = Boolean(stats && (stats.hostels > 0 || stats.beds > 0));
  const slide = HERO_SLIDES[activeSlide];

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % HERO_SLIDES.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [playing, activeSlide]);

  function goToSlide(index) {
    setActiveSlide((index + HERO_SLIDES.length) % HERO_SLIDES.length);
  }

  const details = [
    ['Applications open', formatDate(period?.applicationStart)],
    ['Applications close', formatDate(period?.applicationEnd)],
    ['Semester begins', formatDate(period?.semesterStart)],
    ['Available beds', live ? `${formatNumber(stats.availableBeds)} of ${formatNumber(stats.beds)}` : 'Awaiting live catalog'],
  ];

  return (
    <div>
      <section className="border-b border-slate-200 bg-[#f4f8fb] text-slate-900" aria-label="ULK student accommodation">
        <div className="mx-auto max-w-6xl px-6 pb-8 pt-7 md:px-16 md:pt-10 lg:px-20 lg:pb-10 lg:pt-12">
          <div className="grid items-center gap-7 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
            <div className="order-2 lg:order-1">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-ulk-700">
                <span className="h-1 w-6 rounded-full bg-gold-500" aria-hidden="true" />
                Student accommodation
              </p>
              <h1 className="mt-3 max-w-xl text-4xl font-bold leading-[1.08] tracking-tight text-ulk-900 sm:text-5xl xl:text-6xl">
                Find your student hostel at ULK
              </h1>
              <p className="mt-4 max-w-lg text-base leading-7 text-slate-600 sm:text-lg">
                Explore on-campus hostels, check bed availability, and follow your booking and allocation from one place.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/#hostels" className="inline-flex items-center gap-2 rounded-lg bg-ulk-header px-5 py-3 text-sm font-semibold text-white transition hover:bg-ulk-800">
                  Explore hostels <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/register" className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-ulk-900 transition hover:border-ulk-600 hover:text-ulk-700">
                  Create account
                </Link>
              </div>
            </div>

            <div className="order-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_12px_32px_-18px_rgba(10,47,94,0.35)] lg:order-2">
              <div className="relative aspect-[2/1] overflow-hidden bg-ulk-900 lg:aspect-[1.7/1]">
                {HERO_SLIDES.map((item, index) => (
                  <img
                    key={item.src}
                    src={item.src}
                    alt={activeSlide === index ? item.alt : ''}
                    aria-hidden={activeSlide !== index}
                    className="absolute inset-0 h-full w-full object-contain transition-opacity duration-700 motion-reduce:transition-none lg:object-cover"
                    style={{ opacity: activeSlide === index ? 1 : 0 }}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ulk-700">Campus gallery</p>
                  <p className="truncate text-xs text-slate-600" title={slide.alt}>{slide.alt}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" onClick={() => goToSlide(activeSlide - 1)} aria-label="Previous campus photo"
                    className="rounded-full p-2 text-ulk-800 hover:bg-ulk-50">
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-9 text-center text-xs font-medium text-slate-500">{activeSlide + 1} / {HERO_SLIDES.length}</span>
                  <button type="button" onClick={() => goToSlide(activeSlide + 1)} aria-label="Next campus photo"
                    className="rounded-full p-2 text-ulk-800 hover:bg-ulk-50">
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => setPlaying((value) => !value)}
                    aria-label={playing ? 'Pause campus slideshow' : 'Play campus slideshow'}
                    className="rounded-full p-2 text-ulk-800 hover:bg-ulk-50">
                    {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <aside className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:mt-10 lg:p-6" aria-label="Application overview">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ulk-50 text-ulk-700">
                  <CalendarDays className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ulk-700">Current application cycle</p>
                  <h2 className="text-lg font-semibold text-slate-900">{period?.name ?? 'No active period published'}</h2>
                </div>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${state.className}`}>{state.label}</span>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-slate-100 pt-4 md:grid-cols-4">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
            <Link to="/#application" className="mt-4 inline-block text-sm font-semibold text-ulk-700 hover:underline">
              View key dates
            </Link>
          </aside>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 pt-8">
        <StatusBanner status={status} error={error} />
        {reason && <p className="mt-2 text-xs text-slate-500">{reason}</p>}
        {loading && <p className="mt-2 text-xs text-slate-500">Loading live hostel catalog and academic period…</p>}
      </div>
    </div>
  );
}
