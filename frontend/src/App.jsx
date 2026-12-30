import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import StudentLayout from './layouts/StudentLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import LandingPage from './pages/public/LandingPage.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import NotificationsPage from './pages/common/NotificationsPage.jsx';
import StudentDashboardPage from './pages/student/StudentDashboardPage.jsx';
import StudentHostelsPage from './pages/student/StudentHostelsPage.jsx';
import StudentBookingsPage from './pages/student/StudentBookingsPage.jsx';
import StudentAllocationPage from './pages/student/StudentAllocationPage.jsx';
import StudentMaintenancePage from './pages/student/StudentMaintenancePage.jsx';
import StudentInquiriesPage from './pages/student/StudentInquiriesPage.jsx';
import StudentProfilePage from './pages/student/StudentProfilePage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminBookingsPage from './pages/admin/AdminBookingsPage.jsx';
import AdminHostelsPage from './pages/admin/AdminHostelsPage.jsx';
import AdminAllocationsPage from './pages/admin/AdminAllocationsPage.jsx';
import AdminWaitingListPage from './pages/admin/AdminWaitingListPage.jsx';
import AdminStudentsPage from './pages/admin/AdminStudentsPage.jsx';
import AdminMaintenancePage from './pages/admin/AdminMaintenancePage.jsx';
import AdminInquiriesPage from './pages/admin/AdminInquiriesPage.jsx';
import AdminPeriodsPage from './pages/admin/AdminPeriodsPage.jsx';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage.jsx';
import NotFoundPage from './pages/errors/NotFoundPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route path="/student" element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentLayout />
          </ProtectedRoute>
        }>
          <Route index element={<StudentDashboardPage />} />
          <Route path="hostels" element={<StudentHostelsPage />} />
          <Route path="bookings" element={<StudentBookingsPage />} />
          <Route path="allocation" element={<StudentAllocationPage />} />
          <Route path="maintenance" element={<StudentMaintenancePage />} />
          <Route path="inquiries" element={<StudentInquiriesPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<StudentProfilePage />} />
        </Route>

        <Route path="/admin" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }>
          <Route index element={<AdminDashboardPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="hostels" element={<AdminHostelsPage />} />
          <Route path="allocations" element={<AdminAllocationsPage />} />
          <Route path="waiting-list" element={<AdminWaitingListPage />} />
          <Route path="students" element={<AdminStudentsPage />} />
          <Route path="maintenance" element={<AdminMaintenancePage />} />
          <Route path="inquiries" element={<AdminInquiriesPage />} />
          <Route path="periods" element={<AdminPeriodsPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
