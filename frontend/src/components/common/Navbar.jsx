import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import InstallAppButton from './InstallAppButton';

export const Navbar = ({ showTeacherLinks = true, onMenuToggle }) => {
  const { isAuthenticated, logout } = useAuth();

  return (
    <header
      className="topbar-clean"
      style={{
        height: '56px',
        background: '#FFFFFF',
        borderBottom: '1px solid #CFE4FA',
        padding: '0 0.875rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.5rem',
      }}
    >
      {/* Left: Hamburger + #2B8CEE Shield Badge + ExamGuard */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
        {showTeacherLinks && onMenuToggle && (
          <button
            type="button"
            className="topbar-icon-btn mobile-menu-btn"
            onClick={onMenuToggle}
            aria-label="Open navigation menu"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              border: '1px solid #CFE4FA',
              background: '#FFFFFF',
              color: '#1E293B',
              flexShrink: 0,
            }}
          >
            <Menu size={19} strokeWidth={1.9} />
          </button>
        )}

        <Link
          to="/teacher/dashboard"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.55rem',
            textDecoration: 'none',
            minWidth: 0,
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '12px',
              background: '#2B8CEE',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ShieldCheck size={19} strokeWidth={1.9} />
          </div>
          <span
            style={{
              fontWeight: 600,
              fontSize: '1rem',
              color: '#1E293B',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            ExamGuard
          </span>
        </Link>
      </div>

      {/* Right: Compact InstallAppButton + Logout icon button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
        <InstallAppButton compact />

        {isAuthenticated && (
          <button
            type="button"
            onClick={logout}
            title="Sign Out"
            aria-label="Sign Out"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              border: '1px solid #CFE4FA',
              background: '#FFFFFF',
              color: '#1E293B',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              cursor: 'pointer',
            }}
          >
            <LogOut size={17} strokeWidth={1.85} />
          </button>
        )}
      </div>
    </header>
  );
};

export default Navbar;
