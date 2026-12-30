import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStudent } from '../context/StudentContext';

export const StudentLayout = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { session, isInExam, leaveExam } = useStudent();

  const handleLogout = async () => {
    if (isInExam) {
      await leaveExam();
    }
    if (isAuthenticated) {
      logout();
    }
    navigate('/login', { replace: true });
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#F4F9FF' }}>
      <header
        style={{
          height: '56px',
          background: '#FFFFFF',
          borderBottom: '1px solid #E6F2FE',
          padding: '0 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}
      >
        <Link
          to="/student/dashboard"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', textDecoration: 'none', minWidth: 0 }}
        >
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              background: '#2B8CEE',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              flexShrink: 0,
            }}
          >
            <ShieldCheck size={17} strokeWidth={1.9} />
          </div>
          <span
            style={{
              fontWeight: 700,
              fontSize: '0.96rem',
              color: '#2B8CEE',
              whiteSpace: 'nowrap',
            }}
          >
            ExamGuard
          </span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
          {(user?.name || session?.studentName) && (
            <span className="hide-on-mobile" style={{ fontSize: '0.82rem', fontWeight: 500, color: '#64748B' }}>
              {user?.name || session?.studentName}
            </span>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="touch-btn"
            style={{
              minHeight: '38px',
              padding: '0 0.75rem',
              border: '1px solid #E6F2FE',
              background: '#FFFFFF',
              color: '#2B8CEE',
              fontSize: '0.82rem',
            }}
          >
            <LogOut size={14} />
            <span>{isInExam ? 'Exit' : 'Logout'}</span>
          </button>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          padding: '1.25rem 0.875rem 2.5rem',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div style={{ width: '100%', maxWidth: '1040px' }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default StudentLayout;
