import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Radio,
  Users,
  Wifi,
  WifiOff,
  AlertTriangle,
  Activity,
  Plus,
  Copy,
  Check,
  ArrowRight,
  Download,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import examService from '../../services/examService';
import alertService from '../../services/alertService';
import ExamBuilderModal from '../../components/teacher/ExamBuilderModal';
import InstallAppButton from '../../components/common/InstallAppButton';
import { formatISTDateTime, formatISTTime } from '../../utils/formatIST';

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
  const onlineCandidates = candidates.filter((c) => c.connection_status === 'online').length;
  const offlineCandidates = Math.max(0, candidates.length - onlineCandidates);

  const summaryCards = [
    { label: 'Active Examinations', value: activeExams.length, icon: Radio },
    { label: 'Total Candidates', value: candidates.length, icon: Users },
    { label: 'Online Candidates', value: onlineCandidates, icon: Wifi, tone: 'success' },
    { label: 'Offline Candidates', value: offlineCandidates, icon: WifiOff, tone: offlineCandidates > 0 ? 'danger' : 'neutral' },
    { label: 'Total Alerts', value: alerts.length, icon: AlertTriangle, tone: alerts.length > 0 ? 'warning' : 'neutral' },
    { label: 'Recent Activity', value: recentEventsCount, icon: Activity },
  ];

  const sectionCardStyle = {
    background: '#FFFFFF',
    border: '1px solid #DCEBFF',
    borderRadius: '14px',
    padding: '1.1rem',
    boxShadow: '0 1px 2px rgba(11, 50, 104, 0.05)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
    minWidth: 0,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Header Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#17243A', margin: 0 }}>
            Welcome back, {user?.name || 'Teacher'}
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#64748B', margin: '0.2rem 0 0' }}>
            Examination control panel and live candidate summary.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <InstallAppButton compact />
          <button
            type="button"
            onClick={() => setIsBuilderOpen(true)}
            className="touch-btn"
            style={{
              background: '#0B3268',
              color: '#FFFFFF',
              padding: '0 1rem',
              cursor: 'pointer',
            }}
          >
            <Plus size={16} strokeWidth={2} />
            <span>Create Examination</span>
          </button>
        </div>
      </div>

      {/* 6 Summary Cards Row */}
      <div className="teacher-summary-grid">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const iconBg =
            card.tone === 'success'
              ? '#ECFDF5'
              : card.tone === 'warning'
              ? '#FFFBEB'
              : card.tone === 'danger'
              ? '#FEF2F2'
              : '#DCEBFF';
          const iconColor =
            card.tone === 'success'
              ? '#15803D'
              : card.tone === 'warning'
              ? '#B45309'
              : card.tone === 'danger'
              ? '#B91C1C'
              : '#0B3268';
          return (
            <div
              key={card.label}
              style={{
                background: '#FFFFFF',
                border: '1px solid #DCEBFF',
                borderRadius: '12px',
                padding: '0.875rem',
                boxShadow: '0 1px 2px rgba(11, 50, 104, 0.04)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: iconBg,
                  color: iconColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={17} strokeWidth={1.9} />
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#17243A', lineHeight: 1.1 }}>
                {loading ? '—' : card.value}
              </div>
              <div style={{ fontSize: '0.74rem', fontWeight: 500, color: '#64748B', lineHeight: 1.25 }}>
                {card.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* 4 Main Dashboard Sections (2x2 on desktop, stacked on mobile) */}
      <div className="teacher-main-grid">
        {/* 1. Active Examinations */}
        <section style={sectionCardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#0B3268', margin: 0 }}>
              Active Examinations
            </h2>
            <Link to="/teacher/exams" style={{ fontSize: '0.78rem', fontWeight: 600, color: '#1456A0', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
              Manage <ArrowRight size={13} />
            </Link>
          </div>

          {exams.length === 0 ? (
            <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#64748B', fontSize: '0.84rem' }}>
              No examinations available yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {exams.slice(0, 4).map((exam) => {
                const id = exam.id || exam._id;
                const isActive = exam.status === 'active';
                return (
                  <div
                    key={id}
                    style={{
                      padding: '0.7rem 0.85rem',
                      borderRadius: '10px',
                      background: '#F2F7FF',
                      border: '1px solid #DCEBFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#17243A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {exam.title}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem', flexWrap: 'wrap', fontSize: '0.74rem', color: '#64748B' }}>
                        <span>{exam.subject || 'General'}</span>
                        {exam.exam_code && (
                          <button
                            type="button"
                            onClick={() => handleCopyCode(exam.exam_code)}
                            style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#0B3268', display: 'inline-flex', alignItems: 'center', gap: '0.2rem', cursor: 'pointer' }}
                          >
                            {copiedCode === exam.exam_code ? <Check size={11} color="#15803D" /> : <Copy size={11} />}
                            {exam.exam_code}
                          </button>
                        )}
                        <span>{formatISTTime(exam.scheduled_start || exam.created_at)}</span>
                      </div>
                    </div>

                    <Link
                      to={`/teacher/monitoring?exam_id=${id}`}
                      style={{
                        minHeight: '34px',
                        padding: '0 0.7rem',
                        borderRadius: '8px',
                        background: isActive ? '#0B3268' : '#FFFFFF',
                        color: isActive ? '#FFFFFF' : '#0B3268',
                        border: '1px solid #0B3268',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        textDecoration: 'none',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Monitor
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 2. Candidate Monitoring */}
        <section style={sectionCardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#0B3268', margin: 0 }}>
              Candidate Monitoring
            </h2>
            <Link to="/teacher/monitoring" style={{ fontSize: '0.78rem', fontWeight: 600, color: '#1456A0', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
              View All <ArrowRight size={13} />
            </Link>
          </div>

          {candidates.length === 0 ? (
            <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#64748B', fontSize: '0.84rem' }}>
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
                      <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#17243A' }}>{c.student_name}</div>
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
                        background: isCompleted ? '#ECFDF5' : '#DCEBFF',
                        color: isCompleted ? '#15803D' : '#1456A0',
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

        {/* 3. Recent Alerts */}
        <section style={sectionCardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#0B3268', margin: 0 }}>
              Recent Alerts
            </h2>
            <Link to="/teacher/alerts" style={{ fontSize: '0.78rem', fontWeight: 600, color: '#1456A0', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
              All Alerts <ArrowRight size={13} />
            </Link>
          </div>

          {alerts.length === 0 ? (
            <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#64748B', fontSize: '0.84rem' }}>
              No alerts recorded.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {alerts.slice(0, 4).map((a) => (
                <div
                  key={a.id || a._id}
                  style={{
                    padding: '0.6rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.82rem', color: '#B45309' }}>{a.alert_type}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{a.message}</div>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                    {formatISTTime(a.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4. Examination Results */}
        <section style={sectionCardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#0B3268', margin: 0 }}>
              Examination Results
            </h2>
            <Link to="/teacher/reports" style={{ fontSize: '0.78rem', fontWeight: 600, color: '#1456A0', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
              <Download size={13} /> View Reports
            </Link>
          </div>

          {recentResults.length === 0 ? (
            <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#64748B', fontSize: '0.84rem' }}>
              No submissions recorded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {recentResults.slice(0, 4).map((r) => (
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
                    <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#17243A' }}>{r.student_name}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                      {r.usn} &bull; {formatISTDateTime(r.submitted_at)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0B3268' }}>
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
