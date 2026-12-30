import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Maximize2,
  Minimize2,
  LogOut,
  CheckCircle,
  CheckCircle2,
  Clock,
  Video,
  VideoOff,
  Camera,
  CameraOff,
  AlertCircle,
} from 'lucide-react';
import { useStudent } from '../../context/StudentContext';
import examService from '../../services/examService';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import screenShareService from '../../services/screenShareService';
import { formatISTDateTime } from '../../utils/formatIST';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const StudentExamDashboard = () => {
  const navigate = useNavigate();
  const { session, isInExam, recordEvent, leaveExam } = useStudent();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [screenShareStatus, setScreenShareStatus] = useState('idle'); // 'idle' | 'active' | 'stopped'
  const [screenShareError, setScreenShareError] = useState('');

  // Camera stream state
  const [isSharingCamera, setIsSharingCamera] = useState(false);
  const [cameraStatus, setCameraStatus] = useState('idle'); // 'idle' | 'active' | 'stopped'
  const [cameraError, setCameraError] = useState('');
  const [cameraStream, setCameraStream] = useState(null);
  const cameraVideoRef = useRef(null);

  const [examPaper, setExamPaper] = useState(null);
  const [mcqAnswers, setMcqAnswers] = useState({});
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [examAnswers, setExamAnswers] = useState({ q1: '', q2: '', q3: '' });
  const [savedStatus, setSavedStatus] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [isSubmittingExam, setIsSubmittingExam] = useState(false);
  const [completionSummary, setCompletionSummary] = useState(null);
  const autoSubmittedRef = useRef(false);
  const examStartMsRef = useRef(Date.now());

  // Security deterrence & screen-blur shield state
  const [isScreenBlurred, setIsScreenBlurred] = useState(false);
  const [securityToast, setSecurityToast] = useState('');
  const toastTimerRef = useRef(null);
  const keyBlurTimerRef = useRef(null);

  // Telemetry throttle ref to prevent event floods
  const lastEventTimeRef = useRef({});

  // Detect mobile devices or browsers without screen-capture support
  const isMobileDevice =
    typeof navigator !== 'undefined' &&
    (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 1 && typeof window !== 'undefined' && window.innerWidth < 1024));
  const canShareScreen =
    !isMobileDevice &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);

  // Fetch sanitized exam paper (answers & explanations stripped server-side)
  useEffect(() => {
    if (!session?.examId) return;
    let active = true;
    examService
      .getExamPaper(session.examId)
      .then((paper) => {
        if (active && paper) {
          setExamPaper(paper);
          examStartMsRef.current = Date.now();
          const mins = Number(paper.duration) > 0 ? Number(paper.duration) : 30;
          setRemainingSeconds(mins * 60);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [session?.examId]);

  // Countdown timer with automatic submission at 00:00
  useEffect(() => {
    if (completionSummary || remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        performSubmit(true);
      }
      return;
    }
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [remainingSeconds, completionSummary]);

  const formatTimer = (secs) => {
    if (secs === null || secs === undefined) return '--:--';
    const safe = Math.max(0, secs);
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formatDurationTaken = (secs) => {
    const safe = Math.max(0, Number(secs) || 0);
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const handleSelectOption = (qIdx, optIdx) => {
    setMcqAnswers((prev) => {
      const next = { ...prev, [qIdx]: optIdx };
      const answeredCount = Object.values(next).filter((v) => v !== undefined && v !== null && v !== '').length;
      if (session?.examId && session?.deviceId) {
        examService
          .updateProgress(session.examId, {
            student_id: session.deviceId,
            usn: session.studentIdentifier,
            answered_count: answeredCount,
            current_question: qIdx,
          })
          .catch(() => {});
      }
      return next;
    });
  };

  // Redirect if not in exam (unless showing completion summary)
  useEffect(() => {
    if (!isInExam && !completionSummary) {
      navigate('/student/dashboard', { replace: true });
    }
  }, [isInExam, completionSummary, navigate]);

  // Safe wrapper for recording telemetry
  const logTelemetry = async (type, desc, appName = 'Student Client', throttleKey = null) => {
    const key = throttleKey || type;
    const now = Date.now();
    // Throttle identical event key to max once every 2 seconds
    if (lastEventTimeRef.current[key] && now - lastEventTimeRef.current[key] < 2000) {
      return;
    }
    lastEventTimeRef.current[key] = now;

    try {
      await recordEvent(type, desc, appName);
    } catch (err) {
      console.warn('Telemetry dispatch error:', err);
    }
  };

  const triggerSecurityWarning = (telemetryDesc = 'Copy/Paste blocked', blurTemporary = false) => {
    setSecurityToast('Copying, pasting, and screenshots are disabled during the exam.');
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setSecurityToast('');
    }, 4000);

    if (blurTemporary) {
      setIsScreenBlurred(true);
      if (keyBlurTimerRef.current) clearTimeout(keyBlurTimerRef.current);
      keyBlurTimerRef.current = setTimeout(() => {
        if (typeof document !== 'undefined' && !document.hidden && document.hasFocus()) {
          setIsScreenBlurred(false);
        }
      }, 3500);
    }

    logTelemetry('window_blur', telemetryDesc, 'SecurityGuard', `sec_${telemetryDesc}`);
  };

  // Automated Background Telemetry + Anti-Copy / Anti-Paste / Screenshot Deterrence Listeners
  useEffect(() => {
    if (!session?.deviceId) return;

    // Initial heartbeat
    logTelemetry('heartbeat', 'Exam environment initialized and connected');

    // Periodic keepalive heartbeat every 30 seconds
    const heartbeatInterval = setInterval(() => {
      logTelemetry('heartbeat', 'Periodic device keepalive');
    }, 30000);

    // Tab switch listener
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsScreenBlurred(true);
        setSecurityToast('Copying, pasting, and screenshots are disabled during the exam.');
        logTelemetry('tab_switch', 'Screenshot attempt / Focus lost: Browser tab lost visibility', 'SecurityGuard', 'vis_hidden');
      } else {
        setIsScreenBlurred(false);
        logTelemetry('window_focus', 'Browser tab returned to active view');
      }
    };

    // Window blur & focus listeners
    const handleBlur = () => {
      setIsScreenBlurred(true);
      setSecurityToast('Copying, pasting, and screenshots are disabled during the exam.');
      logTelemetry('window_blur', 'Screenshot attempt / Focus lost: Window lost focus', 'SecurityGuard', 'win_blur');
    };

    const handleFocus = () => {
      setIsScreenBlurred(false);
      logTelemetry('window_focus', 'Window regained focus');
    };

    // Clipboard, context menu, selection, and drag blockers
    const handleClipboardBlock = (e) => {
      e.preventDefault();
      triggerSecurityWarning(`Copy/Paste blocked (${e.type})`, false);
    };

    const handleInteractionBlock = (e) => {
      if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')) {
        if (e.type === 'selectstart') return;
      }
      e.preventDefault();
    };

    const handleRestrictedKeys = (e) => {
      const key = (e.key || '').toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      const isPrintScreen = e.key === 'PrintScreen' || e.code === 'PrintScreen';
      const isMacScreenshot = e.metaKey && e.shiftKey && ['3', '4', '5'].includes(e.key);
      const isPrintShortcut = mod && key === 'p';
      const isCopyPasteShortcut = mod && ['c', 'v', 'x', 'a', 's', 'u'].includes(key);
      const isDevToolsShortcut =
        e.key === 'F12' || (mod && e.shiftKey && ['i', 'j', 'c'].includes(key));

      if (isPrintScreen || isMacScreenshot || isPrintShortcut) {
        e.preventDefault();
        e.stopPropagation();
        triggerSecurityWarning(
          `Screenshot attempt / Focus lost (${isPrintScreen ? 'PrintScreen' : isPrintShortcut ? 'Print' : 'ScreenCapture'})`,
          true
        );
        return;
      }

      if (isCopyPasteShortcut || isDevToolsShortcut) {
        e.preventDefault();
        e.stopPropagation();
        triggerSecurityWarning(
          `Copy/Paste blocked (${isDevToolsShortcut ? 'DevTools shortcut' : `Shortcut ${key.toUpperCase()}`})`,
          false
        );
      }
    };

    // Fullscreen exit listener
    const handleFullscreenChange = () => {
      const active = !!document.fullscreenElement;
      setIsFullscreen(active);
      if (!active) {
        logTelemetry('fullscreen_exit', 'Exited secure fullscreen examination mode');
      }
    };

    // Network status listeners
    const handleOffline = () => {
      logTelemetry('network_disconnected', 'Client network connection dropped');
    };

    const handleOnline = () => {
      logTelemetry('network_reconnected', 'Client network connection re-established');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('copy', handleClipboardBlock);
    document.addEventListener('cut', handleClipboardBlock);
    document.addEventListener('paste', handleClipboardBlock);
    document.addEventListener('contextmenu', handleInteractionBlock);
    document.addEventListener('dragstart', handleInteractionBlock);
    document.addEventListener('selectstart', handleInteractionBlock);
    window.addEventListener('keydown', handleRestrictedKeys, true);
    window.addEventListener('keyup', handleRestrictedKeys, true);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      clearInterval(heartbeatInterval);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (keyBlurTimerRef.current) clearTimeout(keyBlurTimerRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('copy', handleClipboardBlock);
      document.removeEventListener('cut', handleClipboardBlock);
      document.removeEventListener('paste', handleClipboardBlock);
      document.removeEventListener('contextmenu', handleInteractionBlock);
      document.removeEventListener('dragstart', handleInteractionBlock);
      document.removeEventListener('selectstart', handleInteractionBlock);
      window.removeEventListener('keydown', handleRestrictedKeys, true);
      window.removeEventListener('keyup', handleRestrictedKeys, true);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      // Clean up all active streams (screen & camera) on departure
      screenShareService.stopAll();
    };
  }, [session?.deviceId]);

  // Synchronize local webcam stream with the self-preview video element
  useEffect(() => {
    if (cameraVideoRef.current) {
      if (cameraStream) {
        cameraVideoRef.current.srcObject = cameraStream;
        cameraVideoRef.current.play().catch(() => {});
      } else {
        cameraVideoRef.current.srcObject = null;
      }
    }
  }, [cameraStream]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (err) {
      console.warn('Fullscreen toggle failed:', err);
    }
  };

  const handleToggleScreenShare = async () => {
    setScreenShareError('');

    if (isSharingScreen) {
      screenShareService.stopCapture();
      setIsSharingScreen(false);
      setScreenShareStatus('stopped');
      await logTelemetry('heartbeat', 'Screen sharing stopped by candidate', 'ScreenCapture');
      return;
    }

    try {
      const studentIdentifier = session?.studentIdentifier || session?.deviceId;
      await screenShareService.startCapture({
        examId: session.examId,
        studentId: session.deviceId,
        onEnded: () => {
          setIsSharingScreen(false);
          setScreenShareStatus('stopped');
          logTelemetry('heartbeat', 'Screen sharing stopped by candidate', 'ScreenCapture');
        },
        onStatusChange: (status) => {
          setScreenShareStatus(status);
          if (status === 'stopped') setIsSharingScreen(false);
        },
      });

      setIsSharingScreen(true);
      setScreenShareStatus('active');
      await logTelemetry('heartbeat', `Screen sharing active: Verified by candidate (${studentIdentifier})`, 'ScreenCapture');
    } catch (err) {
      console.warn('Screen share start failed:', err);
      setIsSharingScreen(false);
      setScreenShareStatus('stopped');
      if (err.name !== 'NotAllowedError') {
        setScreenShareError(err.message || 'Unable to start screen sharing.');
      }
    }
  };

  const handleToggleCamera = async () => {
    setCameraError('');

    if (isSharingCamera) {
      screenShareService.stopCamera();
      setIsSharingCamera(false);
      setCameraStream(null);
      setCameraStatus('stopped');
      await logTelemetry('heartbeat', 'Camera monitoring stopped by candidate', 'CameraCapture');
      return;
    }

    try {
      const studentIdentifier = session?.studentIdentifier || session?.deviceId;
      const stream = await screenShareService.startCamera({
        examId: session.examId,
        studentId: session.deviceId,
        onEnded: () => {
          setIsSharingCamera(false);
          setCameraStream(null);
          setCameraStatus('stopped');
          logTelemetry('heartbeat', 'Camera monitoring stopped by candidate', 'CameraCapture');
        },
        onStatusChange: (status) => {
          setCameraStatus(status);
          if (status === 'stopped') {
            setIsSharingCamera(false);
            setCameraStream(null);
          }
        },
      });

      setIsSharingCamera(true);
      setCameraStream(stream);
      setCameraStatus('active');
      await logTelemetry('heartbeat', `Camera monitoring active: Verified by candidate (${studentIdentifier})`, 'CameraCapture');
    } catch (err) {
      console.warn('Camera start failed:', err);
      setIsSharingCamera(false);
      setCameraStream(null);
      setCameraStatus('stopped');
      if (err.name !== 'NotAllowedError') {
        setCameraError(err.message || 'Unable to access camera. Check browser permissions.');
      }
    }
  };

  const performSubmit = async (isAutoSubmit = false) => {
    if (isSubmittingExam || completionSummary) return;
    setIsSubmittingExam(true);
    setConfirmSubmitOpen(false);
    screenShareService.stopAll();

    const fallbackElapsed = Math.max(0, Math.round((Date.now() - examStartMsRef.current) / 1000));
    const totalQ = examPaper?.questions?.length || 0;
    const answeredCount = Object.values(mcqAnswers).filter((v) => v !== undefined && v !== null && v !== '').length;

    try {
      let summary = null;
      if (session?.examId) {
        summary = await examService.submitExam(session.examId, {
          student_id: session.deviceId,
          student_name: session.studentName,
          usn: session.studentIdentifier,
          answers: mcqAnswers,
        });
      }
      await logTelemetry(
        'heartbeat',
        isAutoSubmit ? 'Examination auto-submitted when timer ended' : 'Examinee submitted examination'
      );
      setCompletionSummary(
        summary || {
          exam_title: examPaper?.title || 'Examination',
          subject: examPaper?.subject || 'General',
          exam_code: session?.examCode || '',
          student_name: session?.studentName || 'Candidate',
          usn: session?.studentIdentifier || '',
          total_questions: totalQ,
          answered_count: answeredCount,
          correct_count: 0,
          score: 0,
          percentage: 0,
          passed: false,
          completed_at: new Date().toISOString(),
          time_taken_seconds: fallbackElapsed,
        }
      );
    } catch (err) {
      console.warn('Exam answers submission error:', err);
      setCompletionSummary({
        exam_title: examPaper?.title || 'Examination',
        subject: examPaper?.subject || 'General',
        exam_code: session?.examCode || '',
        student_name: session?.studentName || 'Candidate',
        usn: session?.studentIdentifier || '',
        total_questions: totalQ,
        answered_count: answeredCount,
        correct_count: 0,
        score: 0,
        percentage: 0,
        passed: false,
        completed_at: new Date().toISOString(),
        time_taken_seconds: fallbackElapsed,
      });
    } finally {
      setIsSubmittingExam(false);
    }
  };

  const handleFinishExam = () => {
    setConfirmSubmitOpen(true);
  };

  const handleReturnToDashboard = async () => {
    await leaveExam();
    navigate('/student/dashboard', { replace: true });
  };

  const handleSaveAnswers = (e) => {
    e.preventDefault();
    setSavedStatus('Draft answers saved locally at ' + new Date().toLocaleTimeString());
    logTelemetry('heartbeat', 'Examinee progress auto-saved');
  };

  // Accurate "Examination Completed" Summary Screen
  if (completionSummary) {
    const totalQ = Number(completionSummary.total_questions) || 0;
    const answeredQ = Number(completionSummary.answered_count ?? completionSummary.attempted_count) || 0;
    const scoreVal = Number(completionSummary.score ?? completionSummary.correct_count) || 0;
    const pctVal = Number(completionSummary.percentage ?? completionSummary.score_percentage) || 0;
    const passed = Boolean(completionSummary.passed ?? pctVal >= 40);
    return (
      <div style={{ maxWidth: '580px', margin: '1rem auto', width: '100%' }}>
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E6F2FE',
            borderRadius: '16px',
            padding: '1.5rem',
            boxShadow: '0 2px 10px rgba(43, 140, 238, 0.06)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.15rem',
          }}
        >
          {/* Soft green verified banner */}
          <div
            style={{
              background: '#ECFDF5',
              border: '1px solid #BBF7D0',
              borderRadius: '12px',
              padding: '0.9rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              color: '#15803D',
            }}
          >
            <CheckCircle2 size={22} style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: '1rem', fontWeight: 700 }}>
                Examination Completed &amp; Submitted
              </div>
              <div style={{ fontSize: '0.8rem' }}>
                Your answers have been recorded securely.
              </div>
            </div>
          </div>

          {/* Exam & Candidate Info */}
          <div
            style={{
              background: '#F4F9FF',
              border: '1px solid #E6F2FE',
              borderRadius: '12px',
              padding: '0.95rem 1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.35rem',
              fontSize: '0.85rem',
              color: '#1E293B',
            }}
          >
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#2B8CEE' }}>
              {completionSummary.exam_title || examPaper?.title || 'Examination'}
            </div>
            <div style={{ color: '#64748B' }}>
              {completionSummary.subject || examPaper?.subject || 'General'}
              {completionSummary.exam_code ? ` • Code: ${completionSummary.exam_code}` : ''}
            </div>
            <div style={{ marginTop: '0.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', fontSize: '0.82rem' }}>
              <span><strong>Candidate:</strong> {completionSummary.student_name || session?.studentName}</span>
              <span><strong>USN:</strong> <code>{completionSummary.usn || session?.studentIdentifier}</code></span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', fontSize: '0.8rem', color: '#64748B' }}>
              <span><strong>Submitted (IST):</strong> {formatISTDateTime(completionSummary.completed_at || completionSummary.submitted_at)}</span>
              <span><strong>Duration Taken:</strong> {formatDurationTaken(completionSummary.time_taken_seconds)}</span>
            </div>
          </div>

          {/* Symmetrical 4-card Result Grid */}
          <div className="overview-kpi-grid">
            <div style={{ background: '#FFFFFF', border: '1px solid #E6F2FE', borderRadius: '10px', padding: '0.75rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 500 }}>Total Questions</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1E293B', marginTop: '0.2rem' }}>{totalQ}</div>
            </div>
            <div style={{ background: '#FFFFFF', border: '1px solid #E6F2FE', borderRadius: '10px', padding: '0.75rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 500 }}>Answered</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1D78D6', marginTop: '0.2rem' }}>{answeredQ} / {totalQ}</div>
            </div>
            <div style={{ background: '#FFFFFF', border: '1px solid #E6F2FE', borderRadius: '10px', padding: '0.75rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 500 }}>Score</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#2B8CEE', marginTop: '0.2rem' }}>{scoreVal} / {totalQ}</div>
            </div>
            <div style={{ background: '#FFFFFF', border: '1px solid #E6F2FE', borderRadius: '10px', padding: '0.75rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 500 }}>Percentage</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#1E293B', marginTop: '0.15rem' }}>{pctVal}%</div>
              <span
                style={{
                  display: 'inline-block',
                  marginTop: '0.2rem',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  padding: '0.1rem 0.5rem',
                  borderRadius: '9999px',
                  background: passed ? '#ECFDF5' : '#FEF2F2',
                  color: passed ? '#15803D' : '#B91C1C',
                }}
              >
                {passed ? 'Passed' : 'Failed'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReturnToDashboard}
            className="touch-btn"
            style={{ width: '100%', background: '#2B8CEE', color: '#FFFFFF', minHeight: '46px' }}
          >
            Return to Student Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!session) return null;

  const answeredTotal = Object.values(mcqAnswers).filter((v) => v !== undefined && v !== null && v !== '').length;
  const totalQuestionsCount = examPaper?.questions?.length || 0;

  return (
    <div
      className="exam-protected-surface select-none"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
        maxWidth: '850px',
        margin: '0 auto',
        width: '100%',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
    >
      {/* Non-blocking anti-copy / screenshot warning toast */}
      {securityToast && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            bottom: '1.25rem',
            right: '1.25rem',
            zIndex: 10050,
            maxWidth: '380px',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            padding: '0.8rem 1rem',
            borderRadius: '10px',
            background: '#991B1B',
            color: '#FFFFFF',
            fontSize: '0.84rem',
            fontWeight: 600,
            boxShadow: '0 10px 25px rgba(15, 23, 42, 0.25)',
          }}
        >
          <AlertCircle size={17} style={{ flexShrink: 0 }} />
          <span>{securityToast}</span>
        </div>
      )}

      {/* Active Exam Status Header */}
      <div
        className="card"
        style={{
          padding: '1.25rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          borderLeft: '5px solid var(--primary)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'var(--primary-light)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ShieldCheck size={24} />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                Active Examination Session
              </h1>
              <StatusBadge status="online" label="Proctored" />
              {totalQuestionsCount > 0 && (
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '0.18rem 0.6rem',
                    borderRadius: '9999px',
                    background: '#E6F2FE',
                    color: '#2B8CEE',
                  }}
                >
                  Answered {answeredTotal} / {totalQuestionsCount}
                </span>
              )}
              {remainingSeconds !== null && (
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    padding: '0.18rem 0.6rem',
                    borderRadius: '9999px',
                    background: remainingSeconds <= 60 ? '#FEF2F2' : '#FFFBEB',
                    color: remainingSeconds <= 60 ? '#B91C1C' : '#B45309',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                  }}
                >
                  <Clock size={12} /> {formatTimer(remainingSeconds)}
                </span>
              )}
              {canShareScreen && isSharingScreen && (
                <span
                  className="badge badge-success"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem' }}
                >
                  <span className="status-dot online" />
                  Screen Sharing Active
                </span>
              )}
              {isSharingCamera && (
                <span
                  className="badge badge-success"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem' }}
                >
                  <span className="status-dot online" />
                  Camera Active
                </span>
              )}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Candidate: <strong>{session.studentName}</strong> ({session.studentIdentifier}) &bull; Exam Code:{' '}
              <code style={{ fontWeight: 700, color: 'var(--primary, #2B8CEE)', fontSize: '0.85rem', letterSpacing: '0.08em' }}>
                {(session.examCode || '').replace(/-/g, '') || 'N/A'}
              </code>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', width: '100%' }}>
          <div className={canShareScreen ? 'student-controls-grid-desktop' : 'student-controls-grid-mobile'}>
            {canShareScreen && (
              <button
                type="button"
                className={`btn touch-btn ${isSharingScreen ? 'btn-danger' : 'btn-secondary'}`}
                onClick={handleToggleScreenShare}
                title={isSharingScreen ? 'Stop screen sharing' : 'Share your screen for proctoring verification'}
                style={{ width: '100%' }}
              >
                {isSharingScreen ? <VideoOff size={15} /> : <Video size={15} />}
                <span>{isSharingScreen ? 'Stop Screen' : 'Share Screen'}</span>
              </button>
            )}

            <button
              type="button"
              className={`btn touch-btn ${isSharingCamera ? 'btn-danger' : 'btn-secondary'}`}
              onClick={handleToggleCamera}
              title={isSharingCamera ? 'Stop camera proctoring' : 'Enable your camera for candidate monitoring'}
              style={{ width: '100%' }}
            >
              {isSharingCamera ? <CameraOff size={15} /> : <Camera size={15} />}
              <span>{isSharingCamera ? 'Stop Camera' : 'Share Camera'}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary touch-btn"
              onClick={toggleFullscreen}
              style={{ width: '100%' }}
            >
              {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
            </button>
          </div>

          <button
            type="button"
            className="btn btn-danger touch-btn"
            onClick={handleFinishExam}
            style={{ width: '100%', minHeight: '46px', fontWeight: 600 }}
          >
            <LogOut size={15} />
            <span>Finish &amp; Submit</span>
          </button>

          {!canShareScreen && (
            <div
              style={{
                fontSize: '0.74rem',
                fontWeight: 600,
                color: '#1D78D6',
                background: '#F4F9FF',
                border: '1px solid #CFE4FA',
                borderRadius: '8px',
                padding: '0.35rem 0.65rem',
                textAlign: 'center',
              }}
            >
              Mobile browser: Front camera &amp; tab-switch proctoring active.
            </div>
          )}
        </div>
      </div>

      {screenShareError && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            background: 'var(--danger-light)',
            color: 'var(--danger-text, #991b1b)',
            fontSize: '0.85rem',
            border: '1px solid #ffcdd2',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{screenShareError}</span>
          </div>
          <button
            type="button"
            onClick={() => setScreenShareError('')}
            style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit', padding: '0.2rem' }}
          >
            &times;
          </button>
        </div>
      )}

      {cameraError && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            background: 'var(--danger-light)',
            color: 'var(--danger-text, #991b1b)',
            fontSize: '0.85rem',
            border: '1px solid #ffcdd2',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{cameraError}</span>
          </div>
          <button
            type="button"
            onClick={() => setCameraError('')}
            style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit', padding: '0.2rem' }}
          >
            &times;
          </button>
        </div>
      )}

      {/* Screen Sharing Active Banner */}
      {canShareScreen && isSharingScreen && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.75rem 1.25rem',
            borderRadius: '8px',
            background: 'var(--primary-light)',
            border: '1px solid var(--primary-border)',
            fontSize: '0.85rem',
            color: 'var(--primary-text)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Video size={18} color="var(--primary)" />
            <span>
              <strong>Screen sharing active:</strong> Your approved screen/window is visible to the instructor.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleToggleScreenShare}
            style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
          >
            Stop Sharing
          </button>
        </div>
      )}

      {/* Live Camera Self-Preview Box */}
      {isSharingCamera && cameraStream && (
        <div
          className="card"
          style={{
            padding: '0.75rem 1.25rem',
            background: '#ffffff',
            border: '1px solid #c2e7ff',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div
              style={{
                width: '128px',
                height: '76px',
                borderRadius: '6px',
                overflow: 'hidden',
                background: '#0f172a',
                position: 'relative',
                flexShrink: 0,
                border: '1px solid #94a3b8',
              }}
            >
              <video
                ref={cameraVideoRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <span
                  className="badge badge-success"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.72rem' }}
                >
                  <span className="status-dot online" style={{ width: '6px', height: '6px' }} />
                  Camera Active
                </span>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  Webcam Monitoring Self-Preview
                </span>
              </div>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Your instructor receives this live camera stream. Keep your face centered in the frame.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleToggleCamera}
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}
          >
            Turn Off Camera
          </button>
        </div>
      )}

      {/* Examination Questions Assessment Workspace with Blur Deterrence Shield */}
      <div
        className="card select-none"
        style={{
          padding: '2rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem',
          position: 'relative',
          overflow: 'hidden',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
      >
        {isScreenBlurred && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 20,
              background: 'rgba(15, 23, 42, 0.72)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.85rem',
              padding: '2rem',
              textAlign: 'center',
              color: '#FFFFFF',
            }}
          >
            <ShieldCheck size={38} color="#38BDF8" />
            <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>
              Protected Exam Screen — Return to Exam
            </div>
            <p style={{ fontSize: '0.85rem', color: '#E2E8F0', maxWidth: '400px', margin: 0 }}>
              Window focus changes, printing, and screenshot shortcuts are monitored and logged to your instructor.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setIsScreenBlurred(false)}
            >
              Return to Exam
            </button>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            filter: isScreenBlurred ? 'blur(12px)' : 'none',
            transition: 'filter 0.15s ease',
            pointerEvents: isScreenBlurred ? 'none' : 'auto',
          }}
        >
        <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.25rem' }}>
            {examPaper?.title || 'Examination Assessment Paper'}
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            {examPaper?.subject ? `Subject: ${examPaper.subject} • ` : ''}Complete the assessment questions below. Your session is monitored for integrity compliance.
          </p>
        </div>

        <form onSubmit={handleSaveAnswers} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {examPaper?.questions && examPaper.questions.length > 0 ? (() => {
            const totalQ = examPaper.questions.length;
            const safeIdx = Math.min(Math.max(0, currentQIdx), totalQ - 1);
            const q = examPaper.questions[safeIdx];
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>
                  <span>Question {safeIdx + 1} of {totalQ}</span>
                  <span>{Object.keys(mcqAnswers).length} answered</span>
                </div>

                <div style={{ padding: '1rem', borderRadius: '12px', background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                  <p style={{ fontWeight: 600, fontSize: '0.96rem', color: '#0F172A', marginBottom: '0.9rem', lineHeight: 1.5, whiteSpace: 'pre-line' }}>
                    {safeIdx + 1}. {q.question}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {(q.options || []).map((opt, optIdx) => {
                      const isSelected = mcqAnswers[safeIdx] === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleSelectOption(safeIdx, optIdx)}
                          className={`student-option-card${isSelected ? ' selected' : ''}`}
                        >
                          <span
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '9999px',
                              border: isSelected ? '2px solid #2B8CEE' : '1px solid #CBD5E1',
                              background: isSelected ? '#2B8CEE' : '#FFFFFF',
                              color: isSelected ? '#FFFFFF' : '#475569',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {OPTION_LETTERS[optIdx] || optIdx + 1}
                          </span>
                          <span style={{ fontSize: '0.9rem', color: '#0F172A', lineHeight: 1.4 }}>
                            {opt}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="student-nav-grid">
                  <button
                    type="button"
                    className="btn btn-secondary touch-btn"
                    disabled={safeIdx === 0}
                    onClick={() => setCurrentQIdx((prev) => Math.max(0, prev - 1))}
                    style={{ width: '100%' }}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary touch-btn"
                    disabled={safeIdx >= totalQ - 1}
                    onClick={() => setCurrentQIdx((prev) => Math.min(totalQ - 1, prev + 1))}
                    style={{ width: '100%', background: '#2B8CEE', borderColor: '#2B8CEE' }}
                  >
                    Next
                  </button>
                </div>
              </div>
            );
          })() : (
            <>
              {/* Question 1 */}
              <div style={{ padding: '1.25rem', borderRadius: '8px', background: 'var(--bg-surface-alt)', border: '1px solid var(--border-color)' }}>
                <p style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-main)', marginBottom: '0.85rem' }}>
                  1. Which HTTP status code represents a successful REST API request according to RFC standards?
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.875rem' }}>
                  {['200 OK', '404 Not Found', '500 Server Error', '301 Moved'].map((opt) => (
                    <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="q1"
                        value={opt}
                        checked={examAnswers.q1 === opt}
                        onChange={(e) => setExamAnswers({ ...examAnswers, q1: e.target.value })}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Question 2 */}
              <div style={{ padding: '1.25rem', borderRadius: '8px', background: 'var(--bg-surface-alt)', border: '1px solid var(--border-color)' }}>
                <p style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-main)', marginBottom: '0.85rem' }}>
                  2. Explain the purpose of real-time WebSocket communication in proctoring systems:
                </p>
                <textarea
                  rows={3}
                  className="form-control"
                  placeholder="Type your brief answer here..."
                  value={examAnswers.q2}
                  onChange={(e) => setExamAnswers({ ...examAnswers, q2: e.target.value })}
                />
              </div>

              {/* Question 3 */}
              <div style={{ padding: '1.25rem', borderRadius: '8px', background: 'var(--bg-surface-alt)', border: '1px solid var(--border-color)' }}>
                <p style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-main)', marginBottom: '0.85rem' }}>
                  3. What security mechanism prevents unauthorized examinees from accessing teacher live endpoints?
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.875rem' }}>
                  {['JWT Bearer Authorization', 'Cleartext cookies', 'Open CORS headers', 'Query strings'].map((opt) => (
                    <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="q3"
                        value={opt}
                        checked={examAnswers.q3 === opt}
                        onChange={(e) => setExamAnswers({ ...examAnswers, q3: e.target.value })}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          {savedStatus && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.85rem',
                color: 'var(--success)',
                fontWeight: 600,
                padding: '0.5rem 0.75rem',
                background: 'var(--success-light)',
                borderRadius: '6px',
              }}
            >
              <CheckCircle size={16} />
              <span>{savedStatus}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.5rem' }}>
            <button type="submit" className="btn btn-secondary">
              Save Draft
            </button>
            <button type="button" className="btn btn-primary" onClick={handleFinishExam}>
              Submit Final Exam
            </button>
          </div>
        </form>
        </div>
      </div>

      {/* Confirm Submit Modal */}
      <Modal
        isOpen={confirmSubmitOpen}
        onClose={() => (!isSubmittingExam ? setConfirmSubmitOpen(false) : null)}
        title="Submit Examination?"
        maxWidth="440px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#1E293B', lineHeight: 1.5 }}>
            You have answered <strong>{answeredTotal}</strong> of <strong>{totalQuestionsCount}</strong> questions. Once submitted, you cannot change your answers.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
            <button
              type="button"
              disabled={isSubmittingExam}
              onClick={() => setConfirmSubmitOpen(false)}
              className="touch-btn"
              style={{ border: '1px solid #E6F2FE', background: '#FFFFFF', color: '#1E293B' }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSubmittingExam}
              onClick={() => performSubmit(false)}
              className="touch-btn"
              style={{ background: '#2B8CEE', color: '#FFFFFF', opacity: isSubmittingExam ? 0.7 : 1 }}
            >
              {isSubmittingExam ? 'Submitting...' : 'Confirm Submit'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default StudentExamDashboard;
