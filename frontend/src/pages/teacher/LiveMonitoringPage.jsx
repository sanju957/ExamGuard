import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, RefreshCw, AlertTriangle, Eye, Clock, Copy, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import examService from '../../services/examService';
import { ExamWebSocketClient } from '../../services/websocketService';
import Modal from '../../components/common/Modal';
import { formatISTDateTime, formatISTTime } from '../../utils/formatIST';

export const LiveMonitoringPage = () => {
  const { token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedExamId = searchParams.get('exam_id') || '';

  const [exams, setExams] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [events, setEvents] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('reconnecting');
  const [loading, setLoading] = useState(true);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const wsRef = useRef(null);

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

  const fetchMonitoringData = async (examId) => {
    if (!examId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [studs, evs, alts] = await Promise.all([
        examService.listExamStudents(examId).catch(() => []),
        examService.listExamEvents(examId, 0, 200).catch(() => []),
        examService.listExamAlerts(examId, null, null, 0, 100).catch(() => []),
      ]);
      setCandidates(Array.isArray(studs) ? studs : []);
      setEvents(Array.isArray(evs) ? evs : []);
      setAlerts(Array.isArray(alts) ? alts : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedExamId) {
      setLoading(false);
      return;
    }
    fetchMonitoringData(selectedExamId);

    if (wsRef.current) {
      wsRef.current.disconnect();
      wsRef.current = null;
    }

    if (token) {
      const client = new ExamWebSocketClient(selectedExamId, token, {
        onStatusChange: (status) => {
          setConnectionStatus(status === 'connected' ? 'connected' : 'reconnecting');
        },
        onMessage: (msg) => {
          if (msg?.event === 'student_joined' && msg?.data) {
            const incoming = msg.data;
            const inId = incoming.id || incoming._id;
            setCandidates((prev) => {
              const exists = prev.some((c) => (c.id || c._id) === inId);
              if (exists) {
                return prev.map((c) => ((c.id || c._id) === inId ? { ...c, ...incoming } : c));
              }
              return [incoming, ...prev];
            });
          } else if (msg?.event === 'device_status_updated' && msg?.data) {
            const updated = msg.data;
            const upId = updated.id || updated._id;
            setCandidates((prev) =>
              prev.map((c) => ((c.id || c._id) === upId ? { ...c, ...updated } : c))
            );
          } else if ((msg?.event === 'monitoring_event' || msg?.type === 'monitoring_event') && msg?.data) {
            const ev = msg.data;
            setEvents((prev) => [ev, ...prev.slice(0, 199)]);
            setCandidates((prev) =>
              prev.map((c) => {
                const cId = c.id || c._id;
                if (cId === ev.student_id || c.student_identifier === ev.student_id) {
                  return {
                    ...c,
                    connection_status: 'online',
                    last_seen: ev.timestamp || new Date().toISOString(),
                  };
                }
                return c;
              })
            );
          } else if ((msg?.event === 'alert_created' || msg?.type === 'alert') && msg?.data) {
            const incomingAlert = msg.data;
            setAlerts((prev) => [incomingAlert, ...prev.slice(0, 199)]);
          }
        },
      });
      client.connect();
      wsRef.current = client;
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.disconnect();
        wsRef.current = null;
      }
    };
  }, [selectedExamId, token]);

  const selectedExam = exams.find((e) => (e.id || e._id) === selectedExamId);
  const onlineCount = candidates.filter((c) => c.connection_status === 'online').length;
  const offlineCount = Math.max(0, candidates.length - onlineCount);

  const getCandidateAlerts = (c) => {
    const id = c.id || c._id;
    return alerts.filter((a) => a.student_id === id || a.student_id === c.student_identifier);
  };

  const getCandidateEvents = (c) => {
    const id = c.id || c._id;
    return events.filter((e) => e.student_id === id || e.student_id === c.student_identifier);
  };

  const getLastActivity = (c) => {
    const cEvents = getCandidateEvents(c);
    if (cEvents.length > 0 && cEvents[0].timestamp) return formatISTTime(cEvents[0].timestamp);
    return formatISTTime(c.last_seen || c.registered_at);
  };

  const handleCopyCode = () => {
    if (!selectedExam?.exam_code) return;
    navigator.clipboard?.writeText(selectedExam.exam_code).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Page Title */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#17243A', margin: 0 }}>
            Candidate Monitoring
          </h1>
          <p style={{ fontSize: '0.84rem', color: '#64748B', margin: '0.15rem 0 0' }}>
            Real-time candidate participation, connection status, and IST alert log.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchMonitoringData(selectedExamId)}
          className="touch-btn"
          style={{ padding: '0 0.9rem', border: '1px solid #DCEBFF', background: '#FFFFFF', color: '#0B3268' }}
        >
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Top Controls Bar */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #DCEBFF',
          borderRadius: '14px',
          padding: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem' }}>
          <select
            aria-label="Select examination"
            value={selectedExamId}
            onChange={(e) => setSearchParams({ exam_id: e.target.value })}
            className="form-control touch-select"
            style={{ flex: '1 1 240px', fontWeight: 600 }}
          >
            {exams.length === 0 && <option value="">No examinations available</option>}
            {exams.map((ex) => (
              <option key={ex.id || ex._id} value={ex.id || ex._id}>
                {ex.title} {ex.exam_code ? `(${ex.exam_code})` : ''}
              </option>
            ))}
          </select>

          {selectedExam?.exam_code && (
            <button
              type="button"
              onClick={handleCopyCode}
              className="touch-btn"
              style={{
                padding: '0 0.85rem',
                background: '#DCEBFF',
                color: '#0B3268',
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 700,
              }}
            >
              {copiedCode ? <Check size={14} color="#15803D" /> : <Copy size={14} />}
              <span>{selectedExam.exam_code}</span>
            </button>
          )}

          <span
            style={{
              minHeight: '36px',
              padding: '0 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.78rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: connectionStatus === 'connected' ? '#ECFDF5' : '#FFFBEB',
              color: connectionStatus === 'connected' ? '#15803D' : '#B45309',
              border: `1px solid ${connectionStatus === 'connected' ? '#BBF7D0' : '#FDE68A'}`,
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '9999px',
                background: connectionStatus === 'connected' ? '#15803D' : '#B45309',
              }}
            />
            {connectionStatus === 'connected' ? 'Connected' : 'Reconnecting'}
          </span>
        </div>

        {/* Summary Pills */}
        <div className="overview-kpi-grid">
          {[
            { label: 'Total', value: candidates.length, bg: '#F2F7FF', color: '#0B3268' },
            { label: 'Online', value: onlineCount, bg: '#ECFDF5', color: '#15803D' },
            { label: 'Offline', value: offlineCount, bg: '#FEF2F2', color: '#B91C1C' },
            { label: 'Alerts', value: alerts.length, bg: '#FFFBEB', color: '#B45309' },
          ].map((pill) => (
            <div
              key={pill.label}
              style={{
                background: pill.bg,
                border: '1px solid #DCEBFF',
                borderRadius: '10px',
                padding: '0.6rem 0.85rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B' }}>{pill.label}</span>
              <span style={{ fontSize: '1.05rem', fontWeight: 700, color: pill.color }}>{pill.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Candidate List */}
      {loading ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #DCEBFF', borderRadius: '14px', padding: '2.5rem', textAlign: 'center', color: '#64748B', fontSize: '0.88rem' }}>
          Loading candidate status...
        </div>
      ) : candidates.length === 0 ? (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #DCEBFF',
            borderRadius: '14px',
            padding: '2.5rem 1rem',
            textAlign: 'center',
          }}
        >
          <Users size={36} color="#0B3268" style={{ opacity: 0.35, marginBottom: '0.6rem' }} />
          <p style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: '#17243A' }}>
            No candidates are currently participating.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Clean Table */}
          <div className="desktop-table-wrap">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Candidate Name</th>
                  <th>USN</th>
                  <th>Examination</th>
                  <th>Status</th>
                  <th>Last Activity</th>
                  <th>Alert Information</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((c) => {
                  const id = c.id || c._id;
                  const online = c.connection_status === 'online';
                  const cAlerts = getCandidateAlerts(c);
                  const latestAlert = cAlerts[0];
                  return (
                    <tr key={id}>
                      <td style={{ fontWeight: 600, color: '#17243A' }}>{c.student_name}</td>
                      <td>
                        <code style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem', color: '#0B3268' }}>
                          {c.student_identifier}
                        </code>
                      </td>
                      <td style={{ fontSize: '0.82rem', color: '#64748B' }}>{selectedExam?.title || '—'}</td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '0.18rem 0.6rem',
                            borderRadius: '9999px',
                            background: online ? '#ECFDF5' : '#FEF2F2',
                            color: online ? '#15803D' : '#B91C1C',
                          }}
                        >
                          {online ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                        {getLastActivity(c)}
                      </td>
                      <td>
                        {cAlerts.length === 0 ? (
                          <span style={{ fontSize: '0.76rem', color: '#15803D', fontWeight: 500 }}>No alerts</span>
                        ) : (
                          <span style={{ fontSize: '0.74rem', fontWeight: 600, padding: '0.15rem 0.5rem', borderRadius: '9999px', background: '#FFFBEB', color: '#B45309' }}>
                            {cAlerts.length} &bull; {latestAlert?.alert_type || 'Alert'}
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedCandidate(c)}
                          className="touch-btn"
                          style={{
                            minHeight: '36px',
                            padding: '0 0.75rem',
                            borderRadius: '8px',
                            border: '1px solid #0B3268',
                            background: '#FFFFFF',
                            color: '#0B3268',
                            fontSize: '0.8rem',
                          }}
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

          {/* Mobile Stacked Cards */}
          <div className="mobile-cards-wrap">
            {candidates.map((c) => {
              const id = c.id || c._id;
              const online = c.connection_status === 'online';
              const cAlerts = getCandidateAlerts(c);
              return (
                <div
                  key={id}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #DCEBFF',
                    borderRadius: '12px',
                    padding: '0.9rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.94rem', color: '#17243A' }}>{c.student_name}</div>
                      <div style={{ fontSize: '0.76rem', color: '#0B3268', fontFamily: "'JetBrains Mono', monospace" }}>
                        {c.student_identifier}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        padding: '0.16rem 0.55rem',
                        borderRadius: '9999px',
                        background: online ? '#ECFDF5' : '#FEF2F2',
                        color: online ? '#15803D' : '#B91C1C',
                      }}
                    >
                      {online ? 'Online' : 'Offline'}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.78rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Clock size={13} /> Last activity: {getLastActivity(c)}
                  </div>

                  <div style={{ fontSize: '0.78rem', color: cAlerts.length > 0 ? '#B45309' : '#15803D', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <AlertTriangle size={13} />
                    {cAlerts.length === 0 ? 'No alerts recorded' : `${cAlerts.length} alert(s) logged`}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedCandidate(c)}
                    className="touch-btn"
                    style={{ width: '100%', background: '#0B3268', color: '#FFFFFF', fontSize: '0.84rem' }}
                  >
                    View Details
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Candidate Detail Modal */}
      <Modal
        isOpen={Boolean(selectedCandidate)}
        onClose={() => setSelectedCandidate(null)}
        title="Candidate Monitoring Details"
        maxWidth="560px"
      >
        {selectedCandidate && (() => {
          const cAlerts = getCandidateAlerts(selectedCandidate);
          const cEvents = getCandidateEvents(selectedCandidate);
          const online = selectedCandidate.connection_status === 'online';
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div
                style={{
                  background: '#F2F7FF',
                  border: '1px solid #DCEBFF',
                  borderRadius: '10px',
                  padding: '0.85rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#17243A' }}>
                    {selectedCandidate.student_name}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#0B3268', fontFamily: "'JetBrains Mono', monospace" }}>
                    {selectedCandidate.student_identifier} &bull; {selectedCandidate.device_name || 'Client Device'}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    padding: '0.2rem 0.6rem',
                    borderRadius: '9999px',
                    background: online ? '#ECFDF5' : '#FEF2F2',
                    color: online ? '#15803D' : '#B91C1C',
                  }}
                >
                  {online ? 'Online' : 'Offline'}
                </span>
              </div>

              <div>
                <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0B3268', margin: '0 0 0.5rem' }}>
                  Alerts ({cAlerts.length})
                </h3>
                {cAlerts.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0 }}>
                    No integrity alerts recorded for this candidate.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', maxHeight: '200px', overflowY: 'auto' }}>
                    {cAlerts.map((a) => (
                      <div key={a.id || a._id} style={{ padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #FDE68A', background: '#FFFBEB', fontSize: '0.8rem' }}>
                        <div style={{ fontWeight: 600, color: '#B45309' }}>{a.alert_type}</div>
                        <div style={{ color: '#17243A' }}>{a.message}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '0.15rem' }}>{formatISTDateTime(a.timestamp)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0B3268', margin: '0 0 0.5rem' }}>
                  Activity Log ({cEvents.length})
                </h3>
                {cEvents.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0 }}>
                    No telemetry events logged yet.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '180px', overflowY: 'auto' }}>
                    {cEvents.slice(0, 20).map((ev, idx) => (
                      <div key={ev.id || ev._id || idx} style={{ padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '0.78rem', display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                        <span style={{ color: '#17243A' }}>{ev.description || ev.event_type}</span>
                        <span style={{ color: '#64748B', whiteSpace: 'nowrap' }}>{formatISTTime(ev.timestamp)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};

export default LiveMonitoringPage;
