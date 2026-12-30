const FAQS = [
  {
    question: 'Which hostels are listed on this portal?',
    answer: 'Only ULK-KIGALI on-campus hostels managed through the accommodation system are listed. Private off-campus rentals are not included.',
  },
  {
    question: 'Do I need an account to see bed availability?',
    answer: 'Published hostel summaries and bed availability are shown on this page from the live catalog. A student account is required to submit a booking application, view your application status and manage your allocation.',
  },
  {
    question: 'When can I submit a booking application?',
    answer: 'Applications are accepted during the window published for the active academic period. The current dates are shown in the Academic calendar section above.',
  },
  {
    question: 'How is bed availability calculated?',
    answer: 'Available beds are beds marked available in the catalog that do not have an active allocation for the current academic period. Counts update as allocations are confirmed.',
  },
  {
    question: 'Who should I contact about a hostel listing?',
    answer: 'Each hostel card shows published contact phone and email details when available. For account or application support, contact your student accommodation administrator.',
  },
];

export function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-20 border-t border-slate-200 bg-slate-50 py-16">
      <div className="mx-auto max-w-3xl px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ulk-600">Frequently asked questions</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Answers before you apply</h2>
        <div className="mt-8 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {FAQS.map(({ question, answer }) => (
            <details key={question} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 marker:hidden">
                {question}
                <span className="text-xl font-normal text-ulk-600 transition group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-3 text-sm leading-6 text-slate-600">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
