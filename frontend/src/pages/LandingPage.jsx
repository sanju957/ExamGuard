import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, FileText, Video, BarChart2, ArrowRight } from 'lucide-react';
import InstallAppButton from '../components/common/InstallAppButton';

export const LandingPage = () => {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#F4F7FB', color: '#1C2B40' }}>
      {/* Compact Top Bar */}
      <header
        style={{
          height: '56px',
          background: '#FFFFFF',
          borderBottom: '1px solid #E1E8F0',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}
      >
        <div
          style={{
            maxWidth: '1152px',
            height: '100%',
            margin: '0 auto',
            padding: '0 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: '#3478B9',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ShieldCheck size={18} strokeWidth={1.9} />
            </div>
            <span style={{ fontWeight: 700, fontSize: '1rem', color: '#1C2B40' }}>ExamGuard</span>
          </Link>

          <InstallAppButton compact />
        </div>
      </header>

      {/* Main Content */}
      <main
        style={{
          flex: 1,
          width: '100%',
          maxWidth: '1040px',
          margin: '0 auto',
          padding: '2.25rem 1rem 3rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '2.25rem',
          justifyContent: 'center',
        }}
      >
        {/* Focused Hero */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '2rem',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h1
              style={{
                fontSize: 'clamp(1.6rem, 3.2vw, 2.25rem)',
                fontWeight: 600,
                color: '#1C2B40',
                lineHeight: 1.2,
                letterSpacing: '-0.02em',
                margin: 0,
              }}
            >
              Examinations Made Simple.
            </h1>

            <p style={{ fontSize: '0.96rem', color: '#68778A', lineHeight: 1.55, margin: 0, maxWidth: '460px' }}>
              Conduct secure examinations, monitor students and manage results in one place.
            </p>

            <div
              className="landing-cta-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: '0.75rem',
                maxWidth: '420px',
                marginTop: '0.35rem',
              }}
            >
              <Link
                to="/teacher/login"
                style={{
                  minHeight: '44px',
                  padding: '0 1rem',
                  borderRadius: '8px',
                  background: '#3478B9',
                  color: '#FFFFFF',
                  fontSize: '0.88rem',
                  fontWeight: 500,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                <span>Teacher Login</span>
                <ArrowRight size={16} strokeWidth={1.85} />
              </Link>

              <Link
                to="/student/join"
                style={{
                  minHeight: '44px',
                  padding: '0 1rem',
                  borderRadius: '8px',
                  background: '#FFFFFF',
                  color: '#1C2B40',
                  border: '1px solid #E1E8F0',
                  fontSize: '0.88rem',
                  fontWeight: 500,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                <span>Join Examination</span>
              </Link>
            </div>
          </div>

          {/* Subtle Custom SVG Illustration */}
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <svg
              viewBox="0 0 320 220"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              style={{ width: '100%', maxWidth: '320px', height: 'auto' }}
            >
              <rect x="20" y="18" width="280" height="184" rx="16" fill="#FFFFFF" stroke="#E1E8F0" strokeWidth="1.5" />
              <rect x="20" y="18" width="280" height="36" rx="16" fill="#EAF2FA" />
              <rect x="20" y="38" width="280" height="16" fill="#EAF2FA" />
              <circle cx="42" cy="36" r="5" fill="#C9DDF1" />
              <circle cx="58" cy="36" r="5" fill="#C9DDF1" />
              <rect x="78" y="31" width="90" height="10" rx="5" fill="#FFFFFF" />
              <rect x="40" y="72" width="144" height="12" rx="6" fill="#1C2B40" fillOpacity="0.14" />
              <rect x="40" y="96" width="130" height="8" rx="4" fill="#68778A" fillOpacity="0.22" />
              <rect x="40" y="114" width="110" height="8" rx="4" fill="#68778A" fillOpacity="0.18" />
              <rect x="40" y="138" width="144" height="18" rx="6" fill="#F4F7FB" stroke="#E1E8F0" />
              <rect x="40" y="164" width="144" height="18" rx="6" fill="#EAF2FA" stroke="#C9DDF1" />
              <rect x="202" y="72" width="78" height="110" rx="12" fill="#EAF2FA" stroke="#C9DDF1" />
              <path d="M241 96L219 105V123C219 138 228.5 151.5 241 156C253.5 151.5 263 138 263 123V105L241 96Z" fill="#3478B9" />
              <path d="M233 124L238.5 129.5L250 118" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </section>

        {/* Three Compact Feature Highlight Cards */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '0.75rem',
          }}
        >
          {[
            {
              icon: FileText,
              title: 'Create Examinations',
              desc: 'GATE & Govt PYQs or custom papers with up to 50 questions.',
            },
            {
              icon: Video,
              title: 'Live Monitoring',
              desc: 'Real-time camera, screen & focus telemetry in IST.',
            },
            {
              icon: BarChart2,
              title: 'Instant Results',
              desc: 'Automated grading & exportable CSV or print reports.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E1E8F0',
                  borderRadius: '12px',
                  padding: '1.1rem',
                  boxShadow: '0 1px 2px rgba(28, 43, 64, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                }}
              >
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '8px',
                    background: '#EAF2FA',
                    color: '#3478B9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={18} strokeWidth={1.85} />
                </div>
                <h2 style={{ fontSize: '0.94rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
                  {item.title}
                </h2>
                <p style={{ fontSize: '0.82rem', color: '#68778A', margin: 0, lineHeight: 1.45 }}>
                  {item.desc}
                </p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
};

export default LandingPage;
