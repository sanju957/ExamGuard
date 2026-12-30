import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, Search, Eye, Laptop, RefreshCw } from 'lucide-react';
import examService from '../../services/examService';
import Modal from '../../components/common/Modal';
import { formatISTDateTime } from '../../utils/formatIST';

export const StudentsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedExamId = searchParams.get('exam_id') || '';

  const [exams, setExams] = useState([]);
  const [students, setStudents] = useState([]);
  const [resultsMap, setResultsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [detailStudent, setDetailStudent] = useState(null);

  useEffect(() => {
    examService
      .listExams(0, 100)
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setExams(list);
        if (!selectedExamId && list.length > 0) {
          setSearchParams({ exam_id: list[0].id || list[0]._id }, { replace: true });
        }
      })
      .catch(() => setExams([]));
  }, []);

  const fetchRoster = async (examId) => {
    if (!examId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [studs, resData] = await Promise.all([
        examService.listExamStudents(examId).catch(() => []),
        examService.getExamResults(examId).catch(() => null),
      ]);
      setStudents(Array.isArray(studs) ? studs : []);
      const map = {};
      (resData?.results || []).forEach((r) => {
        map[r.usn] = r;
        map[r.student_id] = r;
      });
      setResultsMap(map);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedExamId) fetchRoster(selectedExamId);
  }, [selectedExamId]);

  const selectedExam = exams.find((e) => (e.id || e._id) === selectedExamId);

  const filtered = students.filter((s) => {
    const q = searchTerm.toLowerCase();
    return (
      (s.student_name || '').toLowerCase().includes(q) ||
      (s.student_identifier || '').toLowerCase().includes(q)
    );
  });

  const getProgress = (s) => {
    const sub = resultsMap[s.student_identifier] || resultsMap[s.id || s._id];
    if (sub) return `Submitted (${sub.attempted_count}/${sub.total_questions})`;
    const total = selectedExam?.question_count ?? selectedExam?.num_questions ?? 0;
    return total > 0 ? `In progress (${total} Qs)` : 'Connected';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
            Students
          </h1>
          <p style={{ fontSize: '0.84rem', color: '#68778A', margin: '0.15rem 0 0' }}>
            View connected students, device status, and examination progress.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchRoster(selectedExamId)}
          className="touch-btn"
          style={{ padding: '0 0.9rem', background: '#FFFFFF', border: '1px solid #E1E8F0', color: '#1C2B40' }}
        >
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E1E8F0',
          borderRadius: '12px',
          padding: '0.75rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '0.65rem',
        }}
      >
        <div style={{ position: 'relative' }}>
          <Search size={16} color="#68778A" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search student name or roll number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-control touch-input"
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>

        <select
          value={selectedExamId}
          onChange={(e) => setSearchParams({ exam_id: e.target.value })}
          className="form-control touch-select"
        >
          {exams.length === 0 && <option value="">No examinations</option>}
          {exams.map((exam) => {
            const id = exam.id || exam._id;
            return (
              <option key={id} value={id}>
                {exam.title}
              </option>
            );
          })}
        </select>
      </div>

      {loading ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E1E8F0', borderRadius: '12px', padding: '3rem', display: 'flex', justifyContent: 'center' }}>
          <div className="loading-spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E1E8F0', borderRadius: '12px', padding: '2.5rem 1rem', textAlign: 'center', color: '#68778A' }}>
          <Users size={36} style={{ opacity: 0.35, marginBottom: '0.5rem' }} />
          <div style={{ fontSize: '0.94rem', fontWeight: 600, color: '#1C2B40' }}>No students found</div>
          <p style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
            Share the 5-letter code so students can join this examination.
          </p>
        </div>
      ) : (
        <>
          <div className="desktop-table-wrap">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Roll Number</th>
                  <th>Examination</th>
                  <th>Device Status</th>
                  <th>Progress</th>
                  <th style={{ textAlign: 'right' }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const id = s.id || s._id;
                  const online = s.connection_status === 'online';
                  return (
                    <tr key={id}>
                      <td style={{ fontWeight: 600, color: '#1C2B40' }}>{s.student_name}</td>
                      <td>
                        <code style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem', color: '#68778A' }}>
                          {s.student_identifier}
                        </code>
                      </td>
                      <td style={{ fontSize: '0.82rem', color: '#68778A' }}>{selectedExam?.title || '—'}</td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '0.16rem 0.55rem',
                            borderRadius: '9999px',
                            background: online ? '#ECFDF5' : '#FEF2F2',
                            color: online ? '#15803D' : '#B91C1C',
                            border: `1px solid ${online ? '#BBF7D0' : '#FECACA'}`,
                          }}
                        >
                          {online ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.82rem', color: '#1C2B40' }}>{getProgress(s)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => setDetailStudent(s)}
                          className="touch-btn"
                          style={{ minHeight: '36px', padding: '0 0.7rem', border: '1px solid #E1E8F0', background: '#FFFFFF', color: '#3478B9', fontSize: '0.8rem' }}
                        >
                          <Eye size={14} /> View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards-wrap">
            {filtered.map((s) => {
              const id = s.id || s._id;
              const online = s.connection_status === 'online';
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
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#1C2B40' }}>{s.student_name}</div>
                      <div style={{ fontSize: '0.76rem', color: '#68778A', fontFamily: "'JetBrains Mono', monospace" }}>
                        {s.student_identifier}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        padding: '0.14rem 0.5rem',
                        borderRadius: '9999px',
                        background: online ? '#ECFDF5' : '#FEF2F2',
                        color: online ? '#15803D' : '#B91C1C',
                        border: `1px solid ${online ? '#BBF7D0' : '#FECACA'}`,
                      }}
                    >
                      {online ? 'Online' : 'Offline'}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: '#68778A' }}>{getProgress(s)}</div>

                  <button
                    type="button"
                    onClick={() => setDetailStudent(s)}
                    className="touch-btn"
                    style={{ width: '100%', border: '1px solid #E1E8F0', background: '#FFFFFF', color: '#3478B9', fontSize: '0.82rem' }}
                  >
                    <Eye size={14} /> View Details
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      <Modal
        isOpen={Boolean(detailStudent)}
        onClose={() => setDetailStudent(null)}
        title="Student Summary"
        maxWidth="460px"
      >
        {detailStudent && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', fontSize: '0.86rem' }}>
            <div><strong>Name:</strong> {detailStudent.student_name}</div>
            <div><strong>Roll Number:</strong> <code>{detailStudent.student_identifier}</code></div>
            <div><strong>Examination:</strong> {selectedExam?.title || '—'}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Laptop size={15} color="#3478B9" />
              <span>{detailStudent.device_name || 'Student Device'}</span>
            </div>
            <div><strong>Status:</strong> {detailStudent.connection_status === 'online' ? 'Online' : 'Offline'}</div>
            <div><strong>Progress:</strong> {getProgress(detailStudent)}</div>
            <div><strong>Joined (IST):</strong> {formatISTDateTime(detailStudent.registered_at)}</div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StudentsPage;
