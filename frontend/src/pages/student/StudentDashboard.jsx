import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, FileText, ArrowRight, CheckCircle2, AlertCircle, BookOpen } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStudent } from '../../context/StudentContext';
import examService from '../../services/examService';
import InstallAppButton from '../../components/common/InstallAppButton';
import Modal from '../../components/common/Modal';
import { formatISTDateTime, normalizeExamCode } from '../../utils/formatIST';

export const StudentDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { joinExam, session } = useStudent();

  const [availableExams, setAvailableExams] = useState([]);
  const [previousResults, setPreviousResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickCode, setQuickCode] = useState('');
  const [joiningId, setJoiningId] = useState('');
  const [joinError, setJoinError] = useState('');
  const [viewResultItem, setViewResultItem] = useState(null);

  const studentName = user?.name || session?.studentName || 'Student';
  const studentUsn = user?.usn || session?.studentIdentifier || '';

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [examsData, resultsData] = await Promise.all([
          examService.listAvailableExams().catch(() => []),
          studentUsn
            ? examService.listStudentResults({ usn: studentUsn }).catch(() => [])
            : Promise.resolve([]),
        ]);
        if (!active) return;
        setAvailableExams(Array.isArray(examsData) ? examsData : []);
        setPreviousResults(Array.isArray(resultsData) ? resultsData : []);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [studentUsn]);

  const handleStartExam = async ({ examCode, examId }) => {
    setJoinError('');
    if (!studentUsn) {
      navigate(`/student/join${examCode ? `?code=${encodeURIComponent(examCode)}` : ''}`);
      return;
    }
    setJoiningId(examId || examCode || 'quick');
    try {
      const deviceName =
        typeof navigator !== 'undefined'
          ? `${navigator.userAgent.includes('Chrome') ? 'Chrome' : 'Browser'} on ${navigator.platform || 'Device'}`
          : 'Student Device';
      const joined = await joinExam({
        studentName,
        studentIdentifier: studentUsn,
        deviceName,
        examCode: examCode || '',
        examId: examId || '',
      });
      navigate(`/student/exam/${joined.examId || examId}`);
    } catch (err) {
      setJoinError(err.problem?.detail || err.message || 'Unable to start this examination right now.');
    } finally {
      setJoiningId('');
    }
  };

  const handleQuickJoinSubmit = (e) => {
    e.preventDefault();
    const cleaned = normalizeExamCode(quickCode);
    if (cleaned.length !== 5) {
      setJoinError('Please enter a valid 5-letter uppercase exam code (A–Z only).');
      return;
    }
    handleStartExam({ examCode: cleaned });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Student Hall Pass Notice Board */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #CFE4FA',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(43, 140, 238, 0.06)',
        }}
      >
        <div
          className="exam-hall-strip"
          style={{
            padding: '0.85rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1D78D6', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
              Student Hall Pass
            </span>
          </div>
          <InstallAppButton compact />
        </div>

        <div style={{ padding: '1.15rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#1E293B', margin: 0 }}>
              Welcome, {studentName}
            </h1>
            {studentUsn && (
              <span
                style={{
                  display: 'inline-block',
                  marginTop: '0.3rem',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  color: '#1D78D6',
                  background: '#E6F2FE',
                  padding: '0.16rem 0.55rem',
                  borderRadius: '9999px',
                }}
              >
                USN: {studentUsn}
              </span>
            )}
          </div>

          <form
            onSubmit={handleQuickJoinSubmit}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.55rem',
              alignItems: 'center',
            }}
          >
            <input
              type="text"
              maxLength={5}
              value={quickCode}
              onChange={(e) => {
                setQuickCode(normalizeExamCode(e.target.value));
                if (joinError) setJoinError('');
              }}
              placeholder="Enter 5-Letter Hall Code"
              className="form-control touch-input"
              style={{
                flex: '1 1 200px',
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 700,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                textAlign: 'center',
                border: '1.5px dashed #2B8CEE',
                background: '#F4F9FF',
                color: '#1D78D6',
              }}
            />
            <button
              type="submit"
              disabled={Boolean(joiningId)}
              className="touch-btn"
              style={{ padding: '0 1.25rem', background: '#2B8CEE', color: '#FFFFFF', flexShrink: 0 }}
            >
              <span>{joiningId === 'quick' ? 'Entering...' : 'Enter Exam Hall'}</span>
              <ArrowRight size={15} />
            </button>
          </form>
        </div>
      </div>

      {joinError && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#B91C1C',
            fontSize: '0.85rem',
          }}
        >
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{joinError}</span>
        </div>
      )}

      {/* Available Examinations */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#2B8CEE', margin: 0 }}>
          Available Examinations
        </h2>

        {loading ? (
          <div style={{ background: '#FFFFFF', border: '1px solid #E6F2FE', borderRadius: '14px', padding: '2rem', textAlign: 'center', color: '#64748B', fontSize: '0.86rem' }}>
            Loading examinations...
          </div>
        ) : availableExams.length === 0 ? (
          <div style={{ background: '#FFFFFF', border: '1px solid #E6F2FE', borderRadius: '14px', padding: '2.25rem 1rem', textAlign: 'center', color: '#64748B' }}>
            <BookOpen size={34} color="#2B8CEE" style={{ opacity: 0.35, marginBottom: '0.5rem' }} />
            <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#1E293B' }}>
              No examinations available right now
            </div>
            <p style={{ fontSize: '0.82rem', margin: '0.2rem 0 0' }}>
              Enter your teacher&apos;s 5-letter code above when your exam begins.
            </p>
          </div>
        ) : (
          <div className="teacher-main-grid">
            {availableExams.map((exam) => {
              const id = exam.id || exam.exam_id;
              const matchedResult = previousResults.find((r) => r.exam_id === id);
              const isCompleted = Boolean(matchedResult);
              const isScheduled = exam.status === 'scheduled' && !isCompleted;
              const pillStyle = isCompleted
                ? { bg: '#ECFDF5', color: '#15803D', label: `Completed • ${matchedResult.correct_count}/${matchedResult.total_questions} (${matchedResult.score_percentage}%)` }
                : isScheduled
                ? { bg: '#FFFBEB', color: '#B45309', label: `Scheduled: ${formatISTDateTime(exam.scheduled_start)}` }
                : session?.examId === id
                ? { bg: '#FFFBEB', color: '#B45309', label: 'In Progress' }
                : { bg: '#E6F2FE', color: '#2B8CEE', label: 'Available' };

              return (
                <div
                  key={id}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #CFE4FA',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  {/* Classroom Subject Ribbon */}
                  <div
                    className="exam-hall-strip"
                    style={{
                      padding: '0.65rem 1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#1D78D6' }}>
                      {exam.subject || 'General'}
                    </span>
                    {exam.exam_code && (
                      <code style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.74rem', fontWeight: 700, color: '#2B8CEE', background: '#FFFFFF', padding: '0.1rem 0.45rem', borderRadius: '6px', border: '1px solid #CFE4FA' }}>
                        {exam.exam_code}
                      </code>
                    )}
                  </div>

                  <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1E293B', margin: 0 }}>
                        {exam.title}
                      </h3>
                      <span style={{ fontSize: '0.7rem', fontWeight: 600, padding: '0.14rem 0.5rem', borderRadius: '9999px', background: pillStyle.bg, color: pillStyle.color, flexShrink: 0 }}>
                        {pillStyle.label}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', fontSize: '0.78rem', color: '#64748B' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Clock size={13} color="#2B8CEE" /> {exam.duration} mins
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <FileText size={13} color="#2B8CEE" /> {exam.question_count} Questions
                      </span>
                    </div>

                    <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.78rem', color: '#64748B', lineHeight: 1.5 }}>
                      <li>Keep this window focused; tab switching is logged.</li>
                      <li>Copy, paste, and screenshots are restricted.</li>
                      <li>Enable camera when prompted for verification.</li>
                    </ul>
                  </div>

                  <div style={{ padding: '0 1rem 1rem' }}>

                  {isCompleted ? (
                    <button
                      type="button"
                      onClick={() => setViewResultItem(matchedResult)}
                      className="touch-btn"
                      style={{
                        width: '100%',
                        background: '#ECFDF5',
                        color: '#15803D',
                        border: '1px solid #BBF7D0',
                        cursor: 'pointer',
                      }}
                    >
                      View Result
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isScheduled || Boolean(joiningId)}
                      onClick={() => handleStartExam({ examCode: exam.exam_code, examId: id })}
                      className="touch-btn"
                      style={{
                        width: '100%',
                        background: isScheduled ? '#E2E8F0' : '#2B8CEE',
                        color: isScheduled ? '#64748B' : '#FFFFFF',
                        cursor: isScheduled ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {joiningId === id ? 'Starting...' : isScheduled ? 'Not Started Yet' : 'Start Examination'}
                    </button>
                  )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Previous Results */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#2B8CEE', margin: 0 }}>
          Previous Results
        </h2>

        {previousResults.length === 0 ? (
          <div style={{ background: '#FFFFFF', border: '1px solid #E6F2FE', borderRadius: '14px', padding: '1.75rem 1rem', textAlign: 'center', color: '#64748B', fontSize: '0.84rem' }}>
            <CheckCircle2 size={28} color="#2B8CEE" style={{ opacity: 0.3, marginBottom: '0.4rem' }} />
            <div>No completed examination results yet.</div>
          </div>
        ) : (
          <>
            <div className="desktop-table-wrap">
              <table className="clean-table">
                <thead>
                  <tr>
                    <th>Examination</th>
                    <th>Marks</th>
                    <th>Percentage</th>
                    <th>Status</th>
                    <th>Submitted (IST)</th>
                  </tr>
                </thead>
                <tbody>
                  {previousResults.map((r) => {
                    const passed = r.score_percentage >= 40;
                    return (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 600, color: '#1E293B' }}>{r.exam_title}</td>
                        <td style={{ fontWeight: 600, color: '#2B8CEE' }}>{r.correct_count} / {r.total_questions}</td>
                        <td style={{ fontWeight: 600, color: '#1E293B' }}>{r.score_percentage}%</td>
                        <td>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              padding: '0.15rem 0.55rem',
                              borderRadius: '9999px',
                              background: passed ? '#ECFDF5' : '#FEF2F2',
                              color: passed ? '#15803D' : '#B91C1C',
                            }}
                          >
                            {passed ? 'Pass' : 'Fail'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.78rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                          {formatISTDateTime(r.submitted_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mobile-cards-wrap">
              {previousResults.map((r) => {
                const passed = r.score_percentage >= 40;
                return (
                  <div
                    key={r.id}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #E6F2FE',
                      borderRadius: '12px',
                      padding: '0.9rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1E293B' }}>{r.exam_title}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{formatISTDateTime(r.submitted_at)}</div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#2B8CEE' }}>{r.correct_count}/{r.total_questions}</div>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          padding: '0.1rem 0.45rem',
                          borderRadius: '9999px',
                          background: passed ? '#ECFDF5' : '#FEF2F2',
                          color: passed ? '#15803D' : '#B91C1C',
                        }}
                      >
                        {passed ? 'Pass' : 'Fail'} ({r.score_percentage}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <Modal
        isOpen={Boolean(viewResultItem)}
        onClose={() => setViewResultItem(null)}
        title="Examination Result"
        maxWidth="460px"
      >
        {viewResultItem && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.88rem' }}>
            <div style={{ fontWeight: 700, fontSize: '1.02rem', color: '#2B8CEE' }}>{viewResultItem.exam_title}</div>
            <div className="overview-kpi-grid">
              <div style={{ background: '#F4F9FF', border: '1px solid #E6F2FE', borderRadius: '8px', padding: '0.65rem', textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: '#64748B' }}>Score</div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#2B8CEE' }}>
                  {viewResultItem.correct_count}/{viewResultItem.total_questions}
                </div>
              </div>
              <div style={{ background: '#F4F9FF', border: '1px solid #E6F2FE', borderRadius: '8px', padding: '0.65rem', textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: '#64748B' }}>Percentage</div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem', color: viewResultItem.score_percentage >= 40 ? '#15803D' : '#B91C1C' }}>
                  {viewResultItem.score_percentage}%
                </div>
              </div>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
              Submitted: {formatISTDateTime(viewResultItem.submitted_at)}
            </div>
            <button
              type="button"
              onClick={() => setViewResultItem(null)}
              className="touch-btn"
              style={{ width: '100%', background: '#2B8CEE', color: '#FFFFFF' }}
            >
              Close
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StudentDashboard;
