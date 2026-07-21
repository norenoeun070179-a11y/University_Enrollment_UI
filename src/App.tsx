import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from './context/LanguageContext';
import Layout from './components/structure/Layout';
import Login from '../src/components/protected/Login';
import ProtectedRoute from './components/protected/ProtectedRoute';
import StudentList from './pages/StudentList'
import DepartmentList from './pages/DepartmentList';
import Profile from './components/profiles/Profile';
import EnrollmentPage from './pages/EnrollmentPage';
import StudentSpp from './pages/support_page/StudentSpp'
import EnrollmentSpp from './pages/support_page/EnrollmentSpp'
import UserManagement from './setting/submenu/UserManagement';
import ClassManagement from './academic/submenu/ClassManagement';
import ClassroomManagement from './academic/submenu/ClassroomManagement';
import CourseManagement from './subject/submenu/CourseManagement';
import LecturerManagement from './subject/submenu/LecturerManagement';
import ScheduleManagement from './subject/submenu/ScheduleManagement';
import ReportPage from './pages/ReportPage';
import Dashboard from './pages/Dashboard';
import CustomerManagement from './setting/submenu/CustomerManagement';
import SettingPage from './setting/submenu/SettingPage';
import ContactPage from './components/protected/ContactPage';
import NotFoundPage from './components/protected/NotFoundPage';
import PaymentManagement from './pages/PaymentManagement';

function App() {
  const { reloadLanguage } = useLanguage();
  const location = useLocation();
  const { t } = useTranslation();
  const [ready, setReady] = useState(true);
  const isPublicRoute = location.pathname === '/login_admin' || location.pathname === '/contact';

  useEffect(() => {
    if (isPublicRoute) {
      setReady(true);
      return;
    }

    setReady(false);
    reloadLanguage().catch(() => undefined).finally(() => setReady(true));
  }, [isPublicRoute, reloadLanguage]);

  if (!isPublicRoute && !ready) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">{t('common:loading')}</div>;
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login_admin" element={<Login />} />
      <Route path="/contact" element={<ContactPage />} />

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="students" element={<StudentList />}>
            <Route path="support" element={<StudentSpp />} />
          </Route>
          <Route path="departments" element={<DepartmentList />} />
          <Route path="enrollments" element={<EnrollmentPage />}>
            <Route path="support" element={<EnrollmentSpp />} />
          </Route>
          <Route path="academic">
            <Route path="class" element={<ClassManagement />} />
            <Route path="room" element={<ClassroomManagement />} />
          </Route>
          <Route path="subject">
            <Route path="course" element={<CourseManagement />} />
            <Route path="lecturer" element={<LecturerManagement />} />
            <Route path="schedule" element={<ScheduleManagement />} />
          </Route>
          <Route path="reports" element={<ReportPage />} />
          <Route path="setting">
            <Route path="employee" element={<UserManagement />} />
            <Route path="customer" element={<CustomerManagement />} />
            <Route path="general" element={<SettingPage />} />
          </Route>
          <Route path='/payment' element={<PaymentManagement/>} />
        </Route>
      </Route>

      {/* 404 catch‑all – must be last */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
