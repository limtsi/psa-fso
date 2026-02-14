import React, { useEffect, useState, useCallback } from 'react';
import { Alert } from '../types';
import { COLORS } from '../constants';

interface AlertModalProps {
  alert: Alert;
  onAcknowledge: (alertId: string) => void;
}

export const AlertModal: React.FC<AlertModalProps> = ({ alert, onAcknowledge }) => {
  const [timeSinceAlert, setTimeSinceAlert] = useState<number>(0);
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Calculate time since alert was created
  useEffect(() => {
    const updateTimer = () => {
      const alertTime = new Date(alert.timestamp);
      const now = new Date();
      const diffMs = now.getTime() - alertTime.getTime();
      const diffSec = Math.floor(diffMs / 1000);
      setTimeSinceAlert(diffSec);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [alert.timestamp]);

  // Format time duration (e.g., "2m 34s" or "1h 5m")
  const formatDuration = (seconds: number): string => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes < 60) return `${minutes}m ${remainingSeconds}s`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  };

  // Handle acknowledge with confirmation
  const handleAcknowledge = useCallback(() => {
    if (!showConfirmation) {
      setShowConfirmation(true);
      setTimeout(() => setShowConfirmation(false), 3000);
      return;
    }
    onAcknowledge(alert.id);
  }, [showConfirmation, onAcknowledge, alert.id]);

  // ESC key handler (requires confirmation first)
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showConfirmation) {
          handleAcknowledge();
        } else {
          setShowConfirmation(true);
          setTimeout(() => setShowConfirmation(false), 3000);
        }
      }
    };

    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showConfirmation, handleAcknowledge]);

  // Focus trap - keep focus within modal
  useEffect(() => {
    const modal = document.getElementById('critical-alert-modal');
    const focusableElements = modal?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    if (focusableElements && focusableElements.length > 0) {
      const firstElement = focusableElements[0] as HTMLElement;
      const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

      const handleTab = (e: KeyboardEvent) => {
        if (e.key === 'Tab') {
          if (e.shiftKey) {
            if (document.activeElement === firstElement) {
              e.preventDefault();
              lastElement.focus();
            }
          } else {
            if (document.activeElement === lastElement) {
              e.preventDefault();
              firstElement.focus();
            }
          }
        }
      };

      window.addEventListener('keydown', handleTab);
      firstElement.focus();

      return () => window.removeEventListener('keydown', handleTab);
    }
  }, []);

  return (
    <div
      id="critical-alert-modal"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="alert-title"
      aria-describedby="alert-message"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease-out]"
    >
      {/* Backdrop with blur */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={(e) => e.stopPropagation()}
      />

      {/* Modal Container with pulsing border */}
      <div
        className="relative max-w-2xl w-full glass-panel rounded-2xl overflow-hidden shadow-2xl animate-[pulseRed_2s_ease-in-out_infinite]"
        style={{
          border: `3px solid ${COLORS.CRITICAL}`,
          boxShadow: `0 0 40px ${COLORS.CRITICAL}80, 0 0 80px ${COLORS.CRITICAL}40`,
        }}
      >
        {/* Header */}
        <div
          className="p-6 border-b border-red-500/30"
          style={{ backgroundColor: `${COLORS.CRITICAL}20` }}
        >
          <div className="flex items-center gap-4">
            {/* Alert Icon */}
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center animate-pulse"
              style={{ backgroundColor: `${COLORS.CRITICAL}30` }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke={COLORS.CRITICAL}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <path d="M12 9v4" />
                <path d="M12 17h.01" />
              </svg>
            </div>

            {/* Title and Metadata */}
            <div className="flex-1">
              <h2
                id="alert-title"
                className="text-2xl font-bold mb-1"
                style={{ color: COLORS.CRITICAL }}
              >
                CRITICAL ALERT
              </h2>
              <div className="flex items-center gap-4 text-sm text-slate-400">
                <span className="font-mono">{alert.category}</span>
                <span>•</span>
                <span className="font-mono">
                  Unacknowledged for {formatDuration(timeSinceAlert)}
                </span>
                {alert.relatedEquipment && (
                  <>
                    <span>•</span>
                    <span className="font-mono text-cyan-400">{alert.relatedEquipment}</span>
                  </>
                )}
              </div>
            </div>

            {/* Escalation Warning */}
            {alert.autoEscalateAt && (
              <div className="text-right">
                <p className="text-[10px] text-slate-500 uppercase font-bold">Auto-Escalate</p>
                <p className="text-sm font-mono text-amber-400">
                  {(() => {
                    const escalateTime = new Date(alert.autoEscalateAt);
                    const now = new Date();
                    const diffMs = escalateTime.getTime() - now.getTime();
                    const diffMin = Math.ceil(diffMs / 60000);
                    return diffMin > 0 ? `in ${diffMin}m` : 'NOW';
                  })()}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Alert Message */}
        <div className="p-8">
          <p
            id="alert-message"
            className="text-lg text-slate-200 leading-relaxed mb-6"
          >
            {alert.message}
          </p>

          {/* Alert Details */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-slate-900/50 rounded-lg border border-slate-700/50">
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Alert ID</p>
              <p className="text-sm font-mono text-slate-300">{alert.id}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Timestamp</p>
              <p className="text-sm font-mono text-slate-300">
                {new Date(alert.timestamp).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div
          className="p-6 border-t border-slate-700/50 flex items-center justify-between"
          style={{ backgroundColor: '#0c0f14' }}
        >
          <div className="text-sm text-slate-400">
            {showConfirmation ? (
              <span className="text-amber-400 font-semibold animate-pulse">
                ⚠️ Click ACKNOWLEDGE again to confirm
              </span>
            ) : (
              <span>
                Press <kbd className="px-2 py-1 bg-slate-800 rounded text-xs">ESC</kbd> or click ACKNOWLEDGE
              </span>
            )}
          </div>

          <button
            onClick={handleAcknowledge}
            className={`px-8 py-3 rounded-lg font-bold text-sm uppercase tracking-wider transition-all ${
              showConfirmation
                ? 'bg-amber-500 hover:bg-amber-600 text-black animate-pulse'
                : 'bg-red-600 hover:bg-red-700 text-white'
            }`}
            style={{
              boxShadow: showConfirmation
                ? `0 0 20px ${COLORS.WARNING}80`
                : `0 0 20px ${COLORS.CRITICAL}80`,
            }}
            autoFocus
          >
            {showConfirmation ? '⚠️ CONFIRM ACKNOWLEDGE' : 'ACKNOWLEDGE ALERT'}
          </button>
        </div>
      </div>

      {/* Animations */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes pulseRed {
          0%, 100% {
            box-shadow: 0 0 40px ${COLORS.CRITICAL}80, 0 0 80px ${COLORS.CRITICAL}40;
          }
          50% {
            box-shadow: 0 0 60px ${COLORS.CRITICAL}FF, 0 0 120px ${COLORS.CRITICAL}80;
          }
        }
      `}</style>
    </div>
  );
};
