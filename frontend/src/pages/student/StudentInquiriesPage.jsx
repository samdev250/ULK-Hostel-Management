import { useMemo, useState } from 'react';
import {
  Building2,
  Clock3,
  Inbox,
  MessageSquarePlus,
  MessageSquareText,
  Plus,
  RefreshCw,
  Send,
} from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { hostelsApi } from '../../services/api/catalog.js';
import { inquiriesApi } from '../../services/api/operations.js';
import {
  Badge,
  Button,
  EmptyState,
  ErrorNotice,
  Feedback,
  Field,
  IconTile,
  MetricCard,
  Modal,
  PageHeader,
  Panel,
  SelectInput,
  Skeleton,
  StatusBadge,
  TextArea,
  TextInput,
} from '../../components/common/DashboardUI.jsx';
import { formatDate, formatNumber, titleCase } from '../../utils/format.js';

const INITIAL_FORM = { subject: '', message: '', hostelId: '' };

function inquiryPreview(item) {
  return item?.last_message?.body || item?.messages?.[0]?.body || 'No messages yet.';
}

function isStaffMessage(message) {
  const role = String(message?.profiles?.role || '').toLowerCase();
  return Boolean(message?.is_staff_response || role === 'admin' || role === 'staff');
}

export default function StudentInquiriesPage() {
  const inquiries = useApiResource(() => inquiriesApi.list({ limit: 50 }), []);
  const hostels = useApiResource(() => hostelsApi.list({ limit: 100 }), []);
  const [selectedId, setSelectedId] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const items = useMemo(() => (Array.isArray(inquiries.data) ? inquiries.data : []), [inquiries.data]);
  const hostelItems = useMemo(() => (Array.isArray(hostels.data) ? hostels.data : []), [hostels.data]);
  const activeId = selectedId ?? items[0]?.id ?? null;
  const detail = useApiResource(
    () => (activeId ? inquiriesApi.get(activeId) : Promise.resolve(null)),
    [activeId],
  );
  const messages = useMemo(() => (Array.isArray(detail.data?.messages) ? detail.data.messages : []), [detail.data]);
  const selected = items.find((item) => item.id === activeId) ?? detail.data ?? null;
  const openCount = items.filter((item) => ['open', 'pending', 'in_review', 'in_progress'].includes(item.status)).length;
  const closedCount = items.filter((item) => ['closed', 'resolved'].includes(item.status)).length;
  const errors = [inquiries.error, hostels.error, detail.error].filter(Boolean);

  const retryAll = () => {
    inquiries.refresh();
    hostels.refresh();
    if (activeId) detail.refresh();
  };

  async function handleCreate(event) {
    event.preventDefault();
    setBusy('create');
    setFeedback(null);
    try {
      const created = await inquiriesApi.create({
        subject: form.subject.trim(),
        message: form.message.trim(),
        hostelId: form.hostelId || undefined,
      });
      setForm(INITIAL_FORM);
      setShowNew(false);
      setFeedback({ type: 'success', message: 'Inquiry submitted.' });
      await inquiries.refresh();
      if (created?.id) setSelectedId(created.id);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusy(null);
    }
  }

  async function handleReply(event) {
    event.preventDefault();
    if (!activeId) return;
    setBusy('reply');
    setFeedback(null);
    try {
      await inquiriesApi.reply(activeId, reply.trim());
      setReply('');
      setFeedback({ type: 'success', message: 'Reply sent.' });
      await Promise.all([detail.refresh(), inquiries.refresh()]);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Support"
        title="Inquiries"
        subtitle="Contact the accommodation office and follow the conversation in one place."
        actions={(
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={retryAll}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </Button>
            <Button size="sm" onClick={() => setShowNew(true)}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New inquiry
            </Button>
          </div>
        )}
      />

      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />
      <ErrorNotice error={errors.length ? errors.join(' ') : null} onRetry={retryAll} />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Open conversations" value={inquiries.loading ? '—' : formatNumber(openCount)} hint="Awaiting or in discussion" icon={MessageSquareText} tone="gold" />
        <MetricCard label="Closed" value={inquiries.loading ? '—' : formatNumber(closedCount)} hint="Resolved inquiries" icon={Inbox} tone="green" />
        <MetricCard label="Total" value={inquiries.loading ? '—' : formatNumber(items.length)} hint="All your inquiries" icon={Clock3} tone="slate" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Panel
          title="Conversations"
          subtitle="Select an inquiry to read and reply."
          icon={MessageSquareText}
          noPadding
          actions={<Badge tone="slate">{items.length}</Badge>}
        >
          {inquiries.loading ? (
            <div className="space-y-0 divide-y divide-slate-100">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="space-y-2 px-5 py-4">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={MessageSquarePlus}
                title="No inquiries yet"
                description="Send a question to the accommodation office when you need help."
                action={<Button size="sm" onClick={() => setShowNew(true)}><Plus className="h-3.5 w-3.5" aria-hidden="true" />New inquiry</Button>}
              />
            </div>
          ) : (
            <ul className="max-h-[640px] divide-y divide-slate-100 overflow-y-auto">
              {items.map((item) => {
                const active = item.id === activeId;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`flex w-full items-start gap-3 px-5 py-4 text-left transition ${active ? 'bg-ulk-50' : 'bg-white hover:bg-slate-50'}`}
                    >
                      <IconTile icon={MessageSquareText} tone={active ? 'green' : 'slate'} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`truncate text-sm font-semibold ${active ? 'text-ulk-900' : 'text-slate-900'}`}>{item.subject}</p>
                          <StatusBadge status={item.status} />
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{inquiryPreview(item)}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1"><Building2 className="h-3 w-3" aria-hidden="true" />{item.hostels?.name ?? 'General'}</span>
                          <span>{formatDate(item.created_at)}</span>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel
          title={selected?.subject || 'Conversation'}
          subtitle={selected ? `${selected.hostels?.name ?? 'General inquiry'} · Started ${formatDate(selected.created_at)}` : 'Choose a conversation to view messages.'}
          icon={MessageSquareText}
          actions={selected ? <StatusBadge status={selected.status} /> : null}
          noPadding
        >
          {!activeId ? (
            <div className="p-6">
              <EmptyState icon={MessageSquareText} title="No conversation selected" description="Pick an inquiry from the list or start a new one." />
            </div>
          ) : detail.loading && !detail.data ? (
            <div className="space-y-4 p-6">
              <Skeleton className="h-20 w-3/4 rounded-2xl" />
              <Skeleton className="ml-auto h-20 w-2/3 rounded-2xl" />
              <Skeleton className="h-20 w-3/4 rounded-2xl" />
            </div>
          ) : (
            <div className="flex min-h-[520px] flex-col">
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
                {messages.length === 0 ? (
                  <EmptyState compact icon={Inbox} title="No messages yet" description="Messages in this conversation will appear here." />
                ) : (
                  messages.map((message) => {
                    const staff = isStaffMessage(message);
                    const name = message.profiles?.full_name ?? (staff ? 'Accommodation office' : 'You');
                    const role = message.profiles?.role ? titleCase(message.profiles.role) : (staff ? 'Staff' : 'Student');
                    return (
                      <div key={message.id} className={`flex ${staff ? 'justify-start' : 'justify-end'}`}>
                        <div className={`max-w-[85%] rounded-2xl border px-4 py-3 shadow-sm ${staff ? 'border-ulk-100 bg-ulk-50/70' : 'border-slate-200 bg-white'}`}>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                            <span className={`font-semibold ${staff ? 'text-ulk-900' : 'text-slate-900'}`}>{name}</span>
                            <span className={`rounded-full px-1.5 py-0.5 ${staff ? 'bg-ulk-100 text-ulk-700' : 'bg-slate-100 text-slate-600'}`}>{role}</span>
                            <span className="text-slate-400">{formatDate(message.created_at)}</span>
                          </div>
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{message.body}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:px-6">
                <form onSubmit={handleReply} className="space-y-3">
                  <Field label="Reply" hint="Your message will be visible to the accommodation office.">
                    <TextArea
                      required
                      rows={3}
                      maxLength={3000}
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      placeholder="Write your reply..."
                    />
                  </Field>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-slate-500">Replies are added to this conversation.</p>
                    <Button type="submit" loading={busy === 'reply'} disabled={!reply.trim()}>
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      Send reply
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </Panel>
      </div>

      <Modal
        open={showNew}
        onClose={() => setShowNew(false)}
        title="New inquiry"
        subtitle="Send a question to the accommodation office. You'll be notified when they reply."
        maxWidth="max-w-xl"
        actions={(
          <>
            <Button variant="secondary" onClick={() => setShowNew(false)}>Cancel</Button>
            <Button type="submit" form="new-inquiry-form" loading={busy === 'create'}>
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Submit inquiry
            </Button>
          </>
        )}
      >
        <form id="new-inquiry-form" onSubmit={handleCreate} className="space-y-4">
          <Field label="Subject" required>
            <TextInput
              required
              minLength={3}
              maxLength={200}
              value={form.subject}
              onChange={(event) => setForm({ ...form, subject: event.target.value })}
              placeholder="What is your question about?"
            />
          </Field>
          <Field label="Message" required>
            <TextArea
              required
              rows={5}
              maxLength={3000}
              value={form.message}
              onChange={(event) => setForm({ ...form, message: event.target.value })}
              placeholder="Describe your inquiry with any relevant details"
            />
          </Field>
          <Field label="Related hostel" hint="Optional. Choose a hostel if your question is about a specific residence.">
            <SelectInput value={form.hostelId} onChange={(event) => setForm({ ...form, hostelId: event.target.value })}>
              <option value="">General inquiry</option>
              {hostelItems.map((hostel) => (
                <option key={hostel.id} value={hostel.id}>{hostel.name}</option>
              ))}
            </SelectInput>
          </Field>
        </form>
      </Modal>
    </div>
  );
}
