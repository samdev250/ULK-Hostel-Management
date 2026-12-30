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
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <Link to="/" className="flex items-center gap-2.5 font-semibold text-ulk-700">
            <img src={ULK_LOGO} alt="" className="h-9 w-9 object-contain" />
            <span>{APP_NAME}</span>
          </Link>
          <nav className="flex items-center gap-5 text-sm" aria-label="Main navigation">
            <div className="hidden items-center gap-5 lg:flex">
              {NAV_LINKS.map(({ label, to }) => (
                <Link key={to} to={to} className="text-slate-600 hover:text-ulk-700">{label}</Link>
              ))}
            </div>
            <Link to="/register" className="hidden text-slate-700 hover:text-ulk-700 sm:inline">Create account</Link>
            <Link to="/login" className="rounded-md bg-ulk-600 px-4 py-2 font-medium text-white hover:bg-ulk-700">Sign in</Link>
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
