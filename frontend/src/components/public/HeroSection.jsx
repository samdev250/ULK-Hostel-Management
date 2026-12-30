import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react';
import { StatusBanner } from '../../components/common/StatusBanner.jsx';
import { HERO_SLIDES } from '../../constants/media.js';
import { formatDate, formatNumber } from '../../utils/format.js';

const APPLICATION_STATES = {
  open: { label: 'Applications open', className: 'bg-emerald-100 text-emerald-800' },
  upcoming: { label: 'Applications open soon', className: 'bg-amber-100 text-amber-900' },
  closed: { label: 'Application window closed', className: 'bg-slate-200 text-slate-800' },
  unscheduled: { label: 'Dates to be announced', className: 'bg-slate-200 text-slate-800' },
};

export function HeroSection({ period, stats, status, error, reason, loading }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const state = APPLICATION_STATES[period?.applicationState] ?? APPLICATION_STATES.unscheduled;
  const live = Boolean(stats && (stats.hostels > 0 || stats.beds > 0));

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % HERO_SLIDES.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [activeSlide]);

  const goToSlide = (index) => {
    setActiveSlide((index + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  return (
    <div>
      <section className="relative overflow-hidden bg-ulk-900 text-white" aria-label="ULK-Kigali campus">
        {HERO_SLIDES.map((slide, index) => (
          <div
            key={slide.src}
            className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000"
            style={{ backgroundImage: `url(${slide.src})`, opacity: activeSlide === index ? 1 : 0 }}
            aria-hidden="true"
          />
        ))}
        <div className="absolute inset-0 hidden bg-gradient-to-r from-ulk-900/65 via-ulk-900/45 to-ulk-900/10 md:block" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ulk-900/65 via-ulk-900/20 to-transparent md:hidden" aria-hidden="true" />
        <div className="relative z-10 mx-auto grid max-w-6xl gap-12 px-6 py-20 md:px-16 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:px-20 lg:py-24">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ulk-100 [text-shadow:0_1px_5px_rgba(0,0,0,0.65)] md:[text-shadow:none]">ULK-KIGALI &middot; Student Accommodation Portal</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight [text-shadow:0_2px_12px_rgba(0,0,0,0.6)] sm:text-5xl md:[text-shadow:none] lg:text-6xl">
              Student Hostel Discovery &amp; Accommodation Management
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-ulk-100 [text-shadow:0_1px_5px_rgba(0,0,0,0.65)] sm:text-lg md:[text-shadow:none]">
              Discover on-campus hostels, check live bed availability, submit your semester booking
              application, and follow your allocation from one centralized platform.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-semibold text-ulk-900 transition hover:bg-ulk-100"
              >
                Create student account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-md border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Sign in
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-ulk-100">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                On-campus accommodation only
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                Verified student allocation process
              </span>
            </div>
          </div>

          <aside className="rounded-xl border border-white/20 bg-ulk-900/65 p-6 backdrop-blur-md" aria-label="Application overview">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ulk-100">Current application cycle</p>
                <h2 className="mt-2 text-xl font-semibold text-white">{period?.name ?? 'No active period published'}</h2>
              </div>
              <span className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${state.className}`}>
                {state.label}
              </span>
            </div>

            <dl className="mt-6 space-y-4 border-t border-white/20 pt-5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ulk-100">Applications open</dt>
                <dd className="font-medium text-white">{formatDate(period?.applicationStart)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ulk-100">Applications close</dt>
                <dd className="font-medium text-white">{formatDate(period?.applicationEnd)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ulk-100">Semester begins</dt>
                <dd className="font-medium text-white">{formatDate(period?.semesterStart)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ulk-100">Available beds</dt>
                <dd className="font-medium text-white">
                  {live ? `${formatNumber(stats.availableBeds)} of ${formatNumber(stats.beds)}` : 'Awaiting live catalog'}
                </dd>
              </div>
            </dl>

            <Link
              to="/#application"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              View key dates
            </Link>
          </aside>
        </div>

        <button
          type="button"
          onClick={() => goToSlide(activeSlide - 1)}
          aria-label="Previous campus photo"
          className="absolute bottom-4 left-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-ulk-900/50 text-white shadow-lg backdrop-blur-sm transition hover:bg-white hover:text-ulk-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:bottom-auto md:left-4 md:top-1/2 md:-translate-y-1/2 lg:left-6"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => goToSlide(activeSlide + 1)}
          aria-label="Next campus photo"
          className="absolute bottom-4 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-ulk-900/50 text-white shadow-lg backdrop-blur-sm transition hover:bg-white hover:text-ulk-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:bottom-auto md:right-4 md:top-1/2 md:-translate-y-1/2 lg:right-6"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-6 pb-16 text-xs text-ulk-100 md:px-16 md:pb-6 lg:px-20">
          <span>ULK-Kigali &middot; Kigali, Rwanda</span>
          <div className="flex items-center gap-2" role="group" aria-label="Campus background photos">
            {HERO_SLIDES.map((slide, index) => (
              <button
                key={slide.src}
                type="button"
                onClick={() => goToSlide(index)}
                aria-label={`Show campus photo ${index + 1}: ${slide.alt}`}
                aria-pressed={activeSlide === index}
                className={`h-2 rounded-full transition-all ${
                  activeSlide === index ? 'w-7 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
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
