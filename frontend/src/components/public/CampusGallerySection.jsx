import { CAMPUS_GALLERY } from '../../constants/media.js';

export function CampusGallerySection() {
  return (
    <section id="campus" className="scroll-mt-20 bg-white py-16">
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ulk-600">Our campuses</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Life at ULK</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Explore campus spaces and student life at ULK. Photos from the{' '}
            <a href="https://ulk.ac.rw/filterable-gallery/" className="font-medium text-ulk-700 underline">official ULK gallery</a>.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAMPUS_GALLERY.map((image) => (
            <figure key={image.title} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <div className="h-48 overflow-hidden bg-ulk-900">
                <img
                  src={image.src}
                  alt={`${image.title} — ${image.caption}`}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 hover:scale-105"
                />
              </div>
              <figcaption className="px-4 py-3">
                <h3 className="text-sm font-semibold text-slate-900">{image.title}</h3>
                <p className="mt-0.5 text-xs text-slate-500">{image.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
