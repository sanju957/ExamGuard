import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Radio,
  Users,
  CheckCircle2,
  Activity,
  Plus,
  Copy,
  Check,
  ArrowRight,
  Download,
  ClipboardList,
  Square,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import examService from '../../services/examService';
import alertService from '../../services/alertService';
import ExamBuilderModal from '../../components/teacher/ExamBuilderModal';
import { formatISTDateTime, formatISTTime } from '../../utils/formatIST';

const toTitleCase = (name) =>
  String(name || 'Teacher')
    .trim()
    .split(/\s+/)
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ''))
    .join(' ');

export const TeacherDashboard = () => {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [recentResults, setRecentResults] = useState([]);
  const [recentEventsCount, setRecentEventsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');
  const [endingExam, setEndingExam] = useState(false);

  const handleEndExam = async (examId) => {
    if (!examId) return;
    setEndingExam(true);
    try {
      await examService.updateExamStatus(examId, 'completed');
      await loadData();
    } catch {
      // keep existing UI state on error
    } finally {
      setEndingExam(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [examsRes, alertsRes] = await Promise.all([
        examService.listExams(0, 100).catch(() => []),
        alertService.listAlerts({ skip: 0, limit: 100 }).catch(() => []),
      ]);
      const examsList = Array.isArray(examsRes) ? examsRes : [];
      const alertsList = Array.isArray(alertsRes) ? alertsRes : [];
      setExams(examsList);
      setAlerts(alertsList);

      const sampleExams = examsList.slice(0, 5);
      if (sampleExams.length > 0) {
        const studentLists = await Promise.all(
          sampleExams.map((e) =>
            examService
              .listExamStudents(e.id || e._id)
              .then((list) =>
                (Array.isArray(list) ? list : []).map((s) => ({ ...s, examTitle: e.title }))
              )
              .catch(() => [])
          )
        );
        setCandidates(studentLists.flat());

        const firstId = sampleExams[0].id || sampleExams[0]._id;
        const [evRes, resData] = await Promise.all([
          examService.listExamEvents(firstId, 0, 50).catch(() => []),
          examService.getExamResults(firstId).catch(() => null),
        ]);
        setRecentEventsCount(Array.isArray(evRes) ? evRes.length : 0);
        setRecentResults(Array.isArray(resData?.results) ? resData.results : []);
      } else {
        setCandidates([]);
        setRecentEventsCount(0);
        setRecentResults([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCopyCode = (code) => {
    if (!code) return;
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 1800);
  };

  const activeExams = exams.filter((e) => e.status === 'active');
  const featuredExam = activeExams[0] || exams.find((e) => e.status === 'scheduled') || null;
  const completedCandidates = candidates.filter((c) => c.exam_status === 'completed').length;
  const writingCandidates = candidates.filter((c) => (c.exam_status || 'writing') === 'writing').length;
  const totalForBar = writingCandidates + completedCandidates;
  const writingPct = totalForBar > 0 ? Math.round((writingCandidates / totalForBar) * 100) : 0;
  const completedPct = totalForBar > 0 ? 100 - writingPct : 0;

  const summaryCards = [
    { label: 'Active Examinations', value: activeExams.length, icon: Radio },
    { label: 'Total Candidates', value: candidates.length, icon: Users },
    { label: 'Completed Submissions', value: completedCandidates, icon: CheckCircle2, tone: 'success' },
    { label: 'Recent Activity', value: recentEventsCount, icon: Activity },
  ];

  const sectionCardStyle = {
    background: '#FFFFFF',
    border: '1px solid #CFE4FA',
    borderRadius: '14px',
    padding: '1.1rem',
    boxShadow: '0 1px 2px rgba(43, 140, 238, 0.05)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
    minWidth: 0,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', overflowX: 'hidden', width: '100%' }}>
      {/* Greeting & Create Examination CTA */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.85rem',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1E293B', margin: 0, lineHeight: 1.25 }}>
            Welcome back, {toTitleCase(user?.name)}
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#64748B', margin: '0.25rem 0 0' }}>
            Classroom Exam Hall overview and live candidate progress.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsBuilderOpen(true)}
          style={{
            background: '#2B8CEE',
            color: '#FFFFFF',
            fontWeight: 500,
            fontSize: '0.9rem',
            minHeight: '44px',
            padding: '0 1.25rem',
            borderRadius: '12px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <Plus size={17} strokeWidth={2} />
          <span>Create Examination</span>
        </button>
      </div>

      {/* 4 Compact Summary Cards (2x2 mobile, 4-col desktop — No Online/Offline cards) */}
      <div className="overview-kpi-grid">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isSuccess = card.tone === 'success';
          return (
            <div
              key={card.label}
              style={{
                background: '#FFFFFF',
                border: '1px solid #CFE4FA',
                borderRadius: '16px',
                padding: '1rem',
                boxShadow: '0 1px 2px rgba(43, 140, 238, 0.04)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem',
              }}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: isSuccess ? '#ECFDF5' : '#E6F2FE',
                  color: isSuccess ? '#15803D' : '#2B8CEE',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={20} strokeWidth={1.9} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#1E293B', lineHeight: 1.1 }}>
                  {loading ? '—' : card.value}
                </div>
                <div style={{ fontSize: '0.76rem', fontWeight: 500, color: '#64748B', marginTop: '0.2rem', lineHeight: 1.3 }}>
                  {card.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Featured Classroom "Exam Hall Notice Board" Card */}
      <section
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <div
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                background: '#FFFFFF',
                border: '1px solid #CFE4FA',
                color: '#2B8CEE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ClipboardList size={17} strokeWidth={1.9} />
            </div>
            <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#1E293B' }}>
              Exam Hall Notice Board
            </span>
          </div>

          {featuredExam && (
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 500,
                padding: '0.25rem 0.65rem',
                borderRadius: '9999px',
                background: featuredExam.status === 'active' ? '#ECFDF5' : '#E0F2FE',
                color: featuredExam.status === 'active' ? '#15803D' : '#0369A1',
                border: `1px solid ${featuredExam.status === 'active' ? '#BBF7D0' : '#CFE4FA'}`,
              }}
            >
              {featuredExam.status === 'active' ? 'Hall Open' : 'Scheduled'}
            </span>
          )}
        </div>

        <div style={{ padding: '1rem' }}>
          {!featuredExam ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '0.75rem',
                padding: '0.9rem 0.25rem',
              }}
            >
              <p style={{ margin: 0, fontSize: '0.92rem', color: '#64748B', maxWidth: '460px' }}>
                Exam Hall is Ready — Create an examination to generate your 5-letter Hall Code.
              </p>
              <button
                type="button"
                onClick={() => setIsBuilderOpen(true)}
                style={{
                  background: '#2B8CEE',
                  color: '#FFFFFF',
                  minHeight: '44px',
                  padding: '0 1.25rem',
                  borderRadius: '12px',
                  fontSize: '0.88rem',
                  fontWeight: 500,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  cursor: 'pointer',
                }}
              >
                <Plus size={16} />
                <span>Create Examination</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              <div>
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    color: '#1D78D6',
                    background: '#E6F2FE',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '12px',
                    marginBottom: '0.5rem',
                  }}
                >
                  {featuredExam.subject || 'General'}
                  {featuredExam.topic ? ` • ${featuredExam.topic}` : ''}
                </span>
                <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#1E293B', margin: 0, lineHeight: 1.3 }}>
                  {featuredExam.title}
                </h2>
                <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.25rem' }}>
                  {featuredExam.duration} mins &bull; {formatISTTime(featuredExam.scheduled_start || featuredExam.created_at)}
                </div>
              </div>

              {/* Side-by-Side 2-Column Hall Code Row */}
              {featuredExam.exam_code && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.625rem' }}>
                  <div
                    style={{
                      border: '2px dashed #93C5FD',
                      background: '#F4F9FF',
                      borderRadius: '12px',
                      minHeight: '46px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '1.125rem',
                      fontWeight: 700,
                      letterSpacing: '0.25em',
                      color: '#2B8CEE',
                    }}
                  >
                    {featuredExam.exam_code}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(featuredExam.exam_code)}
                    style={{
                      border: '1px solid #CFE4FA',
                      background: '#FFFFFF',
                      color: '#1E293B',
                      borderRadius: '12px',
                      minHeight: '46px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.45rem',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {copiedCode === featuredExam.exam_code ? (
                      <>
                        <Check size={16} color="#15803D" />
                        <span style={{ color: '#15803D' }}>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={16} color="#2B8CEE" />
                        <span>Copy Hall Code</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Live Candidate Progress Row */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 500, color: '#64748B', marginBottom: '0.35rem' }}>
                  <span>Writing Exam: {writingCandidates}</span>
                  <span>Completed: {completedCandidates}</span>
                </div>
                <div
                  style={{
                    height: '8px',
                    borderRadius: '9999px',
                    background: '#E6F2FE',
                    overflow: 'hidden',
                    display: 'flex',
                  }}
                >
                  {writingCandidates > 0 && (
                    <div style={{ width: `${writingPct}%`, background: '#2B8CEE', transition: 'width 0.3s ease' }} />
                  )}
                  {completedCandidates > 0 && (
                    <div style={{ width: `${completedPct}%`, background: '#15803D', transition: 'width 0.3s ease' }} />
                  )}
                </div>
              </div>

              {/* Compact Action Row */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                <Link
                  to={`/teacher/monitoring?exam_id=${featuredExam.id || featuredExam._id}`}
                  style={{
                    background: '#2B8CEE',
                    color: '#FFFFFF',
                    minHeight: '42px',
                    padding: '0 1.1rem',
                    borderRadius: '12px',
                    fontSize: '0.86rem',
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    textDecoration: 'none',
                  }}
                >
                  <span>Open Exam Hall</span>
                  <ArrowRight size={15} />
                </Link>
                {featuredExam.status === 'active' && (
                  <button
                    type="button"
                    disabled={endingExam}
                    onClick={() => handleEndExam(featuredExam.id || featuredExam._id)}
                    style={{
                      background: '#FFFFFF',
                      color: '#B91C1C',
                      border: '1px solid #FECACA',
                      minHeight: '42px',
                      padding: '0 1rem',
                      borderRadius: '12px',
                      fontSize: '0.86rem',
                      fontWeight: 500,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      cursor: endingExam ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <Square size={14} />
                    <span>{endingExam ? 'Ending...' : 'End Exam'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Dashboard Sections (2x2 on desktop, stacked on mobile) */}
      <div className="teacher-main-grid">
        {/* Candidate Monitoring */}
        <section style={sectionCardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '0.96rem', fontWeight: 700, color: '#1E293B', margin: 0 }}>
              Candidate Monitoring
            </h2>
            <Link to="/teacher/monitoring" style={{ fontSize: '0.78rem', fontWeight: 600, color: '#2B8CEE', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
              View All <ArrowRight size={13} />
            </Link>
          </div>

          {candidates.length === 0 ? (
            <div style={{ padding: '1.25rem 0.5rem', textAlign: 'center', color: '#64748B', fontSize: '0.84rem' }}>
              No candidates are currently participating.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {candidates.slice(0, 5).map((c) => {
                const isCompleted = c.exam_status === 'completed';
                return (
                  <div
                    key={c.id || c._id}
                    style={{
                      padding: '0.6rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#1E293B' }}>{c.student_name}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B', fontFamily: "'JetBrains Mono', monospace" }}>
                        {c.student_identifier}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        padding: '0.15rem 0.55rem',
                        borderRadius: '9999px',
                        background: isCompleted ? '#ECFDF5' : '#E0F2FE',
                        color: isCompleted ? '#15803D' : '#0369A1',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isCompleted ? 'Completed' : 'Writing Exam'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Examination Results */}
        <section style={sectionCardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '0.96rem', fontWeight: 700, color: '#1E293B', margin: 0 }}>
              Recent Results
            </h2>
            <Link to="/teacher/reports" style={{ fontSize: '0.78rem', fontWeight: 600, color: '#2B8CEE', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
              <Download size={13} /> View Reports
            </Link>
          </div>

          {recentResults.length === 0 ? (
            <div style={{ padding: '1.25rem 0.5rem', textAlign: 'center', color: '#64748B', fontSize: '0.84rem' }}>
              No submissions recorded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {recentResults.slice(0, 5).map((r) => (
                <div
                  key={r.id || r.usn}
                  style={{
                    padding: '0.6rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#1E293B' }}>{r.student_name}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                      {r.usn} &bull; {formatISTDateTime(r.submitted_at)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#2B8CEE' }}>
                      {r.correct_count}/{r.total_questions}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: r.score_percentage >= 40 ? '#15803D' : '#B91C1C', fontWeight: 600 }}>
                      {r.score_percentage}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Alerts Compact Strip (if any) */}
      {alerts.length > 0 && (
        <section style={sectionCardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '0.96rem', fontWeight: 700, color: '#1E293B', margin: 0 }}>
              Recent Alerts ({alerts.length})
            </h2>
            <Link to="/teacher/alerts" style={{ fontSize: '0.78rem', fontWeight: 600, color: '#2B8CEE', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
              All Alerts <ArrowRight size={13} />
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {alerts.slice(0, 3).map((a) => (
              <div
                key={a.id || a._id}
                style={{
                  padding: '0.55rem 0.75rem',
                  borderRadius: '8px',
                  background: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.8rem',
                }}
              >
                <span style={{ color: '#B45309', fontWeight: 600 }}>{a.alert_type}: <span style={{ color: '#1E293B', fontWeight: 400 }}>{a.message}</span></span>
                <span style={{ fontSize: '0.7rem', color: '#64748B', whiteSpace: 'nowrap' }}>{formatISTTime(a.timestamp)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <ExamBuilderModal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        onCreated={async () => {
          await loadData();
        }}
      />
    </div>
  );
};

export default TeacherDashboard;
