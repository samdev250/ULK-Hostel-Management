import { useState } from 'react';
import { ArrowUpRight, MessageSquare, RefreshCw, Send } from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { inquiriesApi } from '../../services/api/operations.js';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  ErrorNotice,
  Feedback,
  Field,
  IconTile,
  Modal,
  PageHeader,
  Panel,
  SelectInput,
  Skeleton,
  StatusBadge,
  Tabs,
  TextArea,
} from '../../components/common/DashboardUI.jsx';
import { formatDate, titleCase } from '../../utils/format.js';

const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

function MessageBubble({ message }) {
  const staff = message.is_staff_response || ['admin', 'staff'].includes(message.profiles?.role);
  return (
    <li className={`flex ${staff ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${staff ? 'rounded-br-sm bg-ulk-700 text-white' : 'rounded-bl-sm border border-slate-200 bg-slate-50 text-slate-800'}`}>
        <div className={`flex flex-wrap items-center gap-2 text-xs ${staff ? 'text-white/75' : 'text-slate-500'}`}>
          <span className={`font-semibold ${staff ? 'text-white' : 'text-slate-900'}`}>
            {message.profiles?.full_name ?? 'User'}
          </span>
          <Badge tone={staff ? 'gold' : 'slate'} className={staff ? '!border-white/25 !bg-white/15 !text-white' : ''}>
            {message.profiles?.role ?? (staff ? 'staff' : 'student')}
          </Badge>
          <span>{formatDate(message.created_at)}</span>
        </div>
        <p className={`mt-2 whitespace-pre-wrap text-sm leading-6 ${staff ? 'text-white' : 'text-slate-700'}`}>{message.body}</p>
      </div>
    </li>
  );
}

function ConversationMessages({ messages, loading, error, onRetry }) {
  return (
    <div className="space-y-4">
      <ErrorNotice error={error} onRetry={onRetry} />
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-3/4" />
          <Skeleton className="ml-auto h-16 w-2/3" />
        </div>
      ) : messages.length ? (
        <ul className="space-y-3">{messages.map((message) => <MessageBubble key={message.id} message={message} />)}</ul>
      ) : (
        <EmptyState compact icon={MessageSquare} title="No messages yet" description="Messages in this inquiry will appear here." />
      )}
    </div>
  );
}

