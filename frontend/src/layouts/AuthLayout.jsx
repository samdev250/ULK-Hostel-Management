import { Link, Outlet } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { APP_NAME } from '../constants/config.js';

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2 font-semibold text-ulk-700">
            <Building2 className="h-6 w-6" aria-hidden="true" />
            <span>{APP_NAME}</span>
          </Link>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
        <div className="w-full rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
