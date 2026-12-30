import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  GraduationCap,
  Mail,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useApiResource } from '../../hooks/useApiResource.js';
import { studentsApi } from '../../services/api/students.js';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  ErrorNotice,
  Feedback,
  Field,
  MetricCard,
  PageHeader,
  Panel,
  ProgressBar,
  SelectInput,
  Skeleton,
  StatusBadge,
  TextInput,
} from '../../components/common/DashboardUI.jsx';


const GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

const REQUIRED_FIELDS = [
  ['studentNumber', 'Student number'],
  ['fullName', 'Full name'],
  ['program', 'Program'],
  ['faculty', 'Faculty'],
  ['yearOfStudy', 'Year of study'],
  ['gender', 'Gender'],
  ['nationality', 'Nationality'],
  ['emergencyContactName', 'Emergency contact name'],
  ['emergencyContactPhone', 'Emergency contact phone'],
];

function initialForm(record, profile) {
  return {
    studentNumber: record?.student_number ?? '',
    fullName: record?.profiles?.full_name ?? profile?.fullName ?? '',
    phone: record?.profiles?.phone ?? '',
    program: record?.program ?? '',
    faculty: record?.faculty ?? '',
    yearOfStudy: String(record?.year_of_study ?? 1),
    gender: record?.gender ?? '',
    nationality: record?.nationality ?? '',
    emergencyContactName: record?.emergency_contact_name ?? '',
    emergencyContactPhone: record?.emergency_contact_phone ?? '',
  };
}

function completionFor(form) {
  const filled = REQUIRED_FIELDS.filter(([key]) => String(form[key] ?? '').trim()).length;
  return { filled, total: REQUIRED_FIELDS.length, percent: Math.round((filled / REQUIRED_FIELDS.length) * 100) };
}

