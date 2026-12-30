import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import InstallAppButton from './InstallAppButton';

export const Navbar = ({ showTeacherLinks = true, onMenuToggle }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const initial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'T';

  return (
    <header
      className="topbar-clean"
      style={{
        height: '56px',
        background: '#FFFFFF',
        borderBottom: '1px solid #DCEBFF',
        padding: '0 0.875rem',
      }}
    >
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
              border: '1px solid #DCEBFF',
              background: '#F2F7FF',
              color: '#0B3268',
            }}
          >
            <Menu size={19} strokeWidth={1.9} />
          </button>
        )}

        <Link to="/teacher/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', textDecoration: 'none', minWidth: 0 }}>
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              background: '#0B3268',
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
              fontWeight: 700,
              fontSize: '0.96rem',
              color: '#0B3268',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            ExamGuard
          </span>
        </Link>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
        <InstallAppButton compact />

        {isAuthenticated && (
          <>
            <Link
              to="/teacher/settings"
              title={user?.name || 'Teacher'}
              className="hide-on-mobile"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '9999px',
                background: '#DCEBFF',
                color: '#0B3268',
                fontSize: '0.82rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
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
                border: '1px solid #DCEBFF',
                background: '#FFFFFF',
                color: '#0B3268',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <LogOut size={17} strokeWidth={1.85} />
            </button>
          </>
        )}
      </div>
    </header>
  );
};

export default Navbar;
