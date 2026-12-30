import {
  BedDouble,
  Bell,
  Building2,
  ClipboardList,
  LayoutDashboard,
  MessageSquare,
  UserCircle,
  Wrench,
} from 'lucide-react';
import DashboardShell from './DashboardShell.jsx';

const NAV_ITEMS = [
  { label: 'Overview', to: '', icon: LayoutDashboard },
  { label: 'Discover hostels', to: '/hostels', icon: Building2 },
  { label: 'My applications', to: '/bookings', icon: ClipboardList },
  { label: 'Allocation & waiting list', to: '/allocation', icon: BedDouble },
  { label: 'Maintenance', to: '/maintenance', icon: Wrench },
  { label: 'Inquiries', to: '/inquiries', icon: MessageSquare },
  { label: 'Notifications', to: '/notifications', icon: Bell },
  { label: 'My profile', to: '/profile', icon: UserCircle },
];

export default function StudentLayout() {
  return <DashboardShell title="Student Portal" homePath="/student" navItems={NAV_ITEMS} />;
}
