import React, { useState } from 'react';
import { Alert, AlertSeverity } from '../types';

interface AlertDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: Alert[];
  onAcknowledge: (alertId: string) => void;
  onDismissWarning: (alertId: string) => void;
}

type FilterSeverity = 'all' | 'critical' | 'warning' | 'info';
type SortBy = 'newest' | 'oldest' | 'severity';

export const AlertDrawer: React.FC<AlertDrawerProps> = ({
  isOpen,
  onClose,
  alerts,
  onAcknowledge,
  onDismissWarning,
}) => {
  const [filterSeverity, setFilterSeverity] = useState<FilterSeverity>('all');
  const [sortBy, setSortBy] = useState<SortBy>('newest');

  // Filter alerts by severity
  const filteredAlerts = alerts.filter(alert => {
    if (filterSeverity === 'all') return true;
    if (filterSeverity === 'critical') return alert.severity === AlertSeverity.CRITICAL;
    if (filterSeverity === 'warning') return alert.severity === AlertSeverity.WARNING;
    if (filterSeverity === 'info') return alert.severity === AlertSeverity.INFO;
    return true;
  });

  // Sort alerts
  const sortedAlerts = [...filteredAlerts].sort((a, b) => {
    if (sortBy === 'newest') {
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    }
    if (sortBy === 'oldest') {
      return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
    }
    if (sortBy === 'severity') {
      const severityOrder = { [AlertSeverity.CRITICAL]: 0, [AlertSeverity.WARNING]: 1, [AlertSeverity.INFO]: 2 };
      return severityOrder[a.severity] - severityOrder[b.severity];
    }
    return 0;
  });

  // Get severity badge color
  const getSeverityColor = (severity: AlertSeverity) => {
    switch (severity) {
      case AlertSeverity.CRITICAL: return 'bg-red-500 text-white';
      case AlertSeverity.WARNING: return 'bg-amber-500 text-white';
      case AlertSeverity.INFO: return 'bg-blue-500 text-white';
      default: return 'bg-slate-500 text-white';
    }
  };

  // Format timestamp
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return date.toLocaleDateString();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div
        className="fixed top-0 right-0 h-full w-full md:w-[500px] bg-[#1e293b] shadow-2xl z-50 flex flex-col animate-[slideInRight_0.3s_ease-out]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="alert-drawer-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <h2 id="alert-drawer-title" className="text-xl font-bold text-white">
            All Alerts
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-700 transition-colors"
            aria-label="Close alert drawer"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-slate-700 space-y-3">
          {/* Severity Filter */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 block">
              Filter by Severity
            </label>
            <div className="flex gap-2">
              {(['all', 'critical', 'warning', 'info'] as FilterSeverity[]).map(severity => (
                <button
                  key={severity}
                  onClick={() => setFilterSeverity(severity)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                    filterSeverity === severity
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {severity.charAt(0).toUpperCase() + severity.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Sort */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 block">
              Sort By
            </label>
            <div className="flex gap-2">
              {(['newest', 'oldest', 'severity'] as SortBy[]).map(sort => (
                <button
                  key={sort}
                  onClick={() => setSortBy(sort)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                    sortBy === sort
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {sort.charAt(0).toUpperCase() + sort.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Alert List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {sortedAlerts.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <svg className="mx-auto mb-4" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <p className="font-medium">No alerts found</p>
              <p className="text-sm mt-1">Try adjusting your filters</p>
            </div>
          ) : (
            sortedAlerts.map(alert => (
              <div
                key={alert.id}
                className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 hover:border-slate-600 transition-colors"
              >
                {/* Alert Header */}
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-[9px] font-bold px-2 py-1 rounded ${getSeverityColor(alert.severity)}`}>
                      {alert.severity}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      {alert.category}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">
                    {formatTimestamp(alert.timestamp)}
                  </span>
                </div>

                {/* Alert Message */}
                <p className="text-sm text-slate-200 mb-3">{alert.message}</p>

                {/* Equipment */}
                {alert.relatedEquipment && (
                  <div className="text-xs text-slate-400 mb-3">
                    <span className="font-semibold">Equipment: </span>
                    <span className="font-mono">{alert.relatedEquipment}</span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                  {alert.severity === AlertSeverity.CRITICAL && alert.status === 'active' && (
                    <button
                      onClick={() => onAcknowledge(alert.id)}
                      className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded transition-colors"
                    >
                      Acknowledge
                    </button>
                  )}
                  {alert.severity === AlertSeverity.WARNING && alert.status === 'active' && (
                    <button
                      onClick={() => onDismissWarning(alert.id)}
                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded transition-colors"
                    >
                      Dismiss
                    </button>
                  )}
                  {alert.status === 'acknowledged' && (
                    <span className="px-3 py-1.5 bg-green-900/30 text-green-400 text-xs font-semibold rounded border border-green-700">
                      ✓ Acknowledged
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-700 bg-slate-800/50">
          <div className="text-sm text-slate-400 text-center">
            Showing <span className="font-bold text-white">{sortedAlerts.length}</span> of{' '}
            <span className="font-bold text-white">{alerts.length}</span> alerts
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
      `}</style>
    </>
  );
};
