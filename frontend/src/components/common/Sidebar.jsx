import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Users,
  AlertTriangle,
  BarChart2,
  Settings,
  ShieldCheck,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', path: '/teacher/dashboard', icon: LayoutDashboard },
  { label: 'Examinations', path: '/teacher/exams', icon: BookOpen },
  { label: 'Candidate Monitoring', path: '/teacher/monitoring', icon: Users },
  { label: 'Alerts', path: '/teacher/alerts', icon: AlertTriangle },
  { label: 'Results', path: '/teacher/reports', icon: BarChart2 },
  { label: 'Settings', path: '/teacher/settings', icon: Settings },
];

export const Sidebar = ({
  mobileOpen = false,
  onCloseMobile,
  collapsed = false,
  onToggleCollapse,
}) => {
  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}
        style={{
          width: collapsed ? '72px' : '240px',
          minWidth: collapsed ? '72px' : '240px',
          background: '#FFFFFF',
          borderRight: '1px solid #DCEBFF',
          padding: collapsed ? '1rem 0.5rem' : '1rem 0.75rem',
          transition: 'width 0.18s ease, min-width 0.18s ease, transform 0.22s ease',
        }}
      >
        {/* Brand */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            padding: collapsed ? '0 0 0.85rem' : '0 0.5rem 0.85rem',
            borderBottom: '1px solid #DCEBFF',
            marginBottom: '0.85rem',
            minHeight: '44px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: '#0B3268',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ShieldCheck size={18} strokeWidth={1.9} />
            </div>
            {!collapsed && (
              <span style={{ fontWeight: 700, fontSize: '1.02rem', color: '#0B3268', whiteSpace: 'nowrap' }}>
                ExamGuard
              </span>
            )}
          </div>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              border: '1px solid #DCEBFF',
              background: '#F2F7FF',
              color: '#0B3268',
            }}
          >
            <X size={17} strokeWidth={1.9} />
          </button>
        </div>

        {/* Links */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', flex: 1 }}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                title={collapsed ? item.label : undefined}
                onClick={() => onCloseMobile?.()}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  gap: '0.65rem',
                  minHeight: '44px',
                  padding: collapsed ? '0' : '0.5rem 0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  fontWeight: isActive ? 600 : 500,
                  background: isActive ? '#0B3268' : 'transparent',
                  color: isActive ? '#FFFFFF' : '#17243A',
                  textDecoration: 'none',
                  transition: 'background 0.15s ease, color 0.15s ease',
                  whiteSpace: 'nowrap',
                })}
              >
                <Icon size={18} strokeWidth={1.85} style={{ flexShrink: 0 }} />
                {!collapsed && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Desktop Collapse */}
        <div className="hide-on-mobile" style={{ marginTop: 'auto', paddingTop: '0.75rem', borderTop: '1px solid #DCEBFF' }}>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{
              width: '100%',
              minHeight: '40px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              gap: '0.6rem',
              padding: collapsed ? '0' : '0 0.7rem',
              fontSize: '0.82rem',
              fontWeight: 500,
              color: '#64748B',
              cursor: 'pointer',
            }}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <>
                <PanelLeftClose size={18} />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