function ProfileForm({ record, profile, onCreate, onUpdate, busy }) {
  const [form, setForm] = useState(() => initialForm(record, profile));
  const completion = useMemo(() => completionFor(form), [form]);

  function setValue(key) {
    return (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  }

  function payload(includeAccount) {
    return {
      ...(includeAccount ? { fullName: form.fullName.trim(), phone: form.phone.trim() } : {}),
      ...(includeAccount ? {} : { studentNumber: form.studentNumber.trim() }),
      program: form.program.trim(),
      faculty: form.faculty.trim(),
      yearOfStudy: Number(form.yearOfStudy),
      gender: form.gender || undefined,
      nationality: form.nationality.trim() || undefined,
      emergencyContactName: form.emergencyContactName.trim() || undefined,
      emergencyContactPhone: form.emergencyContactPhone.trim() || undefined,
    };
  }

  const verified = Boolean(record?.profiles?.is_verified);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Profile completion" value={`${completion.percent}%`} hint={`${completion.filled} of ${completion.total} key fields complete`} icon={BadgeCheck} tone={completion.percent === 100 ? 'green' : 'gold'} />
        <MetricCard label="Verification" value={record ? (verified ? 'Verified' : 'Pending') : 'Not started'} hint={record ? 'Identity review status' : 'Complete your profile first'} icon={ShieldCheck} tone={verified ? 'green' : 'amber'} />
        <MetricCard label="Year of study" value={form.yearOfStudy ? `Year ${form.yearOfStudy}` : '—'} hint={form.program || 'Program not set'} icon={GraduationCap} tone="sky" />
        <MetricCard label="Contact" value={form.phone || 'No phone'} hint={profile?.email ?? 'Account email'} icon={Phone} tone="slate" />
      </div>

      <Panel
        title={record ? 'Student profile' : 'Complete your student profile'}
        subtitle={record ? 'Keep your details accurate so accommodation requests can be processed smoothly.' : 'This information is required before submitting accommodation applications.'}
        icon={UserRound}
        actions={record ? <StatusBadge status={verified ? 'verified' : 'pending'} /> : <Badge tone="gold">Action required</Badge>}
      >
        <div className="space-y-6">
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar name={form.fullName || profile?.fullName} email={profile?.email} size="lg" tone="green" />
              <div>
                <p className="text-sm font-semibold text-slate-900">{form.fullName || profile?.fullName || 'Student'}</p>
                <p className="mt-0.5 text-xs text-slate-500">{profile?.email ?? 'No account email'}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {record?.student_number && <Badge tone="slate">{record.student_number}</Badge>}
                  <Badge tone={verified ? 'green' : 'amber'}>{verified ? 'Verified student' : 'Verification pending'}</Badge>
                </div>
              </div>
            </div>
            <div className="w-full max-w-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Profile completeness</span>
                <span className="font-semibold text-slate-700">{completion.percent}%</span>
              </div>
              <ProgressBar value={completion.filled} max={completion.total} tone={completion.percent === 100 ? 'green' : 'gold'} className="mt-2" />
            </div>
          </div>

          {!verified && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-900">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <p className="font-semibold">Verification pending</p>
                <p className="mt-0.5 text-xs leading-5 text-amber-800">Your profile can be used for applications, but some services may require verification by the accommodation office.</p>
              </div>
            </div>
          )}

          <form onSubmit={(event) => { event.preventDefault(); (record ? onUpdate : onCreate)(payload(Boolean(record))); }} className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <p className="eyebrow">Account details</p>
                <span className="h-px flex-1 bg-slate-100" aria-hidden="true" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" required={Boolean(record)}>
                  <TextInput required={Boolean(record)} value={form.fullName} onChange={setValue('fullName')} placeholder="Your full name" />
                </Field>
                <Field label="Phone number">
                  <TextInput value={form.phone} onChange={setValue('phone')} placeholder="e.g. +250 7xx xxx xxx" />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email address" hint="Managed by your account.">
                  <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                    <Mail className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    <span className="truncate">{profile?.email ?? '—'}</span>
                  </div>
                </Field>
                <Field label="Student number" required={!record} hint={record ? 'Student number cannot be changed here.' : 'Use your official registration number.'}>
                  <TextInput
                    required={!record}
                    minLength={3}
                    maxLength={40}
                    value={form.studentNumber}
                    onChange={setValue('studentNumber')}
                    disabled={Boolean(record)}
                    placeholder="e.g. 2024/12345"
                    className={record ? 'bg-slate-50 text-slate-600' : ''}
                  />
                </Field>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <p className="eyebrow">Academic details</p>
                <span className="h-px flex-1 bg-slate-100" aria-hidden="true" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Program">
                  <TextInput value={form.program} onChange={setValue('program')} placeholder="e.g. Civil Engineering" />
                </Field>
                <Field label="Faculty">
                  <TextInput value={form.faculty} onChange={setValue('faculty')} placeholder="e.g. Faculty of Engineering" />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Year of study">
                  <SelectInput value={form.yearOfStudy} onChange={setValue('yearOfStudy')}>
                    {[1, 2, 3, 4, 5, 6].map((year) => <option key={year} value={year}>Year {year}</option>)}
                  </SelectInput>
                </Field>
                <Field label="Gender">
                  <SelectInput value={form.gender} onChange={setValue('gender')}>
                    <option value="">Not specified</option>
                    {GENDERS.map((gender) => <option key={gender.value} value={gender.value}>{gender.label}</option>)}
                  </SelectInput>
                </Field>
                <Field label="Nationality">
                  <TextInput value={form.nationality} onChange={setValue('nationality')} placeholder="e.g. Rwandan" />
                </Field>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <p className="eyebrow">Emergency contact</p>
                <span className="h-px flex-1 bg-slate-100" aria-hidden="true" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Contact name">
                  <TextInput value={form.emergencyContactName} onChange={setValue('emergencyContactName')} placeholder="Full name" />
                </Field>
                <Field label="Contact phone">
                  <TextInput value={form.emergencyContactPhone} onChange={setValue('emergencyContactPhone')} placeholder="Phone number" />
                </Field>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">Your information is used for accommodation placement and emergency contact.</p>
              <Button type="submit" loading={busy}>
                {record ? <Save className="h-3.5 w-3.5" aria-hidden="true" /> : <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />}
                {record ? 'Save changes' : 'Complete student profile'}
              </Button>
            </div>
          </form>
        </div>
      </Panel>
    </div>
  );
}

export default function StudentProfilePage() {
  const { profile } = useAuth();
  const student = useApiResource(() => studentsApi.me(), []);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function submit(action, successMessage, payload) {
    setBusy(true);
    setFeedback(null);
    try {
      await action(payload);
      setFeedback({ type: 'success', message: successMessage });
      await student.refresh();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="My profile"
        subtitle="Manage your student details and contact information for accommodation services."
        actions={(
          <Button variant="secondary" size="sm" onClick={student.refresh}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        )}
      />

      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />
      <ErrorNotice error={student.error} onRetry={student.refresh} />

      {student.loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-28 w-full rounded-2xl" />)}
          </div>
          <Panel title="Student profile" subtitle="Loading your details." icon={UserRound}>
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-2/3" />
            </div>
          </Panel>
        </div>
      ) : student.error && !student.data ? (
        <Panel title="Student profile" subtitle="We couldn't load your profile." icon={UserRound}>
          <EmptyState icon={BookOpen} title="Profile unavailable" description="Refresh to try loading your student profile again." action={<Button variant="secondary" size="sm" onClick={student.refresh}>Try again</Button>} />
        </Panel>
      ) : (
        <ProfileForm
          key={student.data?.id ?? 'new'}
          record={student.data}
          profile={profile}
          busy={busy}
          onCreate={(payload) => submit(studentsApi.create, 'Student profile completed.', payload)}
          onUpdate={(payload) => submit(studentsApi.update, 'Profile updated.', payload)}
        />
      )}
    </div>
  );
}
