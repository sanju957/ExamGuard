import React, { useState, useEffect } from 'react';
import { Sparkles, Plus, Trash2, AlertCircle, CheckCircle2, Calendar, Zap } from 'lucide-react';
import Modal from '../common/Modal';
import examService from '../../services/examService';

const TRACKS = [
  { id: 'engineering', label: 'Engineering (GATE)' },
  { id: 'govt', label: 'Govt Competitive (PYQs)' },
  { id: 'custom', label: 'Custom' },
];

const SUBJECTS_BY_TRACK = {
  engineering: [
    'Data Structures & Algorithms',
    'Operating Systems',
    'DBMS',
    'Computer Networks',
    'Digital Logic',
    'Engineering Mathematics',
  ],
  govt: [
    'Polity & Constitution',
    'History & Geography',
    'Quantitative Aptitude',
    'Logical Reasoning',
    'General Science',
  ],
};

const QUESTION_COUNTS = [5, 10, 15];
const DURATIONS = [15, 30, 60];
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const buildDefaultTitle = (track, subject) => {
  const cleanSubject = (subject || '').trim();
  if (track === 'engineering') return `GATE Practice: ${cleanSubject || 'Engineering'}`;
  if (track === 'govt') return `Govt PYQ: ${cleanSubject || 'General Studies'}`;
  return cleanSubject ? `Exam: ${cleanSubject}` : '';
};

