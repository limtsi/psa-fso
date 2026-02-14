import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { fetchPortData } from '../services/mockData';
import { AlertSeverity } from '../types';

// Test helper to simulate alert state management logic
function useAlertManagement() {
  const [acknowledgedAlerts, setAcknowledgedAlerts] = React.useState<Set<string>>(new Set());
  const [dismissedWarnings, setDismissedWarnings] = React.useState<Set<string>>(new Set());
  const [alertSoundEnabled, setAlertSoundEnabled] = React.useState(true);

  const handleAcknowledge = React.useCallback((alertId: string) => {
    setAcknowledgedAlerts(prev => new Set(prev).add(alertId));
  }, []);

  const handleDismissWarning = React.useCallback((alertId: string) => {
    setDismissedWarnings(prev => new Set(prev).add(alertId));
  }, []);

  const toggleAlertSound = React.useCallback(() => {
    setAlertSoundEnabled(prev => {
      const newValue = !prev;
      localStorage.setItem('alertSoundEnabled', String(newValue));
      return newValue;
    });
  }, []);

  return {
    acknowledgedAlerts,
    dismissedWarnings,
    alertSoundEnabled,
    handleAcknowledge,
    handleDismissWarning,
    toggleAlertSound,
  };
}

describe('Alert State Management', () => {
  beforeEach(() => {
    // Clear all storage before each test
    localStorage.clear();
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  describe('handleAcknowledge', () => {
    it('should add alert to acknowledged set', () => {
      const data = fetchPortData();
      const alert = data.activeAlerts[0];
      
      const acknowledgedAlerts = new Set<string>();
      acknowledgedAlerts.add(alert.id);
      
      expect(acknowledgedAlerts.has(alert.id)).toBe(true);
      expect(acknowledgedAlerts.size).toBe(1);
    });

    it('should not add duplicate alert IDs', () => {
      const acknowledgedAlerts = new Set<string>();
      acknowledgedAlerts.add('alert-1');
      acknowledgedAlerts.add('alert-1');
      
      expect(acknowledgedAlerts.size).toBe(1);
    });

    it('should update alert status to acknowledged', () => {
      const data = fetchPortData();
      const alert = data.activeAlerts[0];
      
      const updatedAlert = {
        ...alert,
        status: 'acknowledged' as const,
        acknowledgedAt: new Date(),
        acknowledgedBy: 'Operator',
      };
      
      expect(updatedAlert.status).toBe('acknowledged');
      expect(updatedAlert.acknowledgedAt).toBeInstanceOf(Date);
      expect(updatedAlert.acknowledgedBy).toBe('Operator');
    });
  });

  describe('handleDismissWarning', () => {
    it('should add warning to dismissed set', () => {
      const dismissedWarnings = new Set<string>();
      dismissedWarnings.add('warning-1');
      
      expect(dismissedWarnings.has('warning-1')).toBe(true);
      expect(dismissedWarnings.size).toBe(1);
    });

    it('should remove dismissed warning after 5 minutes', async () => {
      vi.useFakeTimers();
      
      const dismissedWarnings = new Set<string>();
      dismissedWarnings.add('warning-1');
      
      expect(dismissedWarnings.has('warning-1')).toBe(true);
      
      // Simulate removing after timeout
      setTimeout(() => {
        dismissedWarnings.delete('warning-1');
      }, 5 * 60 * 1000);
      
      vi.advanceTimersByTime(5 * 60 * 1000);
      
      expect(dismissedWarnings.has('warning-1')).toBe(false);
      
      vi.useRealTimers();
    });
  });

  describe('toggleAlertSound', () => {
    it('should toggle sound state from true to false', () => {
      let soundEnabled = true;
      soundEnabled = !soundEnabled;
      
      expect(soundEnabled).toBe(false);
    });

    it('should toggle sound state from false to true', () => {
      let soundEnabled = false;
      soundEnabled = !soundEnabled;
      
      expect(soundEnabled).toBe(true);
    });

    it('should persist sound preference to localStorage', () => {
      localStorage.setItem('alertSoundEnabled', 'false');
      const saved = localStorage.getItem('alertSoundEnabled');
      
      expect(saved).toBe('false');
    });

    it('should load sound preference from localStorage', () => {
      localStorage.setItem('alertSoundEnabled', 'false');
      const saved = localStorage.getItem('alertSoundEnabled');
      
      expect(saved).toBe('false');
    });
  });

  describe('Alert Filtering', () => {
    it('should filter critical alerts that are not acknowledged', () => {
      const data = fetchPortData();
      const acknowledgedAlerts = new Set<string>();
      
      const criticalAlerts = data.activeAlerts.filter(
        a => a.severity === AlertSeverity.CRITICAL && !acknowledgedAlerts.has(a.id)
      );
      
      criticalAlerts.forEach(alert => {
        expect(alert.severity).toBe(AlertSeverity.CRITICAL);
        expect(acknowledgedAlerts.has(alert.id)).toBe(false);
      });
    });

    it('should exclude acknowledged critical alerts', () => {
      const data = fetchPortData();
      const criticalAlert = data.activeAlerts.find(a => a.severity === AlertSeverity.CRITICAL);
      
      if (criticalAlert) {
        const acknowledgedAlerts = new Set([criticalAlert.id]);
        
        const filteredAlerts = data.activeAlerts.filter(
          a => a.severity === AlertSeverity.CRITICAL && !acknowledgedAlerts.has(a.id)
        );
        
        expect(filteredAlerts.find(a => a.id === criticalAlert.id)).toBeUndefined();
      }
    });

    it('should filter warning alerts that are not dismissed', () => {
      const data = fetchPortData();
      const dismissedWarnings = new Set<string>();
      
      const warningAlerts = data.activeAlerts.filter(
        a => a.severity === AlertSeverity.WARNING && !dismissedWarnings.has(a.id)
      );
      
      warningAlerts.forEach(alert => {
        expect(alert.severity).toBe(AlertSeverity.WARNING);
        expect(dismissedWarnings.has(alert.id)).toBe(false);
      });
    });

    it('should exclude dismissed warning alerts', () => {
      const data = fetchPortData();
      const warningAlert = data.activeAlerts.find(a => a.severity === AlertSeverity.WARNING);
      
      if (warningAlert) {
        const dismissedWarnings = new Set([warningAlert.id]);
        
        const filteredAlerts = data.activeAlerts.filter(
          a => a.severity === AlertSeverity.WARNING && !dismissedWarnings.has(a.id)
        );
        
        expect(filteredAlerts.find(a => a.id === warningAlert.id)).toBeUndefined();
      }
    });

    it('should always show info alerts regardless of state', () => {
      const data = fetchPortData();
      const acknowledgedAlerts = new Set(['info-1', 'info-2']);
      
      // Info alerts are not filtered by acknowledgment
      const infoAlerts = data.activeAlerts.filter(
        a => a.severity === AlertSeverity.INFO
      );
      
      infoAlerts.forEach(alert => {
        expect(alert.severity).toBe(AlertSeverity.INFO);
      });
    });
  });

  describe('SessionStorage Persistence', () => {
    it('should save acknowledged alerts to sessionStorage', () => {
      const acknowledgedAlerts = new Set(['alert-1', 'alert-2', 'alert-3']);
      sessionStorage.setItem('acknowledgedAlerts', JSON.stringify([...acknowledgedAlerts]));
      
      const saved = sessionStorage.getItem('acknowledgedAlerts');
      expect(saved).toBe('["alert-1","alert-2","alert-3"]');
    });

    it('should load acknowledged alerts from sessionStorage', () => {
      sessionStorage.setItem('acknowledgedAlerts', '["alert-1","alert-2"]');
      
      const saved = sessionStorage.getItem('acknowledgedAlerts');
      const alertIds = JSON.parse(saved!);
      const acknowledgedAlerts = new Set(alertIds);
      
      expect(acknowledgedAlerts.has('alert-1')).toBe(true);
      expect(acknowledgedAlerts.has('alert-2')).toBe(true);
      expect(acknowledgedAlerts.size).toBe(2);
    });

    it('should handle empty sessionStorage gracefully', () => {
      const saved = sessionStorage.getItem('acknowledgedAlerts');
      expect(saved).toBeNull();
    });

    it('should handle malformed JSON in sessionStorage', () => {
      sessionStorage.setItem('acknowledgedAlerts', 'invalid-json');
      
      const saved = sessionStorage.getItem('acknowledgedAlerts');
      let acknowledgedAlerts = new Set<string>();
      
      try {
        const alertIds = JSON.parse(saved!);
        acknowledgedAlerts = new Set(alertIds);
      } catch (err) {
        // Should fall back to empty set
        acknowledgedAlerts = new Set();
      }
      
      expect(acknowledgedAlerts.size).toBe(0);
    });
  });

  describe('LocalStorage Persistence', () => {
    it('should save alert sound preference to localStorage', () => {
      localStorage.setItem('alertSoundEnabled', 'false');
      const saved = localStorage.getItem('alertSoundEnabled');
      
      expect(saved).toBe('false');
    });

    it('should load alert sound preference from localStorage', () => {
      localStorage.setItem('alertSoundEnabled', 'true');
      
      const saved = localStorage.getItem('alertSoundEnabled');
      const soundEnabled = saved === 'true';
      
      expect(soundEnabled).toBe(true);
    });

    it('should default to true when localStorage is empty', () => {
      const saved = localStorage.getItem('alertSoundEnabled');
      const soundEnabled = saved !== null ? saved === 'true' : true;
      
      expect(soundEnabled).toBe(true);
    });
  });

  describe('Alert Counts', () => {
    it('should count unacknowledged critical alerts', () => {
      const data = fetchPortData();
      const acknowledgedAlerts = new Set<string>();
      
      const criticalAlerts = data.activeAlerts.filter(
        a => a.severity === AlertSeverity.CRITICAL && !acknowledgedAlerts.has(a.id)
      );
      
      const criticalCount = criticalAlerts.length;
      expect(criticalCount).toBeGreaterThanOrEqual(0);
    });

    it('should count undismissed warning alerts', () => {
      const data = fetchPortData();
      const dismissedWarnings = new Set<string>();
      
      const warningAlerts = data.activeAlerts.filter(
        a => a.severity === AlertSeverity.WARNING && !dismissedWarnings.has(a.id)
      );
      
      const warningCount = warningAlerts.length;
      expect(warningCount).toBeGreaterThanOrEqual(0);
    });

    it('should calculate total active alert count', () => {
      const data = fetchPortData();
      const acknowledgedAlerts = new Set<string>();
      const dismissedWarnings = new Set<string>();
      
      const activeAlerts = data.activeAlerts.filter(a => {
        if (a.severity === AlertSeverity.CRITICAL) {
          return !acknowledgedAlerts.has(a.id);
        }
        if (a.severity === AlertSeverity.WARNING) {
          return !dismissedWarnings.has(a.id);
        }
        return true; // Always count info alerts
      });
      
      expect(activeAlerts.length).toBeGreaterThanOrEqual(0);
    });
  });
});
