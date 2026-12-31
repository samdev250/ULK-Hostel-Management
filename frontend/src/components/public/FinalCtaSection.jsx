import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CAMPUS_IMAGES } from '../../constants/media.js';

export function FinalCtaSection() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <div
        className="relative overflow-hidden rounded-2xl bg-cover bg-center px-6 py-14 text-center text-white sm:px-12"
        style={{ backgroundImage: `url(${CAMPUS_IMAGES.registrar})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-ulk-900/75 via-ulk-900/55 to-ulk-900/35" aria-hidden="true" />
        <div className="relative">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Find your place on campus</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-ulk-100">
            Create your student account to explore accommodation options, apply for a bed and track your allocation.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-ulk-900 hover:bg-ulk-50">
              Get started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/login" className="rounded-md border border-white/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
              I already have an account
            </Link>
          </div>
          <p className="mt-6 text-xs text-ulk-100">Kigali Independent University (ULK)</p>
        </div>
      </div>
    </section>
  );
}
