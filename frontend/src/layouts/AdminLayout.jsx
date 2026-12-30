import {
  BarChart3,
  BedDouble,
  Bell,
  Building2,
  CalendarRange,
  ClipboardList,
  LayoutDashboard,
  ListOrdered,
  MessageSquare,
  Users,
  Wrench,
} from 'lucide-react';
import DashboardShell from './DashboardShell.jsx';

const NAV_ITEMS = [
  { label: 'Overview', to: '', icon: LayoutDashboard },
  { label: 'Booking reviews', to: '/bookings', icon: ClipboardList },
  { label: 'Hostels & rooms', to: '/hostels', icon: Building2 },
  { label: 'Allocations & occupancy', to: '/allocations', icon: BedDouble },
  { label: 'Waiting list', to: '/waiting-list', icon: ListOrdered },
  { label: 'Students', to: '/students', icon: Users },
  { label: 'Maintenance', to: '/maintenance', icon: Wrench },
  { label: 'Inquiries', to: '/inquiries', icon: MessageSquare },
  { label: 'Academic periods', to: '/periods', icon: CalendarRange },
  { label: 'Analytics & reports', to: '/analytics', icon: BarChart3 },
  { label: 'Notifications', to: '/notifications', icon: Bell },
];

export default function AdminLayout() {
  return <DashboardShell title="Administration Portal" homePath="/admin" navItems={NAV_ITEMS} />;
}
