import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Plus, CheckCircle2, RefreshCw } from 'lucide-react';
import alertService from '../../services/alertService';
import examService from '../../services/examService';
import Modal from '../../components/common/Modal';
import { formatISTDateTime } from '../../utils/formatIST';

const severityBadgeStyle = (sev) => {
  const s = (sev || '').toLowerCase();
  if (s === 'critical' || s === 'high') {
    return { label: 'Critical', background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' };
  }
  if (s === 'medium') {
    return { label: 'Warning', background: '#FFFBEB', color: '#B45309', border: '1px solid #FDE68A' };
  }
  return { label: 'Normal', background: '#ECFDF5', color: '#15803D', border: '1px solid #BBF7D0' };
};

export const AlertsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [alerts, setAlerts] = useState([]);
  const [exams, setExams] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedExamId, setSelectedExamId] = useState(searchParams.get('exam_id') || '');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newAlert, setNewAlert] = useState({
    exam_id: '',
    student_id: '',
    alert_type: 'manual_infraction',
    message: '',
    severity: 'medium',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [examsRes, alertsRes] = await Promise.all([
        examService.listExams(0, 100).catch(() => []),
        alertService.listAlerts({
          examId: selectedExamId || undefined,
          limit: 200,
        }).catch(() => []),
      ]);
      setExams(Array.isArray(examsRes) ? examsRes : []);
      setAlerts(Array.isArray(alertsRes) ? alertsRes : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedExamId]);

  const handleOpenManual = async () => {
    const defExam = selectedExamId || (exams[0] ? (exams[0].id || exams[0]._id) : '');
    setNewAlert({ exam_id: defExam, student_id: '', alert_type: 'manual_infraction', message: '', severity: 'medium' });
    if (defExam) {
      const list = await examService.listExamStudents(defExam).catch(() => []);
      setStudents(Array.isArray(list) ? list : []);
    }
    setIsModalOpen(true);
  };

  const handleCreateManual = async (e) => {
    e.preventDefault();
    if (!newAlert.student_id) return;
    setIsSubmitting(true);
    try {
      await alertService.createAlert(newAlert);
      setIsModalOpen(false);
      await fetchData();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkReviewed = async (alertId) => {
    try {
      await alertService.resolveAlert(alertId);
      setAlerts((prev) =>
        prev.map((a) => ((a.id || a._id) === alertId ? { ...a, status: 'resolved' } : a))
      );
    } catch {
      // ignore
    }
  };

  const filtered = alerts.filter((a) => {
    const sev = (a.severity || '').toLowerCase();
    const mappedSev = sev === 'critical' || sev === 'high' ? 'critical' : sev === 'medium' ? 'warning' : 'normal';
    const isReviewed = a.status === 'resolved' || a.status === 'acknowledged';

    const matchesSearch =
      !searchTerm ||
      (a.alert_type || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.message || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.student_id || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSev = severityFilter === 'all' || mappedSev === severityFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'pending' && !isReviewed) ||
      (statusFilter === 'reviewed' && isReviewed);
    return matchesSearch && matchesSev && matchesStatus;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
            Alerts &amp; Infractions
          </h1>
          <p style={{ fontSize: '0.84rem', color: '#68778A', margin: '0.15rem 0 0' }}>
            Review flagged session events and log manual infractions.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={fetchData}
            className="touch-btn"
            style={{ padding: '0 0.85rem', border: '1px solid #E1E8F0', background: '#FFFFFF', color: '#1C2B40' }}
          >
            <RefreshCw size={15} />
          </button>
          <button
            type="button"
            onClick={handleOpenManual}
            className="touch-btn"
            style={{ padding: '0 0.95rem', background: '#3478B9', color: '#FFFFFF' }}
          >
            <Plus size={16} />
            <span>Manual Infraction</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E1E8F0',
          borderRadius: '12px',
          padding: '0.75rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '0.6rem',
        }}
      >
        <div style={{ position: 'relative' }}>
          <Search size={15} color="#68778A" style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search alerts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-control touch-input"
            style={{ paddingLeft: '2.15rem' }}
          />
        </div>

        <select
          value={selectedExamId}
          onChange={(e) => {
            setSelectedExamId(e.target.value);
            setSearchParams(e.target.value ? { exam_id: e.target.value } : {});
          }}
          className="form-control touch-select"
        >
          <option value="">All Examinations</option>
          {exams.map((ex) => (
            <option key={ex.id || ex._id} value={ex.id || ex._id}>
              {ex.title}
            </option>
          ))}
        </select>

        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="form-control touch-select">
          <option value="all">All Severities</option>
          <option value="normal">Normal</option>
          <option value="warning">Warning</option>
          <option value="critical">Critical</option>
        </select>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="form-control touch-select">
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="reviewed">Reviewed</option>
        </select>
      </div>

      {loading ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E1E8F0', borderRadius: '12px', padding: '3rem', display: 'flex', justifyContent: 'center' }}>
          <div className="loading-spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E1E8F0', borderRadius: '12px', padding: '2.5rem 1rem', textAlign: 'center', color: '#68778A' }}>
          <CheckCircle2 size={36} color="#15803D" style={{ opacity: 0.55, marginBottom: '0.5rem' }} />
          <div style={{ fontSize: '0.94rem', fontWeight: 600, color: '#1C2B40' }}>No alerts found</div>
          <p style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>All monitored sessions look clear.</p>
        </div>
      ) : (
        <>
          <div className="desktop-table-wrap">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Event</th>
                  <th>Time (IST)</th>
                  <th>Severity</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => {
                  const id = a.id || a._id;
                  const sev = severityBadgeStyle(a.severity);
                  const reviewed = a.status === 'resolved' || a.status === 'acknowledged';
                  return (
                    <tr key={id}>
                      <td>
                        <code style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.78rem', color: '#1C2B40' }}>
                          {a.student_id?.slice(-8) || 'Student'}
                        </code>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#1C2B40', fontSize: '0.84rem' }}>{a.alert_type}</div>
                        <div style={{ fontSize: '0.76rem', color: '#68778A' }}>{a.message}</div>
                      </td>
                      <td style={{ fontSize: '0.78rem', color: '#68778A', whiteSpace: 'nowrap' }}>
                        {formatISTDateTime(a.timestamp)}
                      </td>
                      <td>
                        <span style={{ background: sev.background, color: sev.color, border: sev.border, fontSize: '0.7rem', fontWeight: 600, padding: '0.16rem 0.55rem', borderRadius: '9999px' }}>
                          {sev.label}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {reviewed ? (
                          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#15803D' }}>Reviewed</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMarkReviewed(id)}
                            className="touch-btn"
                            style={{ minHeight: '36px', padding: '0 0.7rem', border: '1px solid #BBF7D0', background: '#ECFDF5', color: '#15803D', fontSize: '0.78rem' }}
                          >
                            Mark Reviewed
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards-wrap">
            {filtered.map((a) => {
              const id = a.id || a._id;
              const sev = severityBadgeStyle(a.severity);
              const reviewed = a.status === 'resolved' || a.status === 'acknowledged';
              return (
                <div
                  key={id}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #E1E8F0',
                    borderRadius: '12px',
                    padding: '0.9rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.45rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.88rem', color: '#1C2B40' }}>{a.alert_type}</span>
                    <span style={{ background: sev.background, color: sev.color, border: sev.border, fontSize: '0.68rem', fontWeight: 600, padding: '0.12rem 0.45rem', borderRadius: '9999px' }}>
                      {sev.label}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#68778A' }}>{a.message}</div>
                  <div style={{ fontSize: '0.74rem', color: '#68778A' }}>
                    Student: <code>{a.student_id?.slice(-8) || 'Student'}</code> &bull; {formatISTDateTime(a.timestamp)}
                  </div>
                  {!reviewed ? (
                    <button
                      type="button"
                      onClick={() => handleMarkReviewed(id)}
                      className="touch-btn"
                      style={{ width: '100%', border: '1px solid #BBF7D0', background: '#ECFDF5', color: '#15803D', fontSize: '0.82rem' }}
                    >
                      Mark Reviewed
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#15803D' }}>Reviewed</span>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Log Manual Infraction" maxWidth="480px">
        <form onSubmit={handleCreateManual} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div>
            <label className="form-label">Examination</label>
            <select
              value={newAlert.exam_id}
              onChange={async (e) => {
                const exId = e.target.value;
                setNewAlert((prev) => ({ ...prev, exam_id: exId, student_id: '' }));
                const list = await examService.listExamStudents(exId).catch(() => []);
                setStudents(Array.isArray(list) ? list : []);
              }}
              className="form-control touch-select"
              required
            >
              {exams.map((ex) => (
                <option key={ex.id || ex._id} value={ex.id || ex._id}>{ex.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Student</label>
            <select
              value={newAlert.student_id}
              onChange={(e) => setNewAlert((prev) => ({ ...prev, student_id: e.target.value }))}
              className="form-control touch-select"
              required
            >
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.id || s._id} value={s.id || s._id}>
                  {s.student_name} ({s.student_identifier})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Severity</label>
            <select
              value={newAlert.severity}
              onChange={(e) => setNewAlert((prev) => ({ ...prev, severity: e.target.value }))}
              className="form-control touch-select"
            >
              <option value="low">Normal</option>
              <option value="medium">Warning</option>
              <option value="high">Critical</option>
            </select>
          </div>
          <div>
            <label className="form-label">Description</label>
            <textarea
              rows={3}
              required
              value={newAlert.message}
              onChange={(e) => setNewAlert((prev) => ({ ...prev, message: e.target.value }))}
              className="form-control"
              placeholder="Describe the observed infraction..."
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting || !newAlert.student_id}
            className="touch-btn"
            style={{ width: '100%', background: '#3478B9', color: '#FFFFFF' }}
          >
            {isSubmitting ? 'Saving...' : 'Submit Infraction'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default AlertsPage;
