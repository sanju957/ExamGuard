import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, LogOut } from 'lucide-react';
import { useStudent } from '../context/StudentContext';

export const StudentLayout = () => {
  const { session, isInExam, leaveExam } = useStudent();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#F4F7FB' }}>
      <header
        style={{
          height: '56px',
          background: '#FFFFFF',
          borderBottom: '1px solid #E1E8F0',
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
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', textDecoration: 'none', minWidth: 0 }}>
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              background: '#3478B9',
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
              fontWeight: 600,
              fontSize: '0.96rem',
              color: '#1C2B40',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            ExamGuard
          </span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
          {isInExam && (
            <span
              className="hide-on-mobile"
              style={{ fontSize: '0.82rem', fontWeight: 500, color: '#68778A' }}
            >
              {session?.studentName}
            </span>
          )}

          {!isInExam ? (
            <Link
              to="/"
              className="touch-btn"
              style={{
                minHeight: '38px',
                padding: '0 0.75rem',
                border: '1px solid #E1E8F0',
                background: '#FFFFFF',
                color: '#1C2B40',
                textDecoration: 'none',
                fontSize: '0.82rem',
              }}
            >
              <ArrowLeft size={15} strokeWidth={1.85} />
              <span>Home</span>
            </Link>
          ) : (
            <button
              type="button"
              className="touch-btn"
              onClick={leaveExam}
              style={{
                minHeight: '38px',
                padding: '0 0.75rem',
                border: '1px solid #FECACA',
                background: '#FEF2F2',
                color: '#B91C1C',
                fontSize: '0.82rem',
              }}
            >
              <LogOut size={14} strokeWidth={1.85} />
              <span>Exit</span>
            </button>
          )}
        </div>
      </header>

      <main
        style={{
          flex: 1,
          padding: '1.25rem 0.75rem 2.5rem',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div style={{ width: '100%', maxWidth: '896px' }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default StudentLayout;
