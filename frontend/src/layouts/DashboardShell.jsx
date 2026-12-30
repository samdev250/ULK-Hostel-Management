import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Bell, ChevronRight, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useApiResource } from '../hooks/useApiResource.js';
import { academicPeriodsApi } from '../services/api/catalog.js';
import { notificationsApi } from '../services/api/operations.js';
import { ULK_LOGO } from '../constants/media.js';
import { Avatar, Badge } from '../components/common/DashboardUI.jsx';

export default function DashboardShell({ title, homePath, navItems }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: unread } = useApiResource(() => notificationsApi.unreadCount(), []);
  const { data: period } = useApiResource(() => academicPeriodsApi.active(), []);
  const unreadCount = Number(unread?.unreadCount ?? 0);
  const roleLabel = homePath === '/admin' ? 'Administrator' : 'Student';

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  const linkClass = ({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${
    isActive
      ? 'bg-ulk-50 text-ulk-800 shadow-[inset_3px_0_0_0_var(--color-ulk-600)]'
      : 'text-slate-600 hover:bg-slate-50 hover:text-ulk-800'
  }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f8fb]">
      <header className="sticky top-0 z-30 border-b-4 border-ulk-header-gold bg-ulk-header text-white shadow-sm">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Toggle navigation"
              className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 lg:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
            <Link to={homePath} className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <img src={ULK_LOGO} alt="" className="h-7 w-7 object-contain" />
              </span>
              <span className="leading-tight">
                <span className="block text-[15px] font-bold tracking-tight">ULK-Kigali</span>
                <span className="block text-[11px] font-medium text-gold-100/90">{title}</span>
              </span>
            </Link>
            {period?.name && (
              <span className="ml-2 hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-white/90 xl:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                {period.name}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to={`${homePath}/notifications`}
              aria-label="Notifications"
              className="relative rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-ulk-900">
                  {unreadCount}
                </span>
              )}
            </Link>
            <span className="hidden items-center gap-2.5 border-l border-white/15 pl-3 sm:flex">
              <Avatar name={profile?.fullName} email={profile?.email} size="sm" tone="gold" />
              <span className="leading-tight">
                <span className="block max-w-[160px] truncate text-xs font-semibold">{profile?.fullName || profile?.email}</span>
                <span className="block text-[10px] text-white/60">{roleLabel}</span>
              </span>
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/90 transition hover:bg-white/15"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 py-6 sm:px-6">
        <aside className={`${menuOpen ? 'block' : 'hidden'} w-full shrink-0 lg:block lg:w-60`}>
          <div className="sticky top-[76px] space-y-4">
            <nav aria-label={`${title} navigation`} className="surface p-3">
              <div className="flex items-center justify-between px-3 pb-2 pt-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
                <Badge tone="gold">{roleLabel}</Badge>
              </div>
              <div className="space-y-0.5">
                {navItems.map(({ label, to, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={`${homePath}${to}`}
                    end={end ?? to === ''}
                    onClick={() => setMenuOpen(false)}
                    className={linkClass}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="flex-1 truncate">{label}</span>
                    <ChevronRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-60" aria-hidden="true" />
                  </NavLink>
                ))}
              </div>
            </nav>
            <div className="rounded-2xl border border-ulk-100 bg-ulk-50/70 p-4 text-xs leading-5 text-ulk-900">
              <p className="font-semibold">ULK Hostel Management</p>
              <p className="mt-1 text-ulk-700/80">Accommodation requests, allocation and residence services.</p>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 pb-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
