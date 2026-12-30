import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ShieldCheck, AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import InstallAppButton from '../../components/common/InstallAppButton';

export const TeacherLoginPage = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'teacher',
  });
  const [loading, setLoading] = useState(false);
  const [wakingUp, setWakingUp] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const activeControllerRef = useRef(null);
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/teacher/dashboard';

  useEffect(() => {
    return () => {
      if (activeControllerRef.current) {
        activeControllerRef.current.abort();
      }
    };
  }, []);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (errorMessage) setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);
    setWakingUp(false);

    const controller = new AbortController();
    activeControllerRef.current = controller;
    let didTimeout = false;

    const wakeTimer = setTimeout(() => {
      setWakingUp(true);
    }, 4000);

    const timeoutTimer = setTimeout(() => {
      didTimeout = true;
      controller.abort();
    }, 45000);

    const requestOptions = { signal: controller.signal };

    try {
      if (isRegister) {
        if (!formData.name.trim()) {
          throw new Error('Please enter your full name');
        }
        await register(
          {
            name: formData.name.trim(),
            email: formData.email.trim(),
            password: formData.password,
            role: 'teacher',
          },
          requestOptions
        );
        setSuccessMessage('Account created! Signing you in...');
        await login(
          {
            email: formData.email.trim(),
            password: formData.password,
          },
          requestOptions
        );
        navigate(from, { replace: true });
      } else {
        await login(
          {
            email: formData.email.trim(),
            password: formData.password,
          },
          requestOptions
        );
        navigate(from, { replace: true });
      }
    } catch (err) {
      if (didTimeout || err.isTimeout || err.name === 'AbortError') {
        setErrorMessage('Unable to reach server or invalid credentials. Please try again.');
      } else {
        setErrorMessage(
          err.problem?.detail ||
            err.data?.detail ||
            err.message ||
            'Unable to reach server or invalid credentials. Please try again.'
        );
      }
    } finally {
      clearTimeout(wakeTimer);
      clearTimeout(timeoutTimer);
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null;
      }
      setLoading(false);
      setWakingUp(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#F4F7FB',
        padding: '1.5rem 1rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '448px',
          background: '#FFFFFF',
          border: '1px solid #E1E8F0',
          borderRadius: '12px',
          padding: '1.5rem',
          boxShadow: '0 1px 2px rgba(28, 43, 64, 0.04)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              textDecoration: 'none',
            }}
          >
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                background: '#3478B9',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldCheck size={19} strokeWidth={1.9} />
            </div>
            <span style={{ fontSize: '1.15rem', fontWeight: 700, color: '#1C2B40' }}>
              ExamGuard
            </span>
          </Link>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '0.6rem' }}>
            <InstallAppButton compact />
          </div>
        </div>

        {/* Tab Switch */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.3rem',
            padding: '0.25rem',
            borderRadius: '8px',
            background: '#F4F7FB',
            border: '1px solid #E1E8F0',
            marginBottom: '1.25rem',
          }}
        >
          {[
            { id: false, label: 'Teacher Sign In' },
            { id: true, label: 'Create Account' },
          ].map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => {
                setIsRegister(tab.id);
                setErrorMessage('');
              }}
              style={{
                minHeight: '38px',
                borderRadius: '6px',
                fontSize: '0.84rem',
                fontWeight: 600,
                background: isRegister === tab.id ? '#FFFFFF' : 'transparent',
                color: isRegister === tab.id ? '#3478B9' : '#68778A',
                boxShadow: isRegister === tab.id ? '0 1px 2px rgba(28, 43, 64, 0.06)' : 'none',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {errorMessage && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.55rem',
              padding: '0.7rem 0.85rem',
              borderRadius: '8px',
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              color: '#B91C1C',
              fontSize: '0.84rem',
              marginBottom: '1rem',
            }}
          >
            <AlertCircle size={16} strokeWidth={1.85} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.55rem',
              padding: '0.7rem 0.85rem',
              borderRadius: '8px',
              background: '#ECFDF5',
              border: '1px solid #BBF7D0',
              color: '#15803D',
              fontSize: '0.84rem',
              marginBottom: '1rem',
            }}
          >
            <CheckCircle2 size={16} strokeWidth={1.85} />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {isRegister && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="name" style={{ color: '#1C2B40' }}>
                Full Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                placeholder="Prof. Jane Doe"
                value={formData.name}
                onChange={handleChange}
                className="form-control touch-input"
              />
            </div>
          )}

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="email" style={{ color: '#1C2B40' }}>
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder="teacher@university.edu"
              value={formData.email}
              onChange={handleChange}
              className="form-control touch-input"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="password" style={{ color: '#1C2B40' }}>
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              placeholder="••••••••••••"
              value={formData.password}
              onChange={handleChange}
              className="form-control touch-input"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="touch-btn"
            style={{
              width: '100%',
              background: '#3478B9',
              color: '#FFFFFF',
              marginTop: '0.25rem',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.8 : 1,
            }}
          >
            {loading ? (
              <span>{wakingUp ? 'Waking cloud server (~45s)...' : 'Processing...'}</span>
            ) : (
              <>
                <span>{isRegister ? 'Create Account' : 'Sign In'}</span>
                <ArrowRight size={16} strokeWidth={1.85} />
              </>
            )}
          </button>
        </form>

        <div style={{ marginTop: '1.1rem', textAlign: 'center', fontSize: '0.84rem', color: '#68778A' }}>
          <Link to="/student/join" style={{ color: '#3478B9', fontWeight: 500, textDecoration: 'none' }}>
            Join as a Student &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
};

export default TeacherLoginPage;
