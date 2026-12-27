import React, { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';

const isStandaloneMode = () => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true
  );
};

const isIOSSafari = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
};

export const InstallAppButton = ({ compact = false, style = {} }) => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => isStandaloneMode());
  const [isIOS, setIsIOS] = useState(() => isIOSSafari());
  const [showIOSHint, setShowIOSHint] = useState(false);

  useEffect(() => {
    if (isStandaloneMode()) {
      setIsInstalled(true);
      return;
    }

    setIsIOS(isIOSSafari());

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowIOSHint(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isInstalled) return null;
  if (!deferredPrompt && !isIOS) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } catch {
        // User dismissed or prompt closed
      }
      setDeferredPrompt(null);
      return;
    }
    if (isIOS) {
      setShowIOSHint((prev) => !prev);
    }
  };

  return (
    <div style={{ position: 'relative', display: 'inline-flex', flexShrink: 0, ...style }}>
      <button
        type="button"
        onClick={handleInstallClick}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: compact ? '0.35rem' : '0.45rem',
          padding: compact ? '0.32rem 0.65rem' : '0.45rem 0.85rem',
          borderRadius: '8px',
          border: '1px solid #0284C7',
          background: '#FFFFFF',
          color: '#0284C7',
          fontSize: compact ? '0.78rem' : '0.84rem',
          fontWeight: 600,
          lineHeight: 1.2,
          whiteSpace: 'nowrap',
          flexShrink: 0,
          cursor: 'pointer',
          transition: 'all 0.15s ease',
        }}
        title="Install ExamGuard as an app"
      >
        <Download size={compact ? 14 : 15} />
        <span>Install App</span>
      </button>

      {isIOS && showIOSHint && (
        <div
          role="dialog"
          aria-label="iOS Install Instructions"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: '270px',
            padding: '0.75rem 0.85rem',
            borderRadius: '10px',
            background: '#FFFFFF',
            border: '1px solid #BAE6FD',
            boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
            color: '#0F172A',
            fontSize: '0.78rem',
            lineHeight: 1.45,
            zIndex: 1000,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
            <span>
              To install on iPhone/iPad: tap the Share button in Safari, then choose &apos;Add to Home Screen&apos;.
            </span>
            <button
              type="button"
              onClick={() => setShowIOSHint(false)}
              aria-label="Dismiss install hint"
              style={{ color: '#64748B', padding: '0', flexShrink: 0, cursor: 'pointer' }}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default InstallAppButton;
