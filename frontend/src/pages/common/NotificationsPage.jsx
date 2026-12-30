import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink, Inbox, Mail, MailOpen } from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { notificationsApi } from '../../services/api/operations.js';
import {
  Badge,
  Button,
  EmptyState,
  ErrorNotice,
  Feedback,
  IconTile,
  MetricCard,
  PageHeader,
  Panel,
  Skeleton,
  StatusBadge,
} from '../../components/common/DashboardUI.jsx';
import { formatDate, formatNumber } from '../../utils/format.js';

function isToday(value) {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
}

function groupNotifications(items) {
  const today = [];
  const earlier = [];
  items.forEach((item) => {
    (isToday(item.created_at) ? today : earlier).push(item);
  });
  return [
    { id: 'today', label: 'Today', items: today },
    { id: 'earlier', label: 'Earlier', items: earlier },
  ].filter((group) => group.items.length > 0);
}

function NotificationRow({ item, onMarkRead, busyId }) {
  const unread = !item.is_read;
  return (
    <li className={`flex flex-col gap-3 px-5 py-4 transition sm:flex-row sm:items-start sm:justify-between sm:px-6 ${unread ? 'bg-ulk-50/30' : 'bg-white'}`}>
      <div className="flex min-w-0 gap-3">
        <IconTile icon={unread ? Mail : MailOpen} tone={unread ? 'green' : 'slate'} size="md" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className={`text-sm ${unread ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}>{item.title}</h3>
            <StatusBadge status={item.type} />
            {unread && <span className="h-2 w-2 rounded-full bg-ulk-600" aria-label="Unread" />}
          </div>
          {item.body && <p className="mt-1 text-sm leading-6 text-slate-600">{item.body}</p>}
          <p className="mt-1.5 text-xs text-slate-400">{formatDate(item.created_at)}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 pl-13 sm:pl-0">
        {item.link && (
          <Link to={item.link} className="inline-flex items-center gap-1 text-xs font-semibold text-ulk-700 hover:underline">
            Open <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
        {unread && (
          <Button variant="secondary" size="sm" loading={busyId === item.id} onClick={() => onMarkRead(item.id)}>
            Mark read
          </Button>
        )}
      </div>
    </li>
  );
}

export default function NotificationsPage() {
  const { loading, error, data, refresh } = useApiResource(() => notificationsApi.list({ limit: 50 }), []);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const items = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const unreadCount = items.filter((item) => !item.is_read).length;
  const groups = useMemo(() => groupNotifications(items), [items]);

  async function handleMarkAll() {
    setBusy(true);
    setFeedback(null);
    try {
      await notificationsApi.markAllRead();
      setFeedback({ type: 'success', message: 'All notifications marked as read.' });
      await refresh();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkRead(id) {
    setBusyId(id);
    setFeedback(null);
    try {
      await notificationsApi.markRead(id);
      await refresh();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Updates"
        title="Notifications"
        subtitle="Updates about your applications, allocations and residence services."
        actions={(
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={refresh}>Refresh</Button>
            {items.length > 0 && (
              <Button variant="secondary" size="sm" onClick={handleMarkAll} loading={busy} disabled={unreadCount === 0}>
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all as read
              </Button>
            )}
          </div>
        )}
      />

      <Feedback message={feedback?.message} type={feedback?.type} onDismiss={() => setFeedback(null)} />
      <ErrorNotice error={error} onRetry={refresh} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard label="Unread" value={loading ? '—' : formatNumber(unreadCount)} hint="Notifications needing your attention" icon={Bell} tone={unreadCount > 0 ? 'gold' : 'green'} />
        <MetricCard label="Total" value={loading ? '—' : formatNumber(items.length)} hint="Recent notifications in your inbox" icon={Inbox} tone="slate" />
        <MetricCard label="Read" value={loading ? '—' : formatNumber(items.length - unreadCount)} hint="Already reviewed" icon={MailOpen} tone="sky" />
      </div>

      <Panel
        title="Inbox"
        subtitle={loading ? 'Loading your latest updates.' : `${formatNumber(unreadCount)} unread · ${formatNumber(items.length)} total`}
        icon={Bell}
        noPadding
      >
        {loading ? (
          <div className="space-y-0 divide-y divide-slate-100">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-start gap-3 px-6 py-4">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/5" />
                  <Skeleton className="h-3 w-4/5" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={Bell} title="You're all caught up" description="Updates about applications, allocations and accommodation will appear here." />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {groups.map((group) => (
              <div key={group.id}>
                <div className="flex items-center justify-between gap-3 bg-slate-50/80 px-5 py-3 sm:px-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{group.label}</p>
                  <Badge tone="slate">{group.items.length}</Badge>
                </div>
                <ul className="divide-y divide-slate-100">
                  {group.items.map((item) => (
                    <NotificationRow key={item.id} item={item} onMarkRead={handleMarkRead} busyId={busyId} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
