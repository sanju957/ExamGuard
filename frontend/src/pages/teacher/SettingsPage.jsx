import React, { useState } from 'react';
import { User, ShieldCheck, Sliders, Bell, CheckCircle2, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PREFS_KEY = 'examguard_teacher_prefs';

const loadPrefs = () => {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    defaultTrack: 'engineering',
    defaultDuration: 30,
    defaultCount: 10,
    tabSwitchAlerts: true,
    copyPasteAlerts: true,
    toastNotifications: true,
  };
};

export const SettingsPage = () => {
  const { user, logout } = useAuth();
  const [prefs, setPrefs] = useState(loadPrefs);
  const [savedMsg, setSavedMsg] = useState('');

  const updatePref = (key, value) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setSavedMsg('Preferences saved');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  const cardStyle = {
    background: '#FFFFFF',
    border: '1px solid #E1E8F0',
    borderRadius: '12px',
    padding: '1.25rem',
    boxShadow: '0 1px 2px rgba(28, 43, 64, 0.04)',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  };

  const toggleRow = (label, desc, key) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        padding: '0.6rem 0',
        borderBottom: '1px solid #EDF2F7',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: '0.88rem', fontWeight: 500, color: '#1C2B40' }}>{label}</div>
        <div style={{ fontSize: '0.78rem', color: '#68778A' }}>{desc}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={Boolean(prefs[key])}
        onClick={() => updatePref(key, !prefs[key])}
        style={{
          width: '44px',
          height: '24px',
          borderRadius: '9999px',
          background: prefs[key] ? '#3478B9' : '#CBD5E1',
          position: 'relative',
          transition: 'background 0.15s ease',
          flexShrink: 0,
          cursor: 'pointer',
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: '3px',
            left: prefs[key] ? '23px' : '3px',
            width: '18px',
            height: '18px',
            borderRadius: '9999px',
            background: '#FFFFFF',
            transition: 'left 0.15s ease',
            boxShadow: '0 1px 2px rgba(0,0,0,0.18)',
          }}
        />
      </button>
    </div>
  );

  return (
    <div style={{ maxWidth: '768px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
            Settings
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#68778A', margin: '0.2rem 0 0' }}>
            Manage your profile, examination defaults, and monitoring preferences.
          </p>
        </div>

        {savedMsg && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: '#15803D',
              background: '#ECFDF5',
              border: '1px solid #BBF7D0',
              borderRadius: '9999px',
              padding: '0.25rem 0.7rem',
            }}
          >
            <CheckCircle2 size={14} strokeWidth={1.85} />
            {savedMsg}
          </span>
        )}
      </div>

      {/* Teacher Profile */}
      <section style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#EAF2FA', color: '#3478B9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <User size={17} strokeWidth={1.85} />
          </div>
          <h2 style={{ fontSize: '0.98rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
            Teacher Profile
          </h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
          <div>
            <label style={{ fontSize: '0.78rem', fontWeight: 500, color: '#68778A', display: 'block', marginBottom: '0.25rem' }}>
              Full Name
            </label>
            <input
              type="text"
              readOnly
              value={user?.name || 'Teacher'}
              className="form-control touch-input"
              style={{ background: '#F8FAFC', color: '#1C2B40' }}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', fontWeight: 500, color: '#68778A', display: 'block', marginBottom: '0.25rem' }}>
              Email Address
            </label>
            <input
              type="email"
              readOnly
              value={user?.email || '—'}
              className="form-control touch-input"
              style={{ background: '#F8FAFC', color: '#1C2B40' }}
            />
          </div>
        </div>
      </section>

      {/* Account Security */}
      <section style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#EAF2FA', color: '#3478B9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={17} strokeWidth={1.85} />
          </div>
          <h2 style={{ fontSize: '0.98rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
            Account Security
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 500, color: '#1C2B40' }}>Active Teacher Session</div>
            <div style={{ fontSize: '0.78rem', color: '#68778A' }}>
              Secured with JWT Bearer authentication. Sign out on shared devices.
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="touch-btn"
            style={{
              padding: '0 1rem',
              border: '1px solid #FECACA',
              background: '#FEF2F2',
              color: '#B91C1C',
              cursor: 'pointer',
            }}
          >
            <LogOut size={16} strokeWidth={1.85} />
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {/* Examination Preferences */}
      <section style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#EAF2FA', color: '#3478B9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Sliders size={17} strokeWidth={1.85} />
          </div>
          <h2 style={{ fontSize: '0.98rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
            Examination Preferences
          </h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
          <div>
            <label style={{ fontSize: '0.78rem', fontWeight: 500, color: '#68778A', display: 'block', marginBottom: '0.25rem' }}>
              Default Track
            </label>
            <select
              value={prefs.defaultTrack}
              onChange={(e) => updatePref('defaultTrack', e.target.value)}
              className="form-control touch-select"
            >
              <option value="engineering">Engineering (GATE)</option>
              <option value="govt">Govt Competitive (PYQs)</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', fontWeight: 500, color: '#68778A', display: 'block', marginBottom: '0.25rem' }}>
              Default Duration
            </label>
            <select
              value={prefs.defaultDuration}
              onChange={(e) => updatePref('defaultDuration', Number(e.target.value))}
              className="form-control touch-select"
            >
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={60}>60 minutes</option>
              <option value={90}>90 minutes</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', fontWeight: 500, color: '#68778A', display: 'block', marginBottom: '0.25rem' }}>
              Default Questions
            </label>
            <select
              value={prefs.defaultCount}
              onChange={(e) => updatePref('defaultCount', Number(e.target.value))}
              className="form-control touch-select"
            >
              <option value={10}>10 Questions</option>
              <option value={20}>20 Questions</option>
              <option value={30}>30 Questions</option>
              <option value={50}>50 Questions</option>
            </select>
          </div>
        </div>
      </section>

      {/* Monitoring & Notifications */}
      <section style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#EAF2FA', color: '#3478B9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Bell size={17} strokeWidth={1.85} />
          </div>
          <h2 style={{ fontSize: '0.98rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
            Monitoring &amp; Notifications
          </h2>
        </div>

        <div>
          {toggleRow('Tab-Switch Alerts', 'Flag students who switch tabs or minimize the exam window', 'tabSwitchAlerts')}
          {toggleRow('Copy / Paste Alerts', 'Log clipboard and restricted shortcut attempts in real time', 'copyPasteAlerts')}
          {toggleRow('Toast Notifications', 'Show non-blocking on-screen alerts during live supervision', 'toastNotifications')}
        </div>
      </section>
    </div>
  );
};

export default SettingsPage;
