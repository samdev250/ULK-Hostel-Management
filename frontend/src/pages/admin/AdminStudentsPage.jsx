import { useState } from 'react';
import { RefreshCw, Search, ShieldCheck, Users, X } from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { studentsApi } from '../../services/api/students.js';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  ErrorNotice,
  Feedback,
  PageHeader,
  Panel,
  Skeleton,
  StatusBadge,
  Tabs,
  TextInput,
} from '../../components/common/DashboardUI.jsx';
import { formatNumber } from '../../utils/format.js';

const VERIFICATION_FILTERS = [
  { id: 'all', label: 'All students' },
  { id: 'verified', label: 'Verified' },
  { id: 'unverified', label: 'Unverified' },
];

export default function AdminStudentsPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const students = useApiResource(() => studentsApi.list({ limit: 100, search: search.trim() }), [search]);
  const rows = Array.isArray(students.data) ? students.data : [];
  const verifiedCount = rows.filter((row) => Boolean(row.profiles?.is_verified)).length;
  const displayRows = filter === 'all'
    ? rows
    : rows.filter((row) => Boolean(row.profiles?.is_verified) === (filter === 'verified'));
  const tabs = VERIFICATION_FILTERS.map((item) => ({
    ...item,
    count: item.id === 'all' ? rows.length : item.id === 'verified' ? verifiedCount : rows.length - verifiedCount,
  }));

  async function toggleVerify(student) {
    const next = !student.profiles?.is_verified;
    setBusyId(student.id);
    setFeedback(null);
    try {
      await studentsApi.verify(student.id, next);
      setFeedback({ type: 'success', message: `${student.profiles?.full_name ?? 'Student'} ${next ? 'verified' : 'unverified'}.` });
      await students.refresh();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Directory"
        title="Students"
        subtitle="Search student records and manage profile verification across the hostel service."
        actions={(
          <Button variant="secondary" size="sm" loading={students.loading} onClick={() => students.refresh()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Refresh
          </Button>
        )}
      />

      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />

      <Tabs tabs={tabs} value={filter} onChange={setFilter} />

      <Panel
        title="Student directory"
        subtitle={`${formatNumber(displayRows.length)} of ${formatNumber(rows.length)} student${rows.length === 1 ? '' : 's'} shown`}
        icon={Users}
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <TextInput
              type="search"
              aria-label="Search students"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Student number, program or faculty"
              className="mt-0 py-2 pl-9 pr-9"
            />
            {search && (
              <button type="button" aria-label="Clear search" onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <Badge tone="green"><ShieldCheck className="mr-1 h-3 w-3" aria-hidden="true" />{formatNumber(verifiedCount)} verified</Badge>
        </div>

        <ErrorNotice error={students.error} onRetry={students.refresh} />

        {students.loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}
          </div>
        ) : displayRows.length ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student No.</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Program</th>
                  <th className="px-4 py-3">Faculty</th>
                  <th className="px-4 py-3">Year</th>
                  <th className="px-4 py-3">Enrollment</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayRows.map((row) => {
                  const verified = Boolean(row.profiles?.is_verified);
                  return (
                    <tr key={row.id} className="transition hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">{row.student_number}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={row.profiles?.full_name} email={row.profiles?.email} size="sm" tone={verified ? 'green' : 'slate'} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{row.profiles?.full_name ?? '—'}</p>
                            <p className="truncate text-xs text-slate-500">{row.profiles?.email ?? '—'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{row.program || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{row.faculty || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{row.year_of_study ?? '—'}</td>
                      <td className="px-4 py-3"><StatusBadge status={row.enrollment_status} /></td>
                      <td className="px-4 py-3">
                        <Badge tone={verified ? 'green' : 'amber'}>
                          {verified ? <ShieldCheck className="mr-1 h-3 w-3" aria-hidden="true" /> : null}
                          {verified ? 'Verified' : 'Unverified'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant={verified ? 'secondary' : 'primary'}
                          size="sm"
                          loading={busyId === row.id}
                          onClick={() => toggleVerify(row)}
                        >
                          {verified ? 'Unverify' : 'Verify'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title="No students found"
            description="Try a different search term or clear the verification filter."
            action={(
              <Button variant="secondary" size="sm" onClick={() => { setSearch(''); setFilter('all'); }}>
                Clear filters
              </Button>
            )}
          />
        )}
      </Panel>
    </div>
  );
}
