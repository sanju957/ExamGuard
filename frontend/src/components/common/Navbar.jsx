import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import InstallAppButton from './InstallAppButton';

export const Navbar = ({ showTeacherLinks = true, onMenuToggle }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const isTeacherPortal = location.pathname.startsWith('/teacher');

  const initial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'T';

  return (
    <header
      className="topbar-clean"
      style={{
        height: '56px',
        background: '#FFFFFF',
        borderBottom: '1px solid #E1E8F0',
      }}
    >
      {/* Left: Hamburger + ExamGuard */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
        {showTeacherLinks && onMenuToggle && (
          <button
            type="button"
            className="topbar-icon-btn mobile-menu-btn"
            onClick={onMenuToggle}
            aria-label="Open navigation menu"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              border: '1px solid #E1E8F0',
              color: '#1C2B40',
            }}
          >
            <Menu size={19} strokeWidth={1.85} />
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
              background: '#3478B9',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ShieldCheck size={17} strokeWidth={1.9} />
          </div>
          <span
            style={{
              fontWeight: 600,
              fontSize: '0.96rem',
              color: '#1C2B40',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            ExamGuard
          </span>
        </Link>
      </div>

      {/* Right: InstallAppButton + Avatar / Logout (zero overlapping pills) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
        <InstallAppButton compact />

        {isAuthenticated ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
            <Link
              to="/teacher/settings"
              title={user?.name || 'Teacher Settings'}
              className="hide-on-mobile"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '9999px',
                background: '#EAF2FA',
                border: '1px solid #C9DDF1',
                color: '#3478B9',
                fontSize: '0.82rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
                flexShrink: 0,
              }}
            >
              {initial}
            </Link>

            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              aria-label="Sign Out"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '8px',
                border: '1px solid #E1E8F0',
                background: '#FFFFFF',
                color: '#68778A',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <LogOut size={17} strokeWidth={1.85} />
            </button>
          </div>
        ) : (
          !isTeacherPortal && (
            <Link
              to="/teacher/login"
              style={{
                minHeight: '40px',
                padding: '0 0.9rem',
                borderRadius: '8px',
                background: '#3478B9',
                color: '#FFFFFF',
                fontSize: '0.84rem',
                fontWeight: 500,
                display: 'inline-flex',
                alignItems: 'center',
                whiteSpace: 'nowrap',
              }}
            >
              Teacher Login
            </Link>
          )
        )}
      </div>
    </header>
  );
};

export default Navbar;
