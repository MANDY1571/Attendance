import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Container } from '@mui/material';
import { AnimatePresence } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import TopBar from './components/layout/TopBar';
import AnimatedPage from './components/ui/AnimatedPage';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import RoleRoute from './components/Auth/RoleRoute';
import Login from './components/Auth/Login';
import ForgotPassword from './components/Auth/ForgotPassword';
import Register from './components/Auth/Register';
import HomePage from './pages/HomePage';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentAttendance from './pages/student/StudentAttendance';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import MarkAttendance from './pages/teacher/MarkAttendance';
import TeacherReports from './pages/teacher/TeacherReports';
import TeacherGrades from './pages/teacher/TeacherGrades';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminAttendance from './pages/admin/AdminAttendance';
import GroupDetailPage from './pages/GroupDetailPage';
import CuratedGroupsPage from './pages/teacher/CuratedGroupsPage';
import SchedulePage from './pages/SchedulePage';
import ProfilePage from './pages/ProfilePage';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<AnimatedPage><HomePage /></AnimatedPage>} />
        <Route path="/login" element={<AnimatedPage><Login /></AnimatedPage>} />
        <Route path="/forgot-password" element={<AnimatedPage><ForgotPassword /></AnimatedPage>} />
        <Route path="/register" element={<AnimatedPage><Register /></AnimatedPage>} />

        <Route path="/student" element={<ProtectedRoute><RoleRoute roles={['student']}><AnimatedPage><StudentDashboard /></AnimatedPage></RoleRoute></ProtectedRoute>} />
        <Route path="/student/attendance" element={<ProtectedRoute><RoleRoute roles={['student']}><AnimatedPage><StudentAttendance /></AnimatedPage></RoleRoute></ProtectedRoute>} />

        <Route path="/teacher" element={<ProtectedRoute><RoleRoute roles={['teacher']}><AnimatedPage><TeacherDashboard /></AnimatedPage></RoleRoute></ProtectedRoute>} />
        <Route path="/teacher/mark" element={<ProtectedRoute><RoleRoute roles={['teacher']}><AnimatedPage><MarkAttendance /></AnimatedPage></RoleRoute></ProtectedRoute>} />
        <Route path="/teacher/reports" element={<ProtectedRoute><RoleRoute roles={['teacher']}><AnimatedPage><TeacherReports /></AnimatedPage></RoleRoute></ProtectedRoute>} />
        <Route path="/teacher/grades" element={<ProtectedRoute><RoleRoute roles={['teacher']}><AnimatedPage><TeacherGrades /></AnimatedPage></RoleRoute></ProtectedRoute>} />

        <Route path="/teacher/curated" element={<ProtectedRoute><RoleRoute roles={['teacher']}><AnimatedPage><CuratedGroupsPage /></AnimatedPage></RoleRoute></ProtectedRoute>} />
        <Route path="/teacher/groups/:groupId" element={<ProtectedRoute><RoleRoute roles={['teacher']}><AnimatedPage><GroupDetailPage /></AnimatedPage></RoleRoute></ProtectedRoute>} />

        <Route path="/admin" element={<ProtectedRoute><RoleRoute roles={['admin']}><AnimatedPage><AdminDashboard /></AnimatedPage></RoleRoute></ProtectedRoute>} />
        <Route path="/admin/attendance" element={<ProtectedRoute><RoleRoute roles={['admin']}><AnimatedPage><AdminAttendance /></AnimatedPage></RoleRoute></ProtectedRoute>} />
        <Route path="/admin/curated" element={<ProtectedRoute><RoleRoute roles={['admin']}><AnimatedPage><CuratedGroupsPage /></AnimatedPage></RoleRoute></ProtectedRoute>} />
        <Route path="/admin/groups/:groupId" element={<ProtectedRoute><RoleRoute roles={['admin']}><AnimatedPage><GroupDetailPage /></AnimatedPage></RoleRoute></ProtectedRoute>} />
        <Route path="/schedule" element={<ProtectedRoute><AnimatedPage><SchedulePage /></AnimatedPage></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><AnimatedPage><ProfilePage /></AnimatedPage></ProtectedRoute>} />
      </Routes>
    </AnimatePresence>
  );
}

function MainShell() {
  const { pathname } = useLocation();
  const fullBleed = pathname === '/login' || pathname === '/register' || pathname === '/forgot-password';

  if (fullBleed) {
    return <AnimatedRoutes />;
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 } }}>
      <AnimatedRoutes />
    </Container>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <TopBar />
        <MainShell />
      </Router>
    </AuthProvider>
  );
}

export default App;
