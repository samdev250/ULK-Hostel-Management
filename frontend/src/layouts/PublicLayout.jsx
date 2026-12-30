import { Link, Outlet } from 'react-router-dom';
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
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 shadow-sm">
        <div className="h-1 bg-ulk-header-gold" aria-hidden="true" />
        <div className="bg-ulk-header-blue text-white">
          <div className="mx-auto max-w-6xl px-6 py-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
            Student accommodation across ULK campuses
          </div>
        </div>
        <div className="border-b border-white/10 bg-ulk-header text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
            <Link to="/" className="flex items-center gap-2.5 font-semibold text-white">
              <img src={ULK_LOGO} alt="" className="h-9 w-9 object-contain" />
              <span>{APP_NAME}</span>
            </Link>
            <nav className="flex items-center gap-5 text-sm" aria-label="Main navigation">
              <div className="hidden items-center gap-5 lg:flex">
                {NAV_LINKS.map(({ label, to }) => (
                  <Link key={to} to={to} className="text-white/80 transition hover:text-ulk-header-gold">{label}</Link>
                ))}
              </div>
              <Link to="/register" className="hidden text-white/85 transition hover:text-ulk-header-gold sm:inline">Create account</Link>
              <Link to="/login" className="rounded-md bg-ulk-header-gold px-4 py-2 font-semibold text-ulk-header transition hover:brightness-95">Sign in</Link>
            </nav>
          </div>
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
