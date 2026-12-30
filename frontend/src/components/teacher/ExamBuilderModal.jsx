import React, { useState, useEffect } from 'react';
import { Sparkles, Plus, Trash2, AlertCircle, CheckCircle2, Calendar, Zap, Pencil } from 'lucide-react';
import Modal from '../common/Modal';
import examService from '../../services/examService';

const TRACKS = [
  { id: 'engineering', label: 'Engineering (GATE)' },
  { id: 'govt', label: 'Govt Competitive (PYQs)' },
  { id: 'custom', label: 'Custom' },
];

const FALLBACK_SYLLABUS = {
  engineering: {
    'Data Structures & Algorithms': [
      'All Topics (Full Subject)',
      'Unit 1: Arrays, Strings & Time/Space Complexity',
      'Unit 2: Linked Lists, Stacks & Queues',
      'Unit 3: Trees, BST, AVL & Heaps',
      'Unit 4: Graphs, BFS/DFS, Shortest Paths & MST',
      'Unit 5: Searching, Sorting & Hashing',
      'Unit 6: Recursion, Greedy & Dynamic Programming',
    ],
    'Operating Systems': [
      'All Topics (Full Subject)',
      'Unit 1: Processes, Threads & CPU Scheduling',
      'Unit 2: Process Synchronization, Mutex & Semaphores',
      'Unit 3: Deadlocks & Banker\'s Algorithm',
      'Unit 4: Memory Management, Paging & Segmentation',
      'Unit 5: Virtual Memory & Page Replacement',
      'Unit 6: File Systems & Disk Scheduling',
    ],
    'Database Management Systems (DBMS)': [
      'All Topics (Full Subject)',
      'Unit 1: ER Model & Relational Algebra',
      'Unit 2: SQL Queries, Joins & Subqueries',
      'Unit 3: Functional Dependencies & Normalization (1NF–BCNF)',
      'Unit 4: Transactions, ACID & Concurrency Control',
      'Unit 5: File Organization, Indexing & B/B+ Trees',
    ],
    'Computer Networks': [
      'All Topics (Full Subject)',
      'Unit 1: OSI/TCP-IP Models & Data Link Framing/Error Control',
      'Unit 2: IPv4/IPv6 Addressing, CIDR & Subnetting',
      'Unit 3: Routing Algorithms (RIP, OSPF, BGP) & Network Layer',
      'Unit 4: TCP, UDP, Flow & Congestion Control',
      'Unit 5: Application Layer (DNS, HTTP, SMTP) & Network Security',
    ],
    'Digital Logic & Computer Organization': [
      'All Topics (Full Subject)',
      'Unit 1: Number Systems, Boolean Algebra & K-Maps',
      'Unit 2: Combinational Circuits (MUX, Decoders, Adders)',
      'Unit 3: Sequential Circuits (Flip-Flops, Registers, Counters)',
      'Unit 4: CPU Architecture, Addressing Modes & Pipelining',
      'Unit 5: Cache Mapping, Memory Hierarchy & I/O',
    ],
    'Theory of Computation & Compiler Design': [
      'All Topics (Full Subject)',
      'Unit 1: Finite Automata (DFA/NFA) & Regular Languages',
      'Unit 2: Context-Free Grammars & Pushdown Automata',
      'Unit 3: Turing Machines & Undecidability',
      'Unit 4: Lexical Analysis & Top-Down/Bottom-Up Parsing',
      'Unit 5: Syntax-Directed Translation & Code Optimization',
    ],
    'Discrete & Engineering Mathematics': [
      'All Topics (Full Subject)',
      'Unit 1: Propositional & Predicate Logic',
      'Unit 2: Sets, Relations, Functions & Lattices',
      'Unit 3: Graph Theory & Combinatorics',
      'Unit 4: Linear Algebra, Eigenvalues & Matrices',
      'Unit 5: Calculus, Differential Equations & Probability',
    ],
    'Object-Oriented Programming & Software Engg': [
      'All Topics (Full Subject)',
      'Unit 1: OOP Principles (Encapsulation, Inheritance, Polymorphism)',
      'Unit 2: C/C++ Pointers, Memory Allocation & Structures',
      'Unit 3: SDLC Models, Agile & Requirements Engineering',
      'Unit 4: Software Testing, UML Diagrams & Quality Metrics',
    ],
  },
  govt: {
    'Polity & Constitution': [
      'All Topics',
      'Fundamental Rights & DPSP',
      'Parliament & President',
      'Judiciary & Constitutional Bodies',
      'Amendments & Articles',
    ],
    'History & Geography': [
      'All Topics',
      'Ancient & Medieval India',
      'Modern Freedom Struggle',
      'Indian Physical Geography',
      'Rivers, Climate & Resources',
    ],
    'Quantitative Aptitude': [
      'All Topics',
      'Percentage, Profit & Loss',
      'Time, Speed, Distance & Work',
      'Ratio, Average & Number System',
      'Algebra, Geometry & Data Interpretation',
    ],
    'Logical Reasoning': [
      'All Topics',
      'Coding-Decoding & Series',
      'Blood Relations & Direction',
      'Syllogism & Seating Arrangement',
      'Puzzles & Analytical Reasoning',
    ],
    'General Science': [
      'All Topics',
      'Physics in Everyday Life',
      'Chemistry & Elements',
      'Human Biology & Diseases',
      'Environment & Space Tech',
    ],
  },
};

