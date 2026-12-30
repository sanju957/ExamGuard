import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';
import { useStudent } from '../../context/StudentContext';
import InstallAppButton from '../../components/common/InstallAppButton';
import { normalizeExamCode } from '../../utils/formatIST';

export const StudentJoinPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { joinExam, isSubmitting, error, clearError } = useStudent();

  const initialCode = normalizeExamCode(searchParams.get('code') || searchParams.get('exam_code') || '');
  const initialExamId = searchParams.get('exam_id') || '';

  const defaultDevice =
    typeof navigator !== 'undefined'
      ? `${navigator.userAgent.includes('Chrome') ? 'Chrome' : 'Browser'} on ${navigator.platform || 'Device'}`
      : 'Student Workstation';

  const [formData, setFormData] = useState({
    studentName: '',
    studentIdentifier: '',
    deviceName: defaultDevice,
    examCode: initialCode,
    examId: initialExamId,
  });

  const [localError, setLocalError] = useState('');
  const [showIdInput, setShowIdInput] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const formattedValue = name === 'examCode' ? normalizeExamCode(value) : value;
    setFormData((prev) => ({ ...prev, [name]: formattedValue }));
    if (localError) setLocalError('');
    clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    const hasCode = formData.examCode.trim().length > 0;
    const hasId = formData.examId.trim().length > 0;

    if (!formData.studentName.trim() || !formData.studentIdentifier.trim() || (!hasCode && !hasId)) {
      setLocalError('Please complete all required fields, including the 5-letter Exam Code.');
      return;
    }

    try {
      await joinExam({
        studentName: formData.studentName.trim(),
        studentIdentifier: formData.studentIdentifier.trim(),
        deviceName: formData.deviceName.trim() || defaultDevice,
        examCode: formData.examCode,
        examId: formData.examId,
      });

      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setLocalError(err.problem?.detail || err.message || 'Failed to join examination. Verify your Exam Code.');
    }
  };

  return (
    <div style={{ maxWidth: '448px', margin: '1rem auto 0', width: '100%' }}>
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E1E8F0',
          borderRadius: '12px',
          padding: '1.5rem',
          boxShadow: '0 1px 2px rgba(28, 43, 64, 0.04)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              background: '#EAF2FA',
              color: '#3478B9',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '0.6rem',
            }}
          >
            <ShieldCheck size={22} strokeWidth={1.85} />
          </div>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
            Join Examination
          </h1>
          <p style={{ color: '#68778A', fontSize: '0.84rem', marginTop: '0.25rem', marginBottom: 0 }}>
            Enter your 5-letter code shared by your teacher.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '0.65rem' }}>
            <InstallAppButton compact />
          </div>
        </div>

        {(localError || error) && (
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
            <span>{localError || error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label
              className="form-label"
              htmlFor="examCode"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#1C2B40' }}
            >
              <span>5-Letter Exam Code</span>
              <button
                type="button"
                onClick={() => setShowIdInput((prev) => !prev)}
                style={{ fontSize: '0.74rem', color: '#3478B9', textDecoration: 'underline', cursor: 'pointer' }}
              >
                {showIdInput ? 'Hide ID' : 'Use Exam ID'}
              </button>
            </label>
            <input
              id="examCode"
              name="examCode"
              type="text"
              maxLength={5}
              required={!formData.examId}
              placeholder="e.g. VTMQX"
              value={formData.examCode}
              onChange={handleChange}
              className="form-control touch-input"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '1.15rem',
                fontWeight: 700,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                textAlign: 'center',
                background: '#F4F7FB',
                color: '#1C2B40',
              }}
            />
          </div>

          {showIdInput && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="examId" style={{ fontSize: '0.78rem', color: '#68778A' }}>
                Fallback 24-char Exam ID
              </label>
              <input
                id="examId"
                name="examId"
                type="text"
                placeholder="Paste Exam ID"
                value={formData.examId}
                onChange={handleChange}
                className="form-control touch-input"
                style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.82rem' }}
              />
            </div>
          )}

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="studentName" style={{ color: '#1C2B40' }}>
              Full Name
            </label>
            <input
              id="studentName"
              name="studentName"
              type="text"
              required
              placeholder="e.g. Aarav Sharma"
              value={formData.studentName}
              onChange={handleChange}
              className="form-control touch-input"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="studentIdentifier" style={{ color: '#1C2B40' }}>
              Roll Number / USN
            </label>
            <input
              id="studentIdentifier"
              name="studentIdentifier"
              type="text"
              required
              placeholder="e.g. 2026CS042"
              value={formData.studentIdentifier}
              onChange={handleChange}
              className="form-control touch-input"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="deviceName" style={{ color: '#1C2B40' }}>
              Device Name
            </label>
            <input
              id="deviceName"
              name="deviceName"
              type="text"
              required
              value={formData.deviceName}
              onChange={handleChange}
              className="form-control touch-input"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="touch-btn"
            style={{
              width: '100%',
              background: '#3478B9',
              color: '#FFFFFF',
              marginTop: '0.25rem',
            }}
          >
            {isSubmitting ? (
              <span>Connecting...</span>
            ) : (
              <>
                <span>Enter Examination</span>
                <ArrowRight size={16} strokeWidth={1.85} />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default StudentJoinPage;
