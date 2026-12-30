import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Printer, BarChart2 } from 'lucide-react';
import examService from '../../services/examService';
import { formatISTDateTime } from '../../utils/formatIST';

export const ReportsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedExamId = searchParams.get('exam_id') || '';

  const [exams, setExams] = useState([]);
  const [examResults, setExamResults] = useState(null);
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    if (!selectedExamId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    examService
      .getExamResults(selectedExamId)
      .then((data) => setExamResults(data || null))
      .catch(() => setExamResults(null))
      .finally(() => setLoading(false));
  }, [selectedExamId]);

  const rows = examResults?.results || [];
  const selectedExam = exams.find((e) => (e.id || e._id) === selectedExamId);

  const handleExportCsv = () => {
    const headers = ['Student Name', 'Roll Number', 'Marks Scored', 'Total Questions', 'Percentage', 'Status', 'Submitted (IST)'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.map(esc).join(','),
      ...rows.map((r) => [
        r.student_name,
        r.usn,
        r.correct_count,
        r.total_questions,
        `${r.score_percentage}%`,
        r.score_percentage >= 40 ? 'Pass' : 'Fail',
        formatISTDateTime(r.submitted_at),
      ].map(esc).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Report_${selectedExam?.exam_code || 'Exam'}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const passCount = rows.filter((r) => r.score_percentage >= 40).length;
  const passRate = rows.length > 0 ? Math.round((passCount / rows.length) * 100) : 0;
  const avgScore = examResults?.average_score ?? 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="no-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
            Reports &amp; Results
          </h1>
          <p style={{ fontSize: '0.84rem', color: '#68778A', margin: '0.15rem 0 0' }}>
            Examination performance, scores, and exportable reports.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => window.print()}
            className="touch-btn"
            style={{ padding: '0 0.9rem', border: '1px solid #E1E8F0', background: '#FFFFFF', color: '#1C2B40' }}
          >
            <Printer size={15} />
            <span>Print / PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={rows.length === 0}
            className="touch-btn"
            style={{ padding: '0 0.9rem', background: '#3478B9', color: '#FFFFFF', opacity: rows.length === 0 ? 0.6 : 1 }}
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Exam Filter */}
      <div className="no-print" style={{ background: '#FFFFFF', border: '1px solid #E1E8F0', borderRadius: '12px', padding: '0.75rem' }}>
        <select
          value={selectedExamId}
          onChange={(e) => setSearchParams({ exam_id: e.target.value })}
          className="form-control touch-select"
        >
          {exams.length === 0 && <option value="">No examinations available</option>}
          {exams.map((ex) => (
            <option key={ex.id || ex._id} value={ex.id || ex._id}>
              {ex.title} {ex.exam_code ? `(${ex.exam_code})` : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Summary Strip */}
      <div className="overview-kpi-grid">
        {[
          { label: 'Submissions', value: rows.length },
          { label: 'Average Score', value: `${avgScore}%` },
          { label: 'Pass Rate', value: `${passRate}%` },
          { label: 'Total Questions', value: examResults?.total_questions ?? selectedExam?.question_count ?? 0 },
        ].map((stat) => (
          <div
            key={stat.label}
            style={{
              background: '#FFFFFF',
              border: '1px solid #E1E8F0',
              borderRadius: '12px',
              padding: '0.875rem',
            }}
          >
            <div style={{ fontSize: '0.76rem', fontWeight: 500, color: '#68778A' }}>{stat.label}</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 600, color: '#1C2B40', marginTop: '0.25rem' }}>{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Lightweight Subject-wise Horizontal Progress Bars */}
      <div style={{ background: '#FFFFFF', border: '1px solid #E1E8F0', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <BarChart2 size={16} color="#3478B9" />
          <h2 style={{ fontSize: '0.94rem', fontWeight: 600, color: '#1C2B40', margin: 0 }}>
            Subject Performance
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.25rem' }}>
              <span style={{ color: '#1C2B40', fontWeight: 500 }}>{selectedExam?.subject || 'Selected Examination'}</span>
              <span style={{ color: '#3478B9', fontWeight: 600 }}>{avgScore}% avg</span>
            </div>
            <div style={{ height: '10px', borderRadius: '9999px', background: '#EAF2FA', overflow: 'hidden' }}>
              <div style={{ width: `${Math.min(100, Math.max(0, avgScore))}%`, height: '100%', background: '#3478B9', borderRadius: '9999px', transition: 'width 0.3s ease' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Results Table (Desktop) / Cards (Mobile) */}
      {loading ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E1E8F0', borderRadius: '12px', padding: '3rem', display: 'flex', justifyContent: 'center' }}>
          <div className="loading-spinner" />
        </div>
      ) : rows.length === 0 ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E1E8F0', borderRadius: '12px', padding: '2.5rem 1rem', textAlign: 'center', color: '#68778A', fontSize: '0.86rem' }}>
          No student submissions recorded for this examination yet.
        </div>
      ) : (
        <>
          <div className="desktop-table-wrap">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Roll Number</th>
                  <th>Marks</th>
                  <th>Percentage</th>
                  <th>Result</th>
                  <th>Submitted (IST)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const passed = r.score_percentage >= 40;
                  return (
                    <tr key={r.id || r.usn}>
                      <td style={{ fontWeight: 600, color: '#1C2B40' }}>{r.student_name}</td>
                      <td>
                        <code style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.78rem', color: '#68778A' }}>
                          {r.usn}
                        </code>
                      </td>
                      <td style={{ color: '#1C2B40', fontWeight: 500 }}>
                        {r.correct_count} / {r.total_questions}
                      </td>
                      <td style={{ color: '#3478B9', fontWeight: 600 }}>{r.score_percentage}%</td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '0.16rem 0.55rem',
                            borderRadius: '9999px',
                            background: passed ? '#ECFDF5' : '#FEF2F2',
                            color: passed ? '#15803D' : '#B91C1C',
                            border: `1px solid ${passed ? '#BBF7D0' : '#FECACA'}`,
                          }}
                        >
                          {passed ? 'Pass' : 'Fail'}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.78rem', color: '#68778A', whiteSpace: 'nowrap' }}>
                        {formatISTDateTime(r.submitted_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards-wrap">
            {rows.map((r) => {
              const passed = r.score_percentage >= 40;
              return (
                <div
                  key={r.id || r.usn}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #E1E8F0',
                    borderRadius: '12px',
                    padding: '0.9rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1C2B40' }}>{r.student_name}</div>
                    <div style={{ fontSize: '0.76rem', color: '#68778A' }}>
                      {r.usn} &bull; {r.correct_count}/{r.total_questions}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#3478B9' }}>{r.score_percentage}%</div>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        padding: '0.1rem 0.45rem',
                        borderRadius: '9999px',
                        background: passed ? '#ECFDF5' : '#FEF2F2',
                        color: passed ? '#15803D' : '#B91C1C',
                        border: `1px solid ${passed ? '#BBF7D0' : '#FECACA'}`,
                      }}
                    >
                      {passed ? 'Pass' : 'Fail'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default ReportsPage;
