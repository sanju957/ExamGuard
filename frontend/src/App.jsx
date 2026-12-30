import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import TeacherLayout from './layouts/TeacherLayout';
import StudentLayout from './layouts/StudentLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

import UnifiedLoginPage from './pages/UnifiedLoginPage';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import ExamsPage from './pages/teacher/ExamsPage';
import StudentsPage from './pages/teacher/StudentsPage';
import LiveMonitoringPage from './pages/teacher/LiveMonitoringPage';
import AlertsPage from './pages/teacher/AlertsPage';
import ReportsPage from './pages/teacher/ReportsPage';
import SettingsPage from './pages/teacher/SettingsPage';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentJoinPage from './pages/student/StudentJoinPage';
import StudentExamDashboard from './pages/student/StudentExamDashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Unified Single Login Page */}
        <Route path="/" element={<UnifiedLoginPage />} />
        <Route path="/login" element={<UnifiedLoginPage />} />
        <Route path="/teacher/login" element={<Navigate to="/login" replace />} />

        {/* Teacher Console (Protected) */}
        <Route
          path="/teacher"
          element={
            <ProtectedRoute>
              <TeacherLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/teacher/dashboard" replace />} />
          <Route path="dashboard" element={<TeacherDashboard />} />
          <Route path="overview" element={<Navigate to="/teacher/dashboard" replace />} />
          <Route path="exams" element={<ExamsPage />} />
          <Route path="examinations" element={<Navigate to="/teacher/exams" replace />} />
          <Route path="students" element={<StudentsPage />} />
          <Route path="monitoring" element={<LiveMonitoringPage />} />
          <Route path="alerts" element={<AlertsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="results" element={<Navigate to="/teacher/reports" replace />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        {/* Clean top-level aliases */}
        <Route path="/dashboard" element={<Navigate to="/teacher/dashboard" replace />} />
        <Route path="/examinations" element={<Navigate to="/teacher/exams" replace />} />
        <Route path="/monitoring" element={<Navigate to="/teacher/monitoring" replace />} />
        <Route path="/alerts" element={<Navigate to="/teacher/alerts" replace />} />
        <Route path="/reports" element={<Navigate to="/teacher/reports" replace />} />
        <Route path="/results" element={<Navigate to="/teacher/reports" replace />} />
        <Route path="/settings" element={<Navigate to="/teacher/settings" replace />} />

        {/* Student Portal */}
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<Navigate to="/student/dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="join" element={<StudentJoinPage />} />
          <Route path="exam/:examId" element={<StudentExamDashboard />} />
          <Route path="exam" element={<StudentExamDashboard />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
