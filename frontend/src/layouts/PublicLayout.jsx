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
  { label: 'Contact us', to: '/#contact' },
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
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 pl-4 pr-1 py-3 sm:gap-4 sm:px-6">
            <Link to="/" className="flex min-w-0 items-center gap-2 font-semibold text-white sm:gap-2.5">
              <img src={ULK_LOGO} alt="" className="h-9 w-9 shrink-0 object-contain" />
              <span className="text-sm leading-tight sm:text-base">{APP_NAME}</span>
            </Link>
            <nav className="flex shrink-0 items-center gap-2 text-sm lg:gap-3 xl:gap-5" aria-label="Main navigation">
              <div className="hidden items-center gap-3 lg:flex xl:gap-5">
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
                className={`group inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ulk-header-gold lg:hidden ${menuOpen ? 'bg-white/10' : 'hover:bg-white/10'}`}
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
      <footer className="border-t-4 border-ulk-header-gold bg-ulk-header text-white">
        <section id="contact" className="scroll-mt-32 border-b border-white/15">
          <div className="mx-auto max-w-6xl px-6 py-10">
            <h2 className="text-2xl font-bold text-white">Contact us</h2>
            <div className="mt-5 grid grid-cols-2 gap-3 text-xs text-white/85 sm:gap-6 sm:text-sm [&_a]:break-all">
              <div className="space-y-2">
                <h3 className="font-semibold text-ulk-header-gold">General inquiries</h3>
                <p><a className="underline" href="mailto:info@ulk.ac.rw">info@ulk.ac.rw</a></p>
                <p><a className="underline" href="tel:+250788304086">+250 788 304 086</a></p>
                <p><a className="underline" href="tel:+250788304173">+250 788 304 173</a></p>
                <p>P.O. Box 2280, Kigali, Rwanda</p>
              </div>
              <div className="space-y-2">
                <h3 className="font-semibold text-ulk-header-gold">Admissions</h3>
                <p>Kigali <a className="underline" href="mailto:dakigali@ulk.ac.rw">dakigali@ulk.ac.rw</a></p>
                <p><a className="underline" href="tel:+250788304086">+250 788 304 086</a></p>
                <p>Gisenyi <a className="underline" href="mailto:dvca-gisenyi@ulk.ac.rw">dvca-gisenyi@ulk.ac.rw</a></p>
                <p><a className="underline" href="tel:+250788303704">+250 788 303 704</a></p>
              </div>
            </div>
            <a href="https://ulk.ac.rw/contact-us/" className="mt-5 inline-block text-xs text-ulk-header-gold underline">Official ULK contact page</a>
          </div>
        </section>
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 text-xs text-white/75 sm:flex-row sm:items-center sm:justify-between">
          <p>ULK-KIGALI &middot; Student Accommodation Management System</p>
          <div className="flex flex-wrap gap-4">
            {NAV_LINKS.map(({ label, to }) => (
              <Link key={to} to={to} className="hover:text-ulk-header-gold">{label}</Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
