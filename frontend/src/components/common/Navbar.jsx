import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import examService from '../../services/examService';
import InstallAppButton from './InstallAppButton';

export const Navbar = ({ showTeacherLinks = true, onMenuToggle }) => {
  const { isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const [backendConnected, setBackendConnected] = useState(true);

  const isTeacherPortal = location.pathname.startsWith('/teacher');

  useEffect(() => {
    if (!isTeacherPortal || !isAuthenticated) return;

    let isMounted = true;
    examService
      .listExams(0, 1)
      .then(() => {
        if (isMounted) setBackendConnected(true);
      })
      .catch(() => {
        if (isMounted) setBackendConnected(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isTeacherPortal, isAuthenticated]);

  return (
    <header className="topbar-clean">
      {/* Left: Hamburger + ExamGuard brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
        {showTeacherLinks && onMenuToggle && (
          <button
            type="button"
            className="topbar-icon-btn mobile-menu-btn"
            onClick={onMenuToggle}
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>
        )}

        <Link
          to={isTeacherPortal ? '/teacher/dashboard' : '/'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            minWidth: 0,
            textDecoration: 'none',
          }}
        >
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              background: '#0284C7',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ShieldCheck size={17} />
          </div>
          <span
            style={{
              fontWeight: 600,
              fontSize: '0.98rem',
              color: '#0F172A',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            ExamGuard
          </span>
        </Link>
      </div>

      {/* Right: Online dot + InstallAppButton + Logout icon button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
        <div
          title={backendConnected ? 'Server Online' : 'Server Offline'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: backendConnected ? '#166534' : '#991B1B',
            padding: '0 0.2rem',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              width: '10px',
              height: '10px',
              borderRadius: '9999px',
              background: backendConnected ? '#10B981' : '#EF4444',
              flexShrink: 0,
            }}
          />
          <span className="topbar-online-label">
            {backendConnected ? 'Online' : 'Offline'}
          </span>
        </div>

        <InstallAppButton compact />

        {isAuthenticated ? (
          <button
            type="button"
            className="topbar-icon-btn"
            onClick={logout}
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut size={18} />
          </button>
        ) : (
          !isTeacherPortal && (
            <Link
              to="/teacher/login"
              className="btn btn-primary btn-sm"
              style={{ minHeight: '40px', whiteSpace: 'nowrap' }}
            >
              Sign In
            </Link>
          )
        )}
      </div>
    </header>
  );
};

export default Navbar;
