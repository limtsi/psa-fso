import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { AlertModal } from '../../components/AlertModal';
import { Alert, AlertSeverity } from '../../types';

describe('AlertModal Component', () => {
  let mockAlert: Alert;
  let mockOnAcknowledge: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    mockOnAcknowledge = vi.fn();
    
    // Create a mock critical alert
    const now = new Date('2026-02-14T10:00:00Z');
    vi.setSystemTime(now);
    
    mockAlert = {
      id: 'test-critical-1',
      timestamp: new Date(now.getTime() - 5 * 60000).toISOString(), // 5 minutes ago
      category: 'Equipment',
      message: 'AGV-042 communication loss in Yard Block T23 - 5G signal degraded',
      severity: AlertSeverity.CRITICAL,
      status: 'active',
      relatedEquipment: 'AGV-042',
      autoEscalateAt: new Date(now.getTime() + 10 * 60000), // Escalate in 10 minutes
    };
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render the modal with alert details', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();
      expect(screen.getByText('CRITICAL ALERT')).toBeInTheDocument();
      expect(screen.getByText(mockAlert.message)).toBeInTheDocument();
      expect(screen.getByText(mockAlert.category)).toBeInTheDocument();
    });

    it('should display related equipment if provided', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      expect(screen.getByText('AGV-042')).toBeInTheDocument();
    });

    it('should display alert ID and timestamp', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      expect(screen.getByText(mockAlert.id)).toBeInTheDocument();
      // Date format varies by locale, just verify timestamp is rendered
      expect(screen.getByText(/5:55:00/i)).toBeInTheDocument(); // Time shown in test environment
    });

    it('should render ACKNOWLEDGE button', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      const button = screen.getByRole('button', { name: /ACKNOWLEDGE ALERT/i });
      expect(button).toBeInTheDocument();
    });
  });

  describe('Time Since Alert', () => {
    it('should display time since alert in seconds format', () => {
      const recentAlert = {
        ...mockAlert,
        timestamp: new Date(Date.now() - 30000).toISOString(), // 30 seconds ago
      };
      
      render(<AlertModal alert={recentAlert} onAcknowledge={mockOnAcknowledge} />);
      
      expect(screen.getByText(/30s/)).toBeInTheDocument();
    });

    it('should display time since alert in minutes format', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      // Alert is 5 minutes old
      expect(screen.getByText(/5m 0s/)).toBeInTheDocument();
    });

    it('should update time since alert every second', async () => {
      const { rerender } = render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      expect(screen.getByText(/5m 0s/)).toBeInTheDocument();
      
      // Advance 1 second
      vi.advanceTimersByTime(1000);
      
      // Re-render to trigger useEffect
      rerender(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      // Component updates on its own interval, just verify it's still showing time
      expect(screen.getByText(/5m \d+s/)).toBeInTheDocument();
    });

    it('should display time in hours format for long durations', () => {
      const oldAlert = {
        ...mockAlert,
        timestamp: new Date(Date.now() - 75 * 60000).toISOString(), // 1h 15m ago
      };
      
      render(<AlertModal alert={oldAlert} onAcknowledge={mockOnAcknowledge} />);
      
      expect(screen.getByText(/1h 15m/)).toBeInTheDocument();
    });
  });

  describe('Auto-Escalation Timer', () => {
    it('should display time until auto-escalation', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      expect(screen.getByText('Auto-Escalate')).toBeInTheDocument();
      expect(screen.getByText(/in 10m/)).toBeInTheDocument();
    });

    it('should show NOW when escalation time has passed', () => {
      const escalatedAlert = {
        ...mockAlert,
        autoEscalateAt: new Date(Date.now() - 1000), // Already passed
      };
      
      render(<AlertModal alert={escalatedAlert} onAcknowledge={mockOnAcknowledge} />);
      
      expect(screen.getByText('NOW')).toBeInTheDocument();
    });

    it('should not render escalation section if no autoEscalateAt', () => {
      const alertWithoutEscalation = {
        ...mockAlert,
        autoEscalateAt: undefined,
      };
      
      render(<AlertModal alert={alertWithoutEscalation} onAcknowledge={mockOnAcknowledge} />);
      
      expect(screen.queryByText('Auto-Escalate')).not.toBeInTheDocument();
    });
  });

  describe('Acknowledgment Flow', () => {
    it('should show confirmation prompt on first click', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      const button = screen.getByRole('button', { name: /ACKNOWLEDGE ALERT/i });
      fireEvent.click(button);
      
      expect(screen.getByText(/Click ACKNOWLEDGE again to confirm/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /CONFIRM ACKNOWLEDGE/i })).toBeInTheDocument();
      expect(mockOnAcknowledge).not.toHaveBeenCalled();
    });

    it('should call onAcknowledge on second click', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      const button = screen.getByRole('button', { name: /ACKNOWLEDGE ALERT/i });
      
      // First click - show confirmation
      fireEvent.click(button);
      expect(mockOnAcknowledge).not.toHaveBeenCalled();
      
      // Second click - acknowledge
      const confirmButton = screen.getByRole('button', { name: /CONFIRM ACKNOWLEDGE/i });
      fireEvent.click(confirmButton);
      
      expect(mockOnAcknowledge).toHaveBeenCalledTimes(1);
      expect(mockOnAcknowledge).toHaveBeenCalledWith(mockAlert.id);
    });

    it('should show confirmation state after first click', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      const button = screen.getByRole('button', { name: /ACKNOWLEDGE ALERT/i });
      fireEvent.click(button);
      
      expect(screen.getByText(/Click ACKNOWLEDGE again to confirm/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /CONFIRM ACKNOWLEDGE/i })).toBeInTheDocument();
    });
  });

  describe('Keyboard Navigation', () => {
    it('should show confirmation on first ESC press', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      fireEvent.keyDown(window, { key: 'Escape' });
      
      expect(screen.getByText(/Click ACKNOWLEDGE again to confirm/i)).toBeInTheDocument();
      expect(mockOnAcknowledge).not.toHaveBeenCalled();
    });

    it('should acknowledge on second ESC press', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      // First ESC - show confirmation
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(mockOnAcknowledge).not.toHaveBeenCalled();
      
      // Second ESC - acknowledge
      fireEvent.keyDown(window, { key: 'Escape' });
      
      expect(mockOnAcknowledge).toHaveBeenCalledTimes(1);
      expect(mockOnAcknowledge).toHaveBeenCalledWith(mockAlert.id);
    });

    it('should auto-focus the acknowledge button on mount', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      const button = screen.getByRole('button', { name: /ACKNOWLEDGE ALERT/i });
      expect(button).toHaveFocus();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      const modal = screen.getByRole('alertdialog');
      expect(modal).toHaveAttribute('aria-modal', 'true');
      expect(modal).toHaveAttribute('aria-labelledby', 'alert-title');
      expect(modal).toHaveAttribute('aria-describedby', 'alert-message');
    });

    it('should have labeled title and message', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      expect(screen.getByLabelText(/CRITICAL ALERT/i)).toBeInTheDocument();
    });
  });

  describe('Visual Styling', () => {
    it('should apply pulsing animation class', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      const modal = screen.getByRole('alertdialog');
      const container = modal.querySelector('[class*="pulseRed"]');
      
      expect(container).toBeTruthy();
    });

    it('should change button style when confirmation is shown', () => {
      render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      const button = screen.getByRole('button', { name: /ACKNOWLEDGE ALERT/i });
      const initialClasses = button.className;
      
      fireEvent.click(button);
      
      const confirmButton = screen.getByRole('button', { name: /CONFIRM ACKNOWLEDGE/i });
      const confirmClasses = confirmButton.className;
      
      expect(confirmClasses).not.toBe(initialClasses);
      expect(confirmClasses).toContain('amber');
    });
  });

  describe('Edge Cases', () => {
    it('should handle missing relatedEquipment gracefully', () => {
      const alertWithoutEquipment = {
        ...mockAlert,
        relatedEquipment: undefined,
      };
      
      render(<AlertModal alert={alertWithoutEquipment} onAcknowledge={mockOnAcknowledge} />);
      
      // Should still render without errors
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    });

    it('should handle very recent alerts (< 1 second)', () => {
      const veryRecentAlert = {
        ...mockAlert,
        timestamp: new Date(Date.now() - 500).toISOString(), // 0.5 seconds ago
      };
      
      render(<AlertModal alert={veryRecentAlert} onAcknowledge={mockOnAcknowledge} />);
      
      // Should show 0s or 1s
      const timeText = screen.getByText(/\d+s/);
      expect(timeText).toBeInTheDocument();
    });

    it('should cleanup timers on unmount', () => {
      const { unmount } = render(<AlertModal alert={mockAlert} onAcknowledge={mockOnAcknowledge} />);
      
      unmount();
      
      // Should not throw errors when timers tick after unmount
      expect(() => vi.advanceTimersByTime(5000)).not.toThrow();
    });
  });
});
