import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import InstallAppButton from '../components/common/InstallAppButton';
import Modal from '../components/common/Modal';

export const UnifiedLoginPage = () => {
  const navigate = useNavigate();
  const { login, register, isAuthenticated, user } = useAuth();

  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    usn: '',
    role: 'student',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [wakingUp, setWakingUp] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const controllerRef = useRef(null);

  // If already signed in, route by role
  useEffect(() => {
    if (isAuthenticated && user) {
      const r = (user.role || '').toLowerCase();
      if (r === 'student') {
        navigate('/student/dashboard', { replace: true });
      } else {
        navigate('/teacher/dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    return () => {
      if (controllerRef.current) controllerRef.current.abort();
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'usn' ? value.toUpperCase() : value,
    }));
    if (errorMsg) setErrorMsg('');
  };

  const redirectByRole = (profile) => {
    const r = (profile?.role || '').toLowerCase();
    if (r === 'student') {
      navigate('/student/dashboard', { replace: true });
    } else {
      navigate('/teacher/dashboard', { replace: true });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    setWakingUp(false);

    const controller = new AbortController();
    controllerRef.current = controller;
    let timedOut = false;

    const wakeTimer = setTimeout(() => setWakingUp(true), 4000);
    const timeoutTimer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 45000);

    const options = { signal: controller.signal };

    try {
      if (isRegister) {
        if (!formData.name.trim()) {
          throw new Error('Please enter your full name.');
        }
        await register(
          {
            name: formData.name.trim(),
            email: formData.email.trim(),
            password: formData.password,
            role: formData.role,
            usn: formData.role === 'student' && formData.usn.trim() ? formData.usn.trim() : undefined,
          },
          options
        );
        setSuccessMsg('Account created! Signing you in...');
        const res = await login(
          { email: formData.email.trim(), password: formData.password },
          options
        );
        redirectByRole(res.profile);
      } else {
        const res = await login(
          { email: formData.email.trim(), password: formData.password },
          options
        );
        redirectByRole(res.profile);
      }
    } catch (err) {
      if (timedOut || err.isTimeout || err.name === 'AbortError') {
        setErrorMsg('Unable to reach server or invalid credentials. Please try again.');
      } else {
        setErrorMsg(
          err.problem?.detail ||
            err.data?.detail ||
            err.message ||
            'Invalid email/username or password.'
        );
      }
    } finally {
      clearTimeout(wakeTimer);
      clearTimeout(timeoutTimer);
      if (controllerRef.current === controller) controllerRef.current = null;
      setLoading(false);
      setWakingUp(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#F4F9FF',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem 1rem',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '448px',
          background: '#FFFFFF',
          border: '1px solid #E6F2FE',
          borderRadius: '16px',
          padding: '1.75rem 1.5rem',
          boxShadow: '0 2px 10px rgba(43, 140, 238, 0.06)',
        }}
      >
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: '#2B8CEE',
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '0.85rem',
            }}
          >
            <ShieldCheck size={26} strokeWidth={1.9} />
          </div>

          <h1 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#1E293B', margin: 0 }}>
            {isRegister ? 'Create your ExamGuard account' : 'Welcome to ExamGuard'}
          </h1>
          <p style={{ fontSize: '0.86rem', color: '#64748B', margin: '0.35rem 0 0', lineHeight: 1.45 }}>
            {isRegister
              ? 'Register to access your examinations or teaching console.'
              : 'Secure examination management and live candidate monitoring.'}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '0.75rem' }}>
            <InstallAppButton compact />
          </div>
        </div>

        {/* Status Messages */}
        {errorMsg && (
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
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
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
            <CheckCircle2 size={16} />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Unified Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          {isRegister && (
            <>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="reg_name" style={{ color: '#1E293B' }}>
                  Full Name
                </label>
                <input
                  id="reg_name"
                  name="name"
                  type="text"
                  required
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={handleChange}
                  className="form-control touch-input"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="reg_role" style={{ color: '#1E293B' }}>
                  Account Type
                </label>
                <select
                  id="reg_role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="form-control touch-select"
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher / Instructor</option>
                </select>
              </div>

              {formData.role === 'student' && (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="reg_usn" style={{ color: '#1E293B' }}>
                    USN / Roll Number
                  </label>
                  <input
                    id="reg_usn"
                    name="usn"
                    type="text"
                    required
                    placeholder="e.g. 2026CS042"
                    value={formData.usn}
                    onChange={handleChange}
                    className="form-control touch-input"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  />
                </div>
              )}
            </>
          )}

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="login_email" style={{ color: '#1E293B' }}>
              {isRegister ? 'Email Address' : 'Username or Email'}
            </label>
            <input
              id="login_email"
              name="email"
              type={isRegister ? 'email' : 'text'}
              required
              autoComplete="username"
              placeholder={isRegister ? 'name@institution.edu' : 'Email or USN'}
              value={formData.email}
              onChange={handleChange}
              className="form-control touch-input"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
              <label className="form-label" htmlFor="login_password" style={{ color: '#1E293B', marginBottom: 0 }}>
                Password
              </label>
              {!isRegister && (
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  style={{ fontSize: '0.78rem', fontWeight: 500, color: '#1D78D6', cursor: 'pointer' }}
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div style={{ position: 'relative' }}>
              <input
                id="login_password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={isRegister ? 6 : 1}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                placeholder="••••••••••••"
                value={formData.password}
                onChange={handleChange}
                className="form-control touch-input"
                style={{ paddingRight: '2.75rem' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '6px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '36px',
                  height: '36px',
                  borderRadius: '6px',
                  color: '#64748B',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              minHeight: '46px',
              borderRadius: '8px',
              background: '#2B8CEE',
              color: '#FFFFFF',
              fontSize: '0.92rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              marginTop: '0.2rem',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.8 : 1,
              transition: 'background 0.15s ease',
            }}
          >
            {loading
              ? wakingUp
                ? 'Waking cloud server (~45s)...'
                : 'Signing in...'
              : isRegister
              ? 'Create Account'
              : 'Sign In'}
          </button>
        </form>

        {/* Secondary Toggle Link */}
        <div style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: '0.84rem', color: '#64748B' }}>
          {isRegister ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(false);
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                style={{ color: '#1D78D6', fontWeight: 600, cursor: 'pointer' }}
              >
                Sign In
              </button>
            </>
          ) : (
            <>
              New user?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(true);
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                style={{ color: '#1D78D6', fontWeight: 600, cursor: 'pointer' }}
              >
                Create an account
              </button>
            </>
          )}
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Password Recovery"
        maxWidth="420px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.88rem', color: '#1E293B' }}>
          <p style={{ margin: 0, color: '#64748B', lineHeight: 1.5 }}>
            For examination security, password resets are handled by your institution administrator or instructor. Contact your department coordinator to verify your identity and reset access.
          </p>
          <button
            type="button"
            onClick={() => setForgotOpen(false)}
            className="touch-btn"
            style={{ width: '100%', background: '#2B8CEE', color: '#FFFFFF' }}
          >
            Back to Sign In
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default UnifiedLoginPage;
