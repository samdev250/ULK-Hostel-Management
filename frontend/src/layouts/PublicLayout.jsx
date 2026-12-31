import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { APP_NAME } from '../constants/config.js';
import { ULK_LOGO } from '../constants/media.js';

const NAV_LINKS = [
  { label: 'Hostels', to: '/#hostels' },
  { label: 'How it works', to: '/#how-it-works' },
  { label: 'Campus', to: '/#campus' },
  { label: 'Application', to: '/#application' },
  { label: 'FAQ', to: '/#faq' },
];

export default function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 flex flex-col shadow-sm">
        <div className="h-1 bg-ulk-header-gold" aria-hidden="true" />
        <div className="order-2 bg-ulk-header-blue text-white lg:order-none">
          <div className="mx-auto max-w-6xl px-6 py-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
            Student accommodation across ULK campuses
          </div>
        </div>
        <div className="order-1 border-b border-white/10 bg-ulk-header text-white lg:order-none">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-6">
            <Link to="/" className="flex min-w-0 items-center gap-2 font-semibold text-white sm:gap-2.5">
              <img src={ULK_LOGO} alt="" className="h-9 w-9 shrink-0 object-contain" />
              <span className="text-sm leading-tight sm:text-base">{APP_NAME}</span>
            </Link>
            <nav className="flex shrink-0 items-center gap-2 text-sm lg:gap-5" aria-label="Main navigation">
              <div className="hidden items-center gap-5 lg:flex">
                {NAV_LINKS.map(({ label, to }) => (
                  <Link key={to} to={to} className="text-white/80 transition hover:text-ulk-header-gold">{label}</Link>
                ))}
              </div>
              <Link to="/register" className="hidden text-white/85 transition hover:text-ulk-header-gold sm:inline">Create account</Link>
              <Link to="/login" className="rounded-md bg-ulk-header-gold px-4 py-2 font-semibold text-ulk-header transition hover:brightness-95">Sign in</Link>
              <button
                type="button"
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menuOpen}
                aria-controls="mobile-navigation"
                onClick={() => setMenuOpen((open) => !open)}
                className={`group inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ulk-header-gold lg:hidden ${menuOpen ? 'border-ulk-header-gold/60 bg-white/10' : 'border-white/20 bg-white/5 hover:border-white/40 hover:bg-white/10'}`}
              >
                <span className="relative block h-5 w-5" aria-hidden="true">
                  <span className={`absolute left-0 top-1 h-0.5 w-5 rounded-full bg-white transition-transform duration-200 motion-reduce:transition-none ${menuOpen ? 'translate-y-1.5 rotate-45' : ''}`} />
                  <span className={`absolute left-0 top-[9px] h-0.5 w-5 rounded-full bg-white transition-opacity duration-200 motion-reduce:transition-none ${menuOpen ? 'opacity-0' : 'opacity-100'}`} />
                  <span className={`absolute left-0 top-4 h-0.5 w-5 rounded-full bg-white transition-transform duration-200 motion-reduce:transition-none ${menuOpen ? '-translate-y-1.5 -rotate-45' : ''}`} />
                </span>
              </button>
            </nav>
          </div>
          <nav id="mobile-navigation" aria-label="Mobile navigation" className={`${menuOpen ? 'block' : 'hidden'} border-t border-white/15 px-6 pb-4 pt-2 lg:hidden`}>
            {NAV_LINKS.map(({ label, to }) => (
              <Link key={to} to={to} onClick={() => setMenuOpen(false)} className="block rounded-md px-3 py-2.5 text-sm font-medium text-white/90 hover:bg-white/10">{label}</Link>
            ))}
            <Link to="/register" onClick={() => setMenuOpen(false)} className="block rounded-md px-3 py-2.5 text-sm font-medium text-ulk-header-gold hover:bg-white/10">Create account</Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>ULK-KIGALI &middot; Student Accommodation Management System</p>
          <div className="flex flex-wrap gap-4">
            {NAV_LINKS.map(({ label, to }) => (
              <Link key={to} to={to} className="hover:text-ulk-700">{label}</Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
