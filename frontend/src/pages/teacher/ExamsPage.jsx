import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Copy,
  Check,
  Eye,
  Trash2,
  FileText,
  Play,
  Square,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import examService from '../../services/examService';
import Modal from '../../components/common/Modal';
import ExamBuilderModal from '../../components/teacher/ExamBuilderModal';
import AnswerKeyModal from '../../components/teacher/AnswerKeyModal';
import { formatISTDateTime } from '../../utils/formatIST';

const statusBadgeStyle = (status) => {
  const s = (status || '').toLowerCase();
  if (s === 'active') return { background: '#ECFDF5', color: '#15803D', border: '1px solid #BBF7D0' };
  if (s === 'scheduled') return { background: '#FFFBEB', color: '#B45309', border: '1px solid #FDE68A' };
  if (s === 'cancelled') return { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' };
  return { background: '#EAF2FA', color: '#3478B9', border: '1px solid #C9DDF1' };
};

export const ExamsPage = () => {
  const [exams, setExams] = useState([]);
  const [studentCounts, setStudentCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [copiedId, setCopiedId] = useState('');

  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [answerKeyExamId, setAnswerKeyExamId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchExams = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await examService.listExams(0, 100);
      const list = Array.isArray(data) ? data : [];
      setExams(list);

      // Load real student counts for each exam (best effort)
      const counts = {};
      await Promise.all(
        list.slice(0, 15).map(async (exam) => {
          const id = exam.id || exam._id;
          try {
            const studs = await examService.listExamStudents(id);
            counts[id] = Array.isArray(studs) ? studs.length : 0;
          } catch {
            counts[id] = 0;
          }
        })
      );
      setStudentCounts(counts);
    } catch (err) {
      setError(err.problem?.detail || err.message || 'Failed to load examinations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  const handleCopyCode = (code, id) => {
    if (!code) return;
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 1800);
  };

  const handleStatusChange = async (examId, nextStatus) => {
    try {
      if (nextStatus === 'active') {
        await examService.startExam(examId);
      } else {
        await examService.updateExamStatus(examId, nextStatus);
      }
      setExams((prev) =>
        prev.map((e) => ((e.id || e._id) === examId ? { ...e, status: nextStatus } : e))
      );
      setSuccessMsg(`Examination updated to ${nextStatus}.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setError(err.problem?.detail || err.message || 'Status update failed');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;
    setIsDeleting(true);
    try {
      await examService.deleteExam(deleteTarget.id);
      setExams((prev) => prev.filter((e) => (e.id || e._id) !== deleteTarget.id));
      setSuccessMsg(`Deleted "${deleteTarget.title}".`);
      setTimeout(() => setSuccessMsg(''), 3500);
      setDeleteTarget(null);
    } catch (err) {
      setError(err.problem?.detail || err.message || 'Delete failed');
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredExams = exams.filter((exam) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (exam.title || '').toLowerCase().includes(q) ||
      (exam.subject || '').toLowerCase().includes(q) ||
      (exam.exam_code || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || (exam.status || '').toLowerCase() === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
            Examinations
          </h1>
          <p style={{ fontSize: '0.84rem', color: '#68778A', margin: '0.15rem 0 0' }}>
            Create, manage, and supervise all your examinations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsBuilderOpen(true)}
          className="touch-btn"
          style={{ background: '#3478B9', color: '#FFFFFF', padding: '0 1rem', cursor: 'pointer' }}
        >
          <Plus size={16} strokeWidth={1.9} />
          <span>Create Examination</span>
        </button>
      </div>

      {successMsg && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.7rem 0.9rem', borderRadius: '8px', background: '#ECFDF5', border: '1px solid #BBF7D0', color: '#15803D', fontSize: '0.84rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <CheckCircle2 size={16} /> {successMsg}
          </span>
          <button type="button" onClick={() => setSuccessMsg('')} style={{ color: '#15803D' }}><X size={15} /></button>
        </div>
      )}

      {error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.7rem 0.9rem', borderRadius: '8px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontSize: '0.84rem' }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Search + Status Filter Bar */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E1E8F0',
          borderRadius: '12px',
          padding: '0.75rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '0.65rem',
        }}
      >
        <div style={{ position: 'relative' }}>
          <Search size={16} color="#68778A" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search title, subject, or 5-letter code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-control touch-input"
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="form-control touch-select"
          style={{ maxWidth: '220px' }}
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="scheduled">Scheduled</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E1E8F0', borderRadius: '12px', padding: '3rem', display: 'flex', justifyContent: 'center' }}>
          <div className="loading-spinner" />
        </div>
      ) : filteredExams.length === 0 ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E1E8F0', borderRadius: '12px', padding: '2.5rem 1rem', textAlign: 'center', color: '#68778A' }}>
          <BookOpen size={36} style={{ opacity: 0.35, marginBottom: '0.5rem' }} />
          <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#1C2B40' }}>No examinations found</div>
          <p style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>Create a new examination or adjust your filters.</p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="desktop-table-wrap">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Examination</th>
                  <th>Code</th>
                  <th>Schedule (IST)</th>
                  <th>Duration</th>
                  <th>Students</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExams.map((exam) => {
                  const id = exam.id || exam._id;
                  const badge = statusBadgeStyle(exam.status);
                  return (
                    <tr key={id}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#1C2B40' }}>{exam.title}</div>
                        <div style={{ fontSize: '0.75rem', color: '#68778A' }}>
                          {exam.subject || 'General'}
                          {exam.topic ? ` • ${exam.topic}` : ''}
                        </div>
                      </td>
                      <td>
                        {exam.exam_code && (
                          <button
                            type="button"
                            onClick={() => handleCopyCode(exam.exam_code, id)}
                            style={{
                              fontFamily: "'JetBrains Mono', monospace",
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              color: '#3478B9',
                              background: '#EAF2FA',
                              border: '1px solid #C9DDF1',
                              borderRadius: '6px',
                              padding: '0.2rem 0.5rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              cursor: 'pointer',
                            }}
                          >
                            {copiedId === id ? <Check size={12} color="#15803D" /> : <Copy size={12} />}
                            {exam.exam_code}
                          </button>
                        )}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#68778A', whiteSpace: 'nowrap' }}>
                        {formatISTDateTime(exam.scheduled_start || exam.created_at)}
                      </td>
                      <td style={{ fontSize: '0.82rem', color: '#1C2B40' }}>{exam.duration}m</td>
                      <td style={{ fontSize: '0.82rem', color: '#1C2B40' }}>{studentCounts[id] ?? 0}</td>
                      <td>
                        <span style={{ ...badge, fontSize: '0.72rem', fontWeight: 600, padding: '0.18rem 0.55rem', borderRadius: '9999px', textTransform: 'capitalize' }}>
                          {exam.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.35rem' }}>
                          <Link
                            to={`/teacher/monitoring?exam_id=${id}`}
                            title="View Live Monitoring"
                            style={{ width: '34px', height: '34px', borderRadius: '8px', border: '1px solid #E1E8F0', background: '#FFFFFF', color: '#3478B9', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <Eye size={15} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setAnswerKeyExamId(id)}
                            title="Answer Key & Paper"
                            style={{ width: '34px', height: '34px', borderRadius: '8px', border: '1px solid #E1E8F0', background: '#FFFFFF', color: '#1C2B40', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <FileText size={15} />
                          </button>
                          {exam.status === 'scheduled' && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(id, 'active')}
                              title="Start Now"
                              style={{ width: '34px', height: '34px', borderRadius: '8px', border: '1px solid #BBF7D0', background: '#ECFDF5', color: '#15803D', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                              <Play size={14} />
                            </button>
                          )}
                          {exam.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(id, 'completed')}
                              title="End Exam"
                              style={{ width: '34px', height: '34px', borderRadius: '8px', border: '1px solid #FDE68A', background: '#FFFBEB', color: '#B45309', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                              <Square size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id, title: exam.title })}
                            title="Delete"
                            style={{ width: '34px', height: '34px', borderRadius: '8px', border: '1px solid #FECACA', background: '#FEF2F2', color: '#B91C1C', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Compact Cards */}
          <div className="mobile-cards-wrap">
            {filteredExams.map((exam) => {
              const id = exam.id || exam._id;
              const badge = statusBadgeStyle(exam.status);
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
                    gap: '0.6rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#1C2B40' }}>{exam.title}</div>
                      <div style={{ fontSize: '0.76rem', color: '#68778A' }}>
                        {exam.subject || 'General'} &bull; {exam.duration}m &bull; {studentCounts[id] ?? 0} students
                      </div>
                    </div>
                    <span style={{ ...badge, fontSize: '0.68rem', fontWeight: 600, padding: '0.14rem 0.5rem', borderRadius: '9999px', textTransform: 'capitalize', flexShrink: 0 }}>
                      {exam.status}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.76rem', color: '#68778A' }}>
                    <span>{formatISTDateTime(exam.scheduled_start || exam.created_at)}</span>
                    {exam.exam_code && (
                      <button
                        type="button"
                        onClick={() => handleCopyCode(exam.exam_code, id)}
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontWeight: 700,
                          color: '#3478B9',
                          background: '#EAF2FA',
                          border: '1px solid #C9DDF1',
                          borderRadius: '6px',
                          padding: '0.15rem 0.45rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                        }}
                      >
                        {copiedId === id ? <Check size={11} color="#15803D" /> : <Copy size={11} />}
                        {exam.exam_code}
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.45rem' }}>
                    <Link
                      to={`/teacher/monitoring?exam_id=${id}`}
                      className="touch-btn"
                      style={{ background: '#3478B9', color: '#FFFFFF', textDecoration: 'none', fontSize: '0.8rem' }}
                    >
                      <Eye size={14} /> View
                    </Link>
                    <button
                      type="button"
                      onClick={() => setAnswerKeyExamId(id)}
                      className="touch-btn"
                      style={{ background: '#FFFFFF', border: '1px solid #E1E8F0', color: '#1C2B40', fontSize: '0.8rem' }}
                    >
                      <FileText size={14} /> Key
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ id, title: exam.title })}
                      aria-label="Delete examination"
                      style={{ width: '44px', height: '44px', borderRadius: '8px', border: '1px solid #FECACA', background: '#FEF2F2', color: '#B91C1C', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <ExamBuilderModal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        onCreated={async () => {
          setSuccessMsg('Examination created successfully.');
          await fetchExams();
        }}
      />

      <AnswerKeyModal
        isOpen={Boolean(answerKeyExamId)}
        onClose={() => setAnswerKeyExamId(null)}
        examId={answerKeyExamId}
      />

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => (!isDeleting ? setDeleteTarget(null) : null)}
        title="Delete Examination"
        maxWidth="440px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p style={{ fontSize: '0.88rem', color: '#1C2B40', margin: 0 }}>
            Are you sure you want to delete <strong>{deleteTarget?.title}</strong> and all associated records?
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
            <button type="button" className="touch-btn" onClick={() => setDeleteTarget(null)} style={{ border: '1px solid #E1E8F0', background: '#FFFFFF', color: '#1C2B40' }}>
              Cancel
            </button>
            <button type="button" className="touch-btn" disabled={isDeleting} onClick={handleConfirmDelete} style={{ background: '#B91C1C', color: '#FFFFFF' }}>
              {isDeleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ExamsPage;
