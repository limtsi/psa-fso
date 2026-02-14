import React, { useState, useEffect } from 'react';
import { Alert } from '../types';

interface AlertBannerProps {
  warnings: Alert[];
  onDismiss: (alertId: string) => void;
  onViewAll?: () => void;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({ warnings, onDismiss, onViewAll }) => {
  const [visible, setVisible] = useState(true);

  // Reset visibility when warnings change
  useEffect(() => {
    if (warnings.length > 0) {
      setVisible(true);
    }
  }, [warnings]);

  if (warnings.length === 0 || !visible) {
    return null;
  }

  const firstWarning = warnings[0];
  const warningCount = warnings.length;

  const handleDismissClick = () => {
    setVisible(false);
    // Small delay to allow animation to complete before calling parent handler
    setTimeout(() => {
      onDismiss(firstWarning.id);
    }, 300);
  };

  const handleViewAllClick = () => {
    if (onViewAll) {
      onViewAll();
    }
  };

  // Format equipment for display (handle both string and array)
  const equipmentDisplay = firstWarning.relatedEquipment
    ? (typeof firstWarning.relatedEquipment === 'string' 
        ? firstWarning.relatedEquipment 
        : firstWarning.relatedEquipment.join(', '))
    : null;

  return (
    <div
      className="alert-banner"
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      style={{
        animation: visible ? 'slideIn 0.3s ease-out, pulse 2s ease-in-out infinite' : 'none',
      }}
    >
      <div className="alert-banner-container">
        {/* Warning Icon */}
        <div className="alert-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        {/* Alert Content */}
        <div className="alert-content">
          <div className="alert-header">
            <span className="alert-category">{firstWarning.category}</span>
            {warningCount > 1 && (
              <span className="warning-count" aria-label={`${warningCount} active warnings`}>
                {warningCount} Active Warnings
              </span>
            )}
          </div>
          
          <div className="alert-message">{firstWarning.message}</div>
          
          {equipmentDisplay && (
            <div className="alert-equipment">
              <span className="equipment-label">Equipment:</span>
              <span className="equipment-ids">{equipmentDisplay}</span>
            </div>
          )}

          {warningCount > 1 && onViewAll && (
            <button
              onClick={handleViewAllClick}
              className="view-all-button"
              aria-label="View all warnings"
            >
              View All Warnings →
            </button>
          )}
        </div>

        {/* Dismiss Button */}
        <button
          onClick={handleDismissClick}
          className="dismiss-button"
          aria-label="Dismiss warning"
          title="Dismiss (will reappear if unresolved)"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <style>{`
        .alert-banner {
          background: linear-gradient(135deg, rgba(251, 191, 36, 0.15) 0%, rgba(245, 158, 11, 0.15) 100%);
          border: 2px solid rgb(251, 191, 36);
          border-radius: 8px;
          margin: 16px 0;
          box-shadow: 0 0 20px rgba(251, 191, 36, 0.3), 0 4px 6px rgba(0, 0, 0, 0.3);
          backdrop-filter: blur(10px);
        }

        .alert-banner-container {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          padding: 16px 20px;
          position: relative;
        }

        .alert-icon {
          flex-shrink: 0;
          color: rgb(251, 191, 36);
          margin-top: 2px;
        }

        .alert-content {
          flex: 1;
          min-width: 0;
        }

        .alert-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;
        }

        .alert-category {
          font-size: 10px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 1.2px;
          color: rgb(251, 191, 36);
        }

        .warning-count {
          font-size: 11px;
          font-weight: 600;
          color: rgb(245, 158, 11);
          background: rgba(251, 191, 36, 0.2);
          padding: 2px 8px;
          border-radius: 4px;
        }

        .alert-message {
          font-size: 14px;
          font-weight: 500;
          color: rgba(255, 255, 255, 0.95);
          line-height: 1.5;
          margin-bottom: 8px;
        }

        .alert-equipment {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: rgba(255, 255, 255, 0.7);
          margin-bottom: 8px;
        }

        .equipment-label {
          font-weight: 600;
          color: rgb(251, 191, 36);
        }

        .equipment-ids {
          font-family: 'Monaco', 'Courier New', monospace;
          color: rgba(255, 255, 255, 0.85);
        }

        .view-all-button {
          background: transparent;
          border: 1px solid rgba(251, 191, 36, 0.4);
          color: rgb(251, 191, 36);
          padding: 6px 12px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          margin-top: 4px;
        }

        .view-all-button:hover {
          background: rgba(251, 191, 36, 0.2);
          border-color: rgb(251, 191, 36);
          transform: translateX(2px);
        }

        .view-all-button:focus {
          outline: 2px solid rgb(251, 191, 36);
          outline-offset: 2px;
        }

        .dismiss-button {
          flex-shrink: 0;
          background: transparent;
          border: 1px solid rgba(251, 191, 36, 0.3);
          color: rgba(251, 191, 36, 0.7);
          padding: 8px;
          border-radius: 4px;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .dismiss-button:hover {
          background: rgba(251, 191, 36, 0.15);
          border-color: rgb(251, 191, 36);
          color: rgb(251, 191, 36);
        }

        .dismiss-button:focus {
          outline: 2px solid rgb(251, 191, 36);
          outline-offset: 2px;
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes pulse {
          0%, 100% {
            box-shadow: 0 0 20px rgba(251, 191, 36, 0.3), 0 4px 6px rgba(0, 0, 0, 0.3);
          }
          50% {
            box-shadow: 0 0 30px rgba(251, 191, 36, 0.5), 0 4px 6px rgba(0, 0, 0, 0.3);
          }
        }
      `}</style>
    </div>
  );
};
