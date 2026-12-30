import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <p className="text-sm font-semibold text-ulk-600">404</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-3 text-sm text-slate-600">The page you requested does not exist.</p>
      <Link to="/" className="mt-6 inline-block rounded-md bg-ulk-600 px-4 py-2 text-sm font-medium text-white hover:bg-ulk-700">
        Return home
      </Link>
    </div>
  );
}