export const ExamBuilderModal = ({ isOpen, onClose, onCreated }) => {
  const [track, setTrack] = useState('engineering');
  const [subject, setSubject] = useState(SUBJECTS_BY_TRACK.engineering[0]);
  const [title, setTitle] = useState(buildDefaultTitle('engineering', SUBJECTS_BY_TRACK.engineering[0]));
  const [titleManuallyEdited, setTitleManuallyEdited] = useState(false);
  const [questionCount, setQuestionCount] = useState(10);
  const [duration, setDuration] = useState(30);
  const [startMode, setStartMode] = useState('now'); // 'now' | 'later'
  const [scheduledStart, setScheduledStart] = useState('');

  const [questions, setQuestions] = useState([]);
  const [sourceLabel, setSourceLabel] = useState('');
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const defaultTrack = 'engineering';
      const defaultSubj = SUBJECTS_BY_TRACK.engineering[0];
      setTrack(defaultTrack);
      setSubject(defaultSubj);
      setTitle(buildDefaultTitle(defaultTrack, defaultSubj));
      setTitleManuallyEdited(false);
      setQuestionCount(10);
      setDuration(30);
      setStartMode('now');
      setScheduledStart('');
      setQuestions([]);
      setSourceLabel('');
      setModalError('');
    }
  }, [isOpen]);

  const handleTrackChange = (nextTrack) => {
    setTrack(nextTrack);
    const nextSubject =
      nextTrack === 'custom'
        ? ''
        : (SUBJECTS_BY_TRACK[nextTrack]?.[0] || '');
    setSubject(nextSubject);
    if (!titleManuallyEdited) {
      setTitle(buildDefaultTitle(nextTrack, nextSubject));
    }
    setQuestions([]);
    setSourceLabel('');
    setModalError('');
  };

  const handleSubjectChange = (nextSubject) => {
    setSubject(nextSubject);
    if (!titleManuallyEdited) {
      setTitle(buildDefaultTitle(track, nextSubject));
    }
  };

  const handleLoadQuestions = async () => {
    setModalError('');
    if (track === 'custom' && !subject.trim()) {
      setModalError('Please enter a subject name or click "+ Add Question" directly.');
      return;
    }

    setIsLoadingQuestions(true);
    try {
      const res = await examService.generateQuestions({
        track,
        subject: subject.trim() || 'General',
        count: questionCount,
      });
      const loaded = Array.isArray(res?.questions) ? res.questions : [];
      setQuestions(loaded);
      setSourceLabel(res?.source === 'gemini' ? 'Live Generated PYQs' : track === 'engineering' ? 'GATE PYQ Bank' : track === 'govt' ? 'Govt PYQ Bank' : 'Question Bank');
    } catch (err) {
      setModalError(err.problem?.detail || err.message || 'Could not load questions.');
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const handleQuestionChange = (idx, field, value) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, [field]: value } : q)));
  };

  const handleOptionChange = (qIdx, optIdx, value) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOpts = [...(q.options || ['', '', '', ''])];
        nextOpts[optIdx] = value;
        return { ...q, options: nextOpts };
      })
    );
  };

  const handleAddQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        question: '',
        options: ['', '', '', ''],
        correct_index: 0,
        tag: track === 'engineering' ? '[GATE Practice]' : track === 'govt' ? '[Govt PYQ]' : '[Custom]',
        explanation: '',
      },
    ]);
  };

  const handleRemoveQuestion = (idx) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setModalError('');

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setModalError('Please enter an exam title.');
      return;
    }

    let scheduledStartIso = null;
    if (startMode === 'later') {
      if (!scheduledStart) {
        setModalError('Please pick a scheduled IST date & time or switch to Start Immediately.');
        return;
      }
      // Interpret datetime-local explicitly as IST (+05:30)
      const istIso = scheduledStart.length === 16 ? `${scheduledStart}:00+05:30` : `${scheduledStart}+05:30`;
      const parsed = new Date(istIso);
      if (isNaN(parsed.getTime())) {
        setModalError('Please provide a valid scheduled date and time.');
        return;
      }
      scheduledStartIso = parsed.toISOString();
    }

    const sanitizedQuestions = questions
      .filter((q) => q.question && q.question.trim().length >= 2)
      .map((q) => ({
        question: q.question.trim(),
        options: (q.options || ['', '', '', '']).map((o) => String(o || '').trim() || 'Option'),
        correct_index: Number(q.correct_index) || 0,
        tag: q.tag || undefined,
        explanation: String(q.explanation || '').trim(),
      }));

    const payload = {
      title: trimmedTitle,
      duration,
      track,
      subject: subject.trim() || 'General',
      num_questions: sanitizedQuestions.length > 0 ? sanitizedQuestions.length : questionCount,
      difficulty_level: track === 'engineering' ? 'gate' : 'semester',
      questions: sanitizedQuestions,
      scheduled_start: scheduledStartIso,
    };

    if (scheduledStartIso) {
      payload.start_time = scheduledStartIso;
    }

    setIsSubmitting(true);
    try {
      const created = await examService.createExam(payload);
      if (onCreated) await onCreated(created);
      onClose();
    } catch (err) {
      let errMsg = err.problem?.detail || err.data?.detail || err.message || 'Failed to create exam.';
      if (Array.isArray(err.data?.detail)) {
        errMsg = err.data.detail.map((d) => d.msg || `${d.loc?.join('.')} invalid`).join(', ');
      }
      setModalError(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const pillStyle = (active) => ({
    padding: '0.45rem 0.9rem',
    borderRadius: '8px',
    border: active ? '1px solid #0284C7' : '1px solid #E2E8F0',
    background: active ? '#E0F2FE' : '#FFFFFF',
    color: active ? '#0369A1' : '#475569',
    fontSize: '0.84rem',
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.15s ease',
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New Examination" maxWidth="720px">
      {modalError && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.7rem 0.9rem',
            borderRadius: '8px',
            background: 'var(--danger-light)',
            border: '1px solid #FECACA',
            color: 'var(--danger-text)',
            fontSize: '0.85rem',
            marginBottom: '1rem',
          }}
        >
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{modalError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        {/* 1. Exam Track (3 clean pills) */}
        <div>
          <label className="form-label" style={{ marginBottom: '0.45rem', display: 'block' }}>
            Exam Track
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {TRACKS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleTrackChange(t.id)}
                style={pillStyle(track === t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Subject Selector */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor="builder_subject">
            Subject
          </label>
          {track === 'custom' ? (
            <input
              id="builder_subject"
              type="text"
              className="form-control"
              placeholder="Enter subject name (e.g. Physics, Java Programming)"
              value={subject}
              onChange={(e) => handleSubjectChange(e.target.value)}
            />
          ) : (
            <select
              id="builder_subject"
              className="form-control"
              value={subject}
              onChange={(e) => handleSubjectChange(e.target.value)}
            >
              {(SUBJECTS_BY_TRACK[track] || []).map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* 3. Exam Title */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor="builder_title">
            Exam Title
          </label>
          <input
            id="builder_title"
            type="text"
            required
            minLength={2}
            maxLength={200}
            className="form-control"
            placeholder="e.g. GATE Practice: Data Structures & Algorithms"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setTitleManuallyEdited(true);
            }}
          />
        </div>

        {/* 4. Quick Setup Row */}
        <div
          style={{
            padding: '0.95rem 1rem',
            borderRadius: '10px',
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'flex-start' }}>
            <div>
              <span className="form-label" style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.78rem' }}>
                Questions
              </span>
              <div style={{ display: 'flex', gap: '0.35rem' }}>
                {QUESTION_COUNTS.map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    style={pillStyle(questionCount === cnt)}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="form-label" style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.78rem' }}>
                Duration
              </span>
              <div style={{ display: 'flex', gap: '0.35rem' }}>
                {DURATIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDuration(mins)}
                    style={pillStyle(duration === mins)}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="form-label" style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.78rem' }}>
                Start Mode
              </span>
              <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setStartMode('now')}
                  style={{ ...pillStyle(startMode === 'now'), display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  <Zap size={13} />
                  Start Immediately
                </button>
                <button
                  type="button"
                  onClick={() => setStartMode(startMode === 'later' ? 'now' : 'later')}
                  style={{ ...pillStyle(startMode === 'later'), display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  <Calendar size={13} />
                  Schedule later
                </button>
              </div>
            </div>
          </div>

          {startMode === 'later' && (
            <div className="form-group" style={{ marginBottom: 0, maxWidth: '300px' }}>
              <label className="form-label" htmlFor="builder_scheduled_start" style={{ fontSize: '0.78rem' }}>
                Scheduled Start (IST)
              </label>
              <input
                id="builder_scheduled_start"
                type="datetime-local"
                className="form-control"
                value={scheduledStart}
                onChange={(e) => setScheduledStart(e.target.value)}
              />
            </div>
          )}
        </div>

        {/* One-Click Question Loader */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleLoadQuestions}
            disabled={isLoadingQuestions}
            style={{ background: '#0284C7', borderColor: '#0284C7', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Sparkles size={15} />
            <span>{isLoadingQuestions ? 'Loading Questions...' : 'Load Questions'}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleAddQuestion}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Plus size={14} />
            <span>Add Question</span>
          </button>

          {sourceLabel && (
            <span style={{ fontSize: '0.76rem', color: '#0369A1', fontWeight: 600 }}>
              {sourceLabel} &bull; {questions.length} loaded
            </span>
          )}
        </div>

        {/* Compact Editable Question Preview */}
        {questions.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0F172A', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckCircle2 size={15} color="#16A34A" />
                Preview &amp; Edit Questions ({questions.length})
              </span>
            </div>

            <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.6rem', paddingRight: '0.2rem' }}>
              {questions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  style={{
                    padding: '0.75rem',
                    borderRadius: '8px',
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0F172A' }}>
                        Q{qIdx + 1}
                      </span>
                      {q.tag && (
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 600,
                            padding: '0.1rem 0.45rem',
                            borderRadius: '9999px',
                            background: '#E0F2FE',
                            color: '#0369A1',
                          }}
                        >
                          {q.tag}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(qIdx)}
                      style={{ color: '#DC2626', fontSize: '0.72rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  </div>

                  <input
                    type="text"
                    className="form-control"
                    placeholder="Question text..."
                    value={q.question}
                    onChange={(e) => handleQuestionChange(qIdx, 'question', e.target.value)}
                    style={{ fontSize: '0.82rem', padding: '0.4rem 0.65rem' }}
                  />

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
                    {(q.options || ['', '', '', '']).slice(0, 4).map((opt, optIdx) => (
                      <div key={optIdx} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <input
                          type="radio"
                          name={`correct_${qIdx}`}
                          checked={Number(q.correct_index) === optIdx}
                          onChange={() => handleQuestionChange(qIdx, 'correct_index', optIdx)}
                        />
                        <span style={{ fontSize: '0.74rem', fontWeight: 700, color: Number(q.correct_index) === optIdx ? '#166534' : '#64748B' }}>
                          {OPTION_LETTERS[optIdx]}
                        </span>
                        <input
                          type="text"
                          className="form-control"
                          value={opt}
                          placeholder={`Option ${OPTION_LETTERS[optIdx]}`}
                          onChange={(e) => handleOptionChange(qIdx, optIdx, e.target.value)}
                          style={{ fontSize: '0.78rem', padding: '0.3rem 0.5rem' }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', paddingTop: '0.85rem', borderTop: '1px solid #E2E8F0' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSubmitting}
            id="btn-submit-exam"
            style={{ background: '#0284C7', borderColor: '#0284C7', fontWeight: 600 }}
          >
            {isSubmitting ? 'Launching...' : 'Create & Launch Exam'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ExamBuilderModal;
