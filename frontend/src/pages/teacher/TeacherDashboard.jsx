import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Radio,
  Users,
  AlertTriangle,
  Plus,
  Clock,
  Activity,
  Copy,
  Check,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import examService from '../../services/examService';
import alertService from '../../services/alertService';
import ExamBuilderModal from '../../components/teacher/ExamBuilderModal';
import { formatISTDateTime, formatISTTime } from '../../utils/formatIST';

const statusBadgeStyle = (status) => {
  const s = (status || '').toLowerCase();
  if (s === 'active') return { background: '#ECFDF5', color: '#15803D', border: '1px solid #BBF7D0' };
  if (s === 'scheduled') return { background: '#FFFBEB', color: '#B45309', border: '1px solid #FDE68A' };
  if (s === 'cancelled') return { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' };
  return { background: '#EAF2FA', color: '#3478B9', border: '1px solid #C9DDF1' };
};

export const TeacherDashboard = () => {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [studentCount, setStudentCount] = useState(0);
  const [recentEvents, setRecentEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [examsRes, alertsRes] = await Promise.all([
        examService.listExams(0, 100).catch(() => []),
        alertService.listAlerts({ skip: 0, limit: 50 }).catch(() => []),
      ]);
      const examsList = Array.isArray(examsRes) ? examsRes : [];
      const alertsList = Array.isArray(alertsRes) ? alertsRes : [];
      setExams(examsList);
      setAlerts(alertsList);

      // Load real student count & recent events from active/latest exams
      const activeOrLatest = examsList.slice(0, 3);
      if (activeOrLatest.length > 0) {
        const studentLists = await Promise.all(
          activeOrLatest.map((e) => examService.listExamStudents(e.id || e._id).catch(() => []))
        );
        const totalStudents = studentLists.reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);
        setStudentCount(totalStudents);

        const firstExamId = activeOrLatest[0].id || activeOrLatest[0]._id;
        const eventsList = await examService.listExamEvents(firstExamId, 0, 8).catch(() => []);
        setRecentEvents(Array.isArray(eventsList) ? eventsList : []);
      } else {
        setStudentCount(0);
        setRecentEvents([]);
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
  const upcomingExams = exams.filter((e) => e.status === 'scheduled');
  const pendingAlerts = alerts.filter((a) => a.status === 'unresolved');

  const kpis = [
    { label: 'Total Examinations', value: exams.length, icon: BookOpen },
    { label: 'Active Examinations', value: activeExams.length, icon: Radio },
    { label: 'Students', value: studentCount, icon: Users },
    { label: 'Pending Alerts', value: pendingAlerts.length, icon: AlertTriangle, warn: pendingAlerts.length > 0 },
  ];

  const cardStyle = {
    background: '#FFFFFF',
    border: '1px solid #E1E8F0',
    borderRadius: '12px',
    padding: '1rem',
    boxShadow: '0 1px 2px rgba(28, 43, 64, 0.04)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    minWidth: 0,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* Header Row */}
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
          <h1 style={{ fontSize: '1.35rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
            Welcome back, Teacher
          </h1>
          <p style={{ fontSize: '0.84rem', color: '#68778A', margin: '0.15rem 0 0' }}>
            {user?.name || 'Instructor'} &bull; Overview of your examinations and live activity
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsBuilderOpen(true)}
          className="touch-btn"
          style={{
            background: '#3478B9',
            color: '#FFFFFF',
            padding: '0 1rem',
            cursor: 'pointer',
          }}
        >
          <Plus size={16} strokeWidth={1.9} />
          <span>Create Examination</span>
        </button>
      </div>

      {/* 4 Compact KPI Statistics (2-col mobile, 4-col desktop) */}
      <div className="overview-kpi-grid">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              style={{
                background: '#FFFFFF',
                border: '1px solid #E1E8F0',
                borderRadius: '12px',
                padding: '0.875rem',
                boxShadow: '0 1px 2px rgba(28, 43, 64, 0.04)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 500, color: '#68778A', lineHeight: 1.25 }}>
                  {item.label}
                </span>
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '8px',
                    background: item.warn ? '#FFFBEB' : '#EAF2FA',
                    color: item.warn ? '#B45309' : '#3478B9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={16} strokeWidth={1.85} />
                </div>
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 600, color: '#1C2B40', lineHeight: 1.1 }}>
                {loading ? '—' : item.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Three Compact Panels: Recent Examinations, Upcoming Examinations, Recent Activity */}
      <div className="overview-panels-grid">
        {/* Recent Examinations */}
        <section style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '0.94rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
              Recent Examinations
            </h2>
            <Link to="/teacher/exams" style={{ fontSize: '0.78rem', color: '#3478B9', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
              View all <ArrowRight size={13} />
            </Link>
          </div>

          {exams.length === 0 ? (
            <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#68778A', fontSize: '0.82rem' }}>
              No examinations created yet. Click &ldquo;Create Examination&rdquo; to begin.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {exams.slice(0, 5).map((exam) => {
                const id = exam.id || exam._id;
                const badge = statusBadgeStyle(exam.status);
                return (
                  <div
                    key={id}
                    style={{
                      padding: '0.65rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid #EDF2F7',
                      background: '#F8FAFC',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <Link
                        to={`/teacher/monitoring?exam_id=${id}`}
                        style={{
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          color: '#1C2B40',
                          display: 'block',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {exam.title}
                      </Link>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                        {exam.exam_code && (
                          <button
                            type="button"
                            onClick={() => handleCopyCode(exam.exam_code)}
                            style={{
                              fontFamily: "'JetBrains Mono', monospace",
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              color: '#3478B9',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.2rem',
                              cursor: 'pointer',
                            }}
                          >
                            {copiedCode === exam.exam_code ? <Check size={11} color="#15803D" /> : <Copy size={11} />}
                            {exam.exam_code}
                          </button>
                        )}
                        <span style={{ fontSize: '0.72rem', color: '#68778A' }}>
                          {exam.duration}m
                        </span>
                      </div>
                    </div>

                    <span
                      style={{
                        ...badge,
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        padding: '0.15rem 0.5rem',
                        borderRadius: '9999px',
                        textTransform: 'capitalize',
                        flexShrink: 0,
                      }}
                    >
                      {exam.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Upcoming Examinations */}
        <section style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '0.94rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
              Upcoming Examinations
            </h2>
            <Calendar size={15} color="#68778A" strokeWidth={1.85} />
          </div>

          {upcomingExams.length === 0 ? (
            <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#68778A', fontSize: '0.82rem' }}>
              No scheduled examinations right now.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {upcomingExams.slice(0, 5).map((exam) => {
                const id = exam.id || exam._id;
                return (
                  <div
                    key={id}
                    style={{
                      padding: '0.65rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid #EDF2F7',
                      background: '#FFFBEB',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.2rem',
                    }}
                  >
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1C2B40' }}>
                      {exam.title}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#B45309', display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <Clock size={12} />
                      <span>{formatISTDateTime(exam.scheduled_start || exam.start_time)}</span>
                      <span>&bull; {exam.duration}m</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Activity */}
        <section style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '0.94rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
              Recent Activity
            </h2>
            <Activity size={15} color="#68778A" strokeWidth={1.85} />
          </div>

          {recentEvents.length === 0 && alerts.length === 0 ? (
            <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#68778A', fontSize: '0.82rem' }}>
              No telemetry activity recorded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {(alerts.slice(0, 3).length > 0 ? alerts.slice(0, 3) : recentEvents.slice(0, 5)).map((item, idx) => {
                const isAlert = Boolean(item.alert_type);
                return (
                  <div
                    key={item.id || item._id || idx}
                    style={{
                      padding: '0.55rem 0.7rem',
                      borderRadius: '8px',
                      border: '1px solid #EDF2F7',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: isAlert ? '#B45309' : '#1C2B40' }}>
                        {isAlert ? item.alert_type : item.event_type}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: '#68778A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.message || item.description || 'Session signal'}
                      </div>
                    </div>
                    <span style={{ fontSize: '0.68rem', color: '#68778A', whiteSpace: 'nowrap', flexShrink: 0 }}>
                      {formatISTTime(item.timestamp)}
                    </span>
                  </div>
                );
              })}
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