export default function AdminInquiriesPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [replyBody, setReplyBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [threadOpen, setThreadOpen] = useState(false);

  const inquiries = useApiResource(() => inquiriesApi.list({ limit: 100 }), []);
  const detail = useApiResource(() => (selectedId ? inquiriesApi.get(selectedId) : Promise.resolve(null)), [selectedId]);

  const allRows = Array.isArray(inquiries.data) ? inquiries.data : [];
  const rows = statusFilter === 'all' ? allRows : allRows.filter((row) => row.status === statusFilter);
  const messages = Array.isArray(detail.data?.messages) ? detail.data.messages : [];
  const current = detail.data ?? allRows.find((row) => row.id === selectedId) ?? null;
  const listRow = allRows.find((row) => row.id === selectedId) ?? null;
  const studentName = current?.students?.profiles?.full_name ?? listRow?.students?.profiles?.full_name ?? 'Student';
  const hostelName = current?.hostels?.name ?? listRow?.hostels?.name;
  const tabs = [
    { id: 'all', label: 'All', count: allRows.length },
    ...STATUSES.map((value) => ({
      id: value,
      label: titleCase(value).replaceAll('_', ' '),
      count: allRows.filter((row) => row.status === value).length,
    })),
  ];

  async function runAction(action, successText) {
    setBusy(true);
    setFeedback(null);
    try {
      await action();
      setFeedback({ type: 'success', message: successText });
      await Promise.all([inquiries.refresh(), detail.refresh()]);
      return true;
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submitReply(event) {
    event.preventDefault();
    if (!replyBody.trim()) {
      setFeedback({ type: 'error', message: 'Reply message cannot be empty.' });
      return;
    }
    const ok = await runAction(() => inquiriesApi.reply(selectedId, replyBody.trim()), 'Reply sent.');
    if (ok) setReplyBody('');
  }

  function selectInquiry(row) {
    setSelectedId(row.id);
    setReplyBody('');
    setFeedback(null);
    setThreadOpen(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Support desk"
        title="Inquiries"
        subtitle="Respond to student questions and manage inquiry status from a single conversation view."
        actions={(
          <Button variant="secondary" size="sm" loading={inquiries.loading} onClick={() => inquiries.refresh()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Refresh
          </Button>
        )}
      />

      {!threadOpen && <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />}

      <Tabs tabs={tabs} value={statusFilter} onChange={setStatusFilter} />

      <div className="grid gap-6 lg:grid-cols-12">
        <Panel
          title="Student inquiries"
          subtitle={`${rows.length} inquiry${rows.length === 1 ? '' : 's'} shown`}
          icon={MessageSquare}
          noPadding
          className="lg:col-span-4"
        >
          <ErrorNotice error={inquiries.error} onRetry={inquiries.refresh} />
          {inquiries.loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-16 w-full" />)}
            </div>
          ) : rows.length ? (
            <div className="max-h-[680px] divide-y divide-slate-100 overflow-y-auto rounded-b-2xl">
              {rows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => selectInquiry(row)}
                  className={`flex w-full flex-col gap-2.5 border-l-2 px-5 py-4 text-left transition hover:bg-slate-50/70 ${
                    selectedId === row.id ? 'border-ulk-600 bg-ulk-50/70' : 'border-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{row.subject}</p>
                    <StatusBadge status={row.status} />
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Avatar name={row.students?.profiles?.full_name} size="sm" tone="slate" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-slate-700">
                        {row.students?.profiles?.full_name ?? 'Student'}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {row.hostels?.name ?? 'General inquiry'} · {formatDate(row.created_at)}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-5">
              <EmptyState
                compact
                icon={MessageSquare}
                title="No inquiries match this filter"
                description="Switch status tabs or clear the filter to see all student inquiries."
                action={statusFilter !== 'all' ? (
                  <Button variant="secondary" size="sm" onClick={() => setStatusFilter('all')}>Show all inquiries</Button>
                ) : undefined}
              />
            </div>
          )}
        </Panel>

        {selectedId ? (
          <Panel
            title={current?.subject ?? 'Inquiry conversation'}
            subtitle={`${studentName}${hostelName ? ` · ${hostelName}` : ''}`}
            icon={MessageSquare}
            className="lg:col-span-8"
            actions={(
              <>
                <StatusBadge status={current?.status} />
                <SelectInput
                  aria-label="Inquiry status"
                  value={current?.status ?? ''}
                  disabled={busy || detail.loading}
                  onChange={(event) => runAction(() => inquiriesApi.updateStatus(selectedId, event.target.value), 'Inquiry status updated.')}
                  className="mt-0 w-36 py-1.5"
                >
                  {STATUSES.map((value) => <option key={value} value={value}>{titleCase(value).replaceAll('_', ' ')}</option>)}
                </SelectInput>
                <Button variant="secondary" size="sm" onClick={() => setThreadOpen(true)}>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /> Full thread
                </Button>
              </>
            )}
          >
            <div className="space-y-5">
              <ConversationMessages
                messages={messages}
                loading={detail.loading}
                error={detail.error}
                onRetry={detail.refresh}
              />

              <form onSubmit={submitReply} className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex items-center gap-2">
                  <IconTile icon={Send} tone="green" size="sm" />
                  <h3 className="text-sm font-semibold text-slate-900">Reply to student</h3>
                </div>
                <Field label="Message">
                  <TextArea
                    rows={3}
                    value={replyBody}
                    onChange={(event) => setReplyBody(event.target.value)}
                    placeholder="Write a response to the student…"
                    required
                  />
                </Field>
                <Button type="submit" loading={busy} disabled={detail.loading}>
                  <Send className="h-3.5 w-3.5" aria-hidden="true" /> Send reply
                </Button>
              </form>
            </div>
          </Panel>
        ) : (
          <div className="lg:col-span-8">
            {!inquiries.loading && !inquiries.error && (
              <EmptyState
                icon={MessageSquare}
                title="Select an inquiry"
                description="Open a conversation to read the thread and reply to the student."
                action={rows.length ? (
                  <Button variant="secondary" size="sm" onClick={() => selectInquiry(rows[0])}>Open latest inquiry</Button>
                ) : undefined}
              />
            )}
          </div>
        )}
      </div>

      <Modal
        open={threadOpen && Boolean(selectedId)}
        onClose={() => setThreadOpen(false)}
        title={current?.subject ?? 'Inquiry thread'}
        subtitle={`${studentName}${hostelName ? ` · ${hostelName}` : ''}`}
        maxWidth="max-w-2xl"
        actions={<Button variant="secondary" size="sm" onClick={() => setThreadOpen(false)}>Close</Button>}
      >
        <div className="space-y-4">
          <StatusBadge status={current?.status} />
          <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />
          <ConversationMessages
            messages={messages}
            loading={detail.loading}
            error={detail.error}
            onRetry={detail.refresh}
          />
        </div>
      </Modal>
    </div>
  );
}
