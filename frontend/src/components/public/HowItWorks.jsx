import { BadgeCheck, ClipboardList, Search, UserPlus } from 'lucide-react';

const STEPS = [
  {
    icon: UserPlus,
    title: 'Create your student account',
    description: 'Register with your institutional email and complete your student profile to unlock booking tools.',
  },
  {
    icon: Search,
    title: 'Compare on-campus hostels',
    description: 'Review gender policy, facilities, campus zone, published rates and live bed availability.',
  },
  {
    icon: ClipboardList,
    title: 'Submit a booking application',
    description: 'Choose your preferred hostel for the active semester and track your application status.',
  },
  {
    icon: BadgeCheck,
    title: 'Receive your allocation',
    description: 'Follow approvals, allocations and check-in details from your student dashboard.',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 mx-auto max-w-6xl px-6 py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ulk-600">How it works</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">From discovery to allocation</h2>
      </div>
      <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(({ icon: Icon, title, description }, index) => (
          <li key={title} className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-ulk-50 text-ulk-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-2xl font-bold text-slate-200">0{index + 1}</span>
            </div>
            <h3 className="mt-5 text-base font-semibold text-slate-900">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