const QUICK_COUNTS = [10, 20, 30, 50];
const DURATIONS = [15, 30, 60, 90];
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const buildAutoTitle = (subject, topic) => {
  const s = (subject || '').trim();
  const t = (topic || '').trim();
  if (!s) return '';
  if (!t || t.toLowerCase().startsWith('all topics')) return s;
  return `${s} — ${t}`;
};

export const ExamBuilderModal = ({ isOpen, onClose, onCreated }) => {
  const [syllabus, setSyllabus] = useState(FALLBACK_SYLLABUS);
  const [track, setTrack] = useState('engineering');
  const [subject, setSubject] = useState(Object.keys(FALLBACK_SYLLABUS.engineering)[0]);
  const [topic, setTopic] = useState(FALLBACK_SYLLABUS.engineering[Object.keys(FALLBACK_SYLLABUS.engineering)[0]][0]);
  const [title, setTitle] = useState(buildAutoTitle(Object.keys(FALLBACK_SYLLABUS.engineering)[0], 'All Topics (Full Subject)'));
  const [titleManuallyEdited, setTitleManuallyEdited] = useState(false);
  const [questionCount, setQuestionCount] = useState(10);
  const [duration, setDuration] = useState(30);
  const [startMode, setStartMode] = useState('now'); // 'now' | 'later'
  const [scheduledStart, setScheduledStart] = useState('');

  const [questions, setQuestions] = useState([]);
  const [editingIdx, setEditingIdx] = useState(null);
  const [sourceLabel, setSourceLabel] = useState('');
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  // Sync syllabus from backend whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    examService
      .getSyllabus()
      .then((res) => {
        if (!active) return;
        const remote = res?.syllabus || (res?.engineering ? { engineering: res.engineering, govt: res.govt } : null);
        if (remote && remote.engineering) {
          setSyllabus(remote);
        }
      })
      .catch(() => {
        // Keep local fallback seamlessly
      });
    return () => { active = false; };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const engSubjects = Object.keys(syllabus.engineering || FALLBACK_SYLLABUS.engineering);
      const defaultSubj = engSubjects[0];
      const defaultTopics = (syllabus.engineering?.[defaultSubj] || FALLBACK_SYLLABUS.engineering[defaultSubj]);
      const defaultTop = defaultTopics?.[0] || 'All Topics (Full Subject)';
      setTrack('engineering');
      setSubject(defaultSubj);
      setTopic(defaultTop);
      setTitle(buildAutoTitle(defaultSubj, defaultTop));
      setTitleManuallyEdited(false);
      setQuestionCount(10);
      setDuration(30);
      setStartMode('now');
      setScheduledStart('');
      setQuestions([]);
      setEditingIdx(null);
      setSourceLabel('');
      setModalError('');
    }
  }, [isOpen]);

  const subjectOptions = track === 'custom' ? [] : Object.keys(syllabus[track] || FALLBACK_SYLLABUS[track] || {});
  const topicOptions = track === 'custom' ? [] : (syllabus[track]?.[subject] || []);

  const handleTrackChange = (nextTrack) => {
    setTrack(nextTrack);
    if (nextTrack === 'custom') {
      setSubject('');
      setTopic('');
      if (!titleManuallyEdited) setTitle('');
    } else {
      const nextSubjs = Object.keys(syllabus[nextTrack] || FALLBACK_SYLLABUS[nextTrack] || {});
      const firstSubj = nextSubjs[0] || '';
      const nextTopics = syllabus[nextTrack]?.[firstSubj] || [];
      const firstTopic = nextTopics[0] || '';
      setSubject(firstSubj);
      setTopic(firstTopic);
      if (!titleManuallyEdited) setTitle(buildAutoTitle(firstSubj, firstTopic));
    }
    setQuestions([]);
    setEditingIdx(null);
    setSourceLabel('');
    setModalError('');
  };

  const handleSubjectChange = (nextSubj) => {
    setSubject(nextSubj);
    if (track !== 'custom') {
      const nextTopics = syllabus[track]?.[nextSubj] || [];
      const firstTopic = nextTopics[0] || '';
      setTopic(firstTopic);
      if (!titleManuallyEdited) setTitle(buildAutoTitle(nextSubj, firstTopic));
    } else if (!titleManuallyEdited) {
      setTitle(buildAutoTitle(nextSubj, topic));
    }
  };

  const handleTopicChange = (nextTopic) => {
    setTopic(nextTopic);
    if (!titleManuallyEdited) {
      setTitle(buildAutoTitle(subject, nextTopic));
    }
  };

  const handleCountInput = (raw) => {
    if (raw === '') {
      setQuestionCount('');
      return;
    }
    const parsed = parseInt(raw, 10);
    if (!isNaN(parsed)) {
      setQuestionCount(Math.max(1, Math.min(50, parsed)));
    }
  };

  const handleLoadQuestions = async () => {
    setModalError('');
    const resolvedCount = Math.max(1, Math.min(50, parseInt(questionCount, 10) || 10));
    if (track === 'custom' && !subject.trim()) {
      setModalError('Enter a subject name or click "+ Add Question" to build manually.');
      return;
    }

    setIsLoadingQuestions(true);
    try {
      const res = await examService.generateQuestions({
        track,
        subject: subject.trim() || 'General',
        topic: topic.trim() || undefined,
        count: resolvedCount,
      });
      const loaded = Array.isArray(res?.questions) ? res.questions : [];
      setQuestions(loaded);
      setEditingIdx(null);
      setSourceLabel(
        res?.source === 'gemini'
          ? 'Live Generated PYQs'
          : res?.source === 'gemini+pyq_bank'
          ? 'Gemini + PYQ Bank'
          : track === 'engineering'
          ? 'GATE PYQ Bank'
          : track === 'govt'
          ? 'Govt PYQ Bank'
          : 'Question Bank'
      );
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
    const newIndex = questions.length;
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
    setEditingIdx(newIndex);
  };

  const handleRemoveQuestion = (idx) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
    if (editingIdx === idx) setEditingIdx(null);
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
        setModalError('Please pick a scheduled IST date & time or choose Start Now.');
        return;
      }
      const istIso = scheduledStart.length === 16 ? `${scheduledStart}:00+05:30` : `${scheduledStart}+05:30`;
      const parsed = new Date(istIso);
      if (isNaN(parsed.getTime())) {
        setModalError('Please provide a valid scheduled date and time.');
        return;
      }
      scheduledStartIso = parsed.toISOString();
    }

    const resolvedCount = Math.max(1, Math.min(50, parseInt(questionCount, 10) || 10));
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
      topic: topic.trim() || undefined,
      num_questions: sanitizedQuestions.length > 0 ? sanitizedQuestions.length : resolvedCount,
      difficulty_level: track === 'engineering' ? 'gate' : 'semester',
      questions: sanitizedQuestions,
      scheduled_start: scheduledStartIso,
    };
    if (scheduledStartIso) payload.start_time = scheduledStartIso;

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

  const pillBtnStyle = (active) => ({
    minHeight: '44px',
    padding: '0.45rem 0.65rem',
    borderRadius: '8px',
    border: active ? '1px solid #2B8CEE' : '1px solid #E2E8F0',
    background: active ? '#E6F2FE' : '#FFFFFF',
    color: active ? '#1D78D6' : '#475569',
    fontSize: '0.84rem',
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.35rem',
    width: '100%',
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New Examination" maxWidth="740px">
      {modalError && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.7rem 0.9rem',
            borderRadius: '8px',
            background: '#FEE2E2',
            border: '1px solid #FECACA',
            color: '#991B1B',
            fontSize: '0.84rem',
            marginBottom: '1rem',
          }}
        >
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{modalError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* 1. Track Selector */}
        <div>
          <label className="form-label" style={{ marginBottom: '0.4rem', display: 'block' }}>
            Exam Track
          </label>
          <div className="eb-track-grid">
            {TRACKS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleTrackChange(t.id)}
                style={pillBtnStyle(track === t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Subject & Topic/Unit Selectors */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor="builder_subject">
            Step 1 — Subject
          </label>
          {track === 'custom' ? (
            <input
              id="builder_subject"
              type="text"
              className="form-control touch-input"
              placeholder="Enter subject name"
              value={subject}
              onChange={(e) => handleSubjectChange(e.target.value)}
            />
          ) : (
            <select
              id="builder_subject"
              className="form-control touch-select"
              value={subject}
              onChange={(e) => handleSubjectChange(e.target.value)}
            >
              {subjectOptions.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" htmlFor="builder_topic">
            Step 2 — Topic / Unit / Concept {track !== 'custom' && <span style={{ color: '#DC2626' }}>*</span>}
          </label>
          {track === 'custom' ? (
            <input
              id="builder_topic"
              type="text"
              className="form-control touch-input"
              placeholder="Optional topic or unit name"
              value={topic}
              onChange={(e) => handleTopicChange(e.target.value)}
            />
          ) : (
            <select
              id="builder_topic"
              required
              className="form-control touch-select"
              value={topic}
              onChange={(e) => handleTopicChange(e.target.value)}
            >
              {topicOptions.map((top) => (
                <option key={top} value={top}>
                  {top}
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
            className="form-control touch-input"
            placeholder="e.g. Data Structures & Algorithms — Unit 2"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setTitleManuallyEdited(true);
            }}
          />
        </div>

        {/* 4. Questions (Max 50), Duration, Start Mode */}
        <div
          style={{
            padding: '0.9rem',
            borderRadius: '10px',
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.9rem',
          }}
        >
          {/* Questions (Max 50) */}
          <div>
            <span className="form-label" style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.8rem' }}>
              Questions (Max 50)
            </span>
            <div className="eb-count-grid">
              {QUICK_COUNTS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setQuestionCount(cnt)}
                  style={pillBtnStyle(Number(questionCount) === cnt)}
                >
                  {cnt}
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={50}
                aria-label="Custom question count (1 to 50)"
                className="form-control"
                value={questionCount}
                onChange={(e) => handleCountInput(e.target.value)}
                style={{
                  minHeight: '44px',
                  padding: '0.4rem',
                  textAlign: 'center',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  borderRadius: '8px',
                }}
              />
            </div>
          </div>

          {/* Duration */}
          <div>
            <span className="form-label" style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.8rem' }}>
              Duration
            </span>
            <div className="eb-duration-grid">
              {DURATIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDuration(mins)}
                  style={pillBtnStyle(duration === mins)}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          {/* Start Time */}
          <div>
            <span className="form-label" style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.8rem' }}>
              Start Time
            </span>
            <div className="eb-start-grid">
              <button
                type="button"
                onClick={() => setStartMode('now')}
                style={pillBtnStyle(startMode === 'now')}
              >
                <Zap size={14} />
                <span>Start Now</span>
              </button>
              <button
                type="button"
                onClick={() => setStartMode('later')}
                style={pillBtnStyle(startMode === 'later')}
              >
                <Calendar size={14} />
                <span>Schedule (IST)</span>
              </button>
            </div>
          </div>

          {startMode === 'later' && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="builder_scheduled_start" style={{ fontSize: '0.8rem' }}>
                Scheduled Date &amp; Time (IST)
              </label>
              <input
                id="builder_scheduled_start"
                type="datetime-local"
                className="form-control touch-input"
                value={scheduledStart}
                onChange={(e) => setScheduledStart(e.target.value)}
              />
            </div>
          )}
        </div>

        {/* Primary Load Questions Action */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <button
            type="button"
            className="btn btn-primary touch-btn"
            onClick={handleLoadQuestions}
            disabled={isLoadingQuestions}
            style={{
              width: '100%',
              minHeight: '46px',
              background: '#2B8CEE',
              borderColor: '#2B8CEE',
              fontWeight: 600,
            }}
          >
            <Sparkles size={16} />
            <span>
              {isLoadingQuestions
                ? 'Loading Questions...'
                : `Load ${Math.max(1, Math.min(50, parseInt(questionCount, 10) || 10))} Questions`}
            </span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-secondary touch-btn"
              onClick={handleAddQuestion}
              style={{ padding: '0 0.9rem' }}
            >
              <Plus size={15} />
              <span>Add Question</span>
            </button>

            {sourceLabel && (
              <span style={{ fontSize: '0.78rem', color: '#1D78D6', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <CheckCircle2 size={14} color="#16A34A" />
                {sourceLabel} &bull; {questions.length} ready
              </span>
            )}
          </div>
        </div>

        {/* Clean Question Cards */}
        {questions.length > 0 && (
          <div style={{ maxHeight: '320px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.7rem', paddingRight: '0.15rem' }}>
            {questions.map((q, qIdx) => {
              const isEditing = editingIdx === qIdx;
              return (
                <div
                  key={qIdx}
                  style={{
                    padding: '0.85rem',
                    borderRadius: '10px',
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem',
                  }}
                >
                  {/* Top Meta Bar */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', minWidth: 0 }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A' }}>
                        Q{qIdx + 1}
                      </span>
                      {q.tag && (
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            padding: '0.12rem 0.5rem',
                            borderRadius: '9999px',
                            background: '#E6F2FE',
                            color: '#1D78D6',
                          }}
                        >
                          {q.tag}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => setEditingIdx(isEditing ? null : qIdx)}
                        aria-label={isEditing ? 'Done editing question' : 'Edit question'}
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                          background: isEditing ? '#E6F2FE' : '#FFFFFF',
                          color: isEditing ? '#1D78D6' : '#475569',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestion(qIdx)}
                        aria-label="Delete question"
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '8px',
                          border: '1px solid #FECACA',
                          background: '#FEF2F2',
                          color: '#DC2626',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Full-width Question Text */}
                  {isEditing ? (
                    <textarea
                      rows={2}
                      className="form-control"
                      placeholder="Question statement..."
                      value={q.question}
                      onChange={(e) => handleQuestionChange(qIdx, 'question', e.target.value)}
                      style={{ width: '100%', fontSize: '0.86rem' }}
                    />
                  ) : (
                    <p style={{ margin: 0, fontSize: '0.88rem', color: '#0F172A', fontWeight: 500, lineHeight: 1.45 }}>
                      {q.question || '(Empty question — tap edit)'}
                    </p>
                  )}

                  {/* 4 Stacked Option Rows (A–D) */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {(q.options || ['', '', '', '']).slice(0, 4).map((opt, optIdx) => {
                      const isCorrect = Number(q.correct_index) === optIdx;
                      return (
                        <div
                          key={optIdx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: isEditing ? '0.25rem 0' : '0.45rem 0.65rem',
                            borderRadius: '8px',
                            background: isEditing ? 'transparent' : isCorrect ? '#F0FDF4' : '#F8FAFC',
                            border: isEditing ? 'none' : `1px solid ${isCorrect ? '#BBF7D0' : '#E2E8F0'}`,
                          }}
                        >
                          <input
                            type="radio"
                            name={`correct_${qIdx}`}
                            checked={isCorrect}
                            onChange={() => handleQuestionChange(qIdx, 'correct_index', optIdx)}
                            style={{ flexShrink: 0 }}
                          />
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: isCorrect ? '#166534' : '#475569', flexShrink: 0 }}>
                            {OPTION_LETTERS[optIdx]}.
                          </span>
                          {isEditing ? (
                            <input
                              type="text"
                              className="form-control"
                              value={opt}
                              placeholder={`Option ${OPTION_LETTERS[optIdx]}`}
                              onChange={(e) => handleOptionChange(qIdx, optIdx, e.target.value)}
                              style={{ flex: 1, minHeight: '40px', fontSize: '0.82rem' }}
                            />
                          ) : (
                            <span style={{ fontSize: '0.82rem', color: isCorrect ? '#166534' : '#334155', flex: 1 }}>
                              {opt}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Full-Width Bottom Submit */}
        <div
          style={{
            position: 'sticky',
            bottom: 0,
            background: '#FFFFFF',
            paddingTop: '0.75rem',
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          <button
            type="submit"
            className="btn btn-primary touch-btn"
            disabled={isSubmitting}
            id="btn-submit-exam"
            style={{
              width: '100%',
              minHeight: '46px',
              background: '#2B8CEE',
              borderColor: '#2B8CEE',
              fontWeight: 600,
            }}
          >
            {isSubmitting ? 'Launching Exam...' : 'Create & Launch Exam'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ExamBuilderModal;
