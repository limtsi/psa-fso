import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AlertBanner } from '../../components/AlertBanner';
import { Alert, AlertSeverity } from '../../types';

describe('AlertBanner Component', () => {
  const mockWarning: Alert = {
    id: 'WARN-001',
    severity: AlertSeverity.WARNING,
    category: 'Equipment Performance',
    message: 'AGV battery levels below optimal threshold',
    timestamp: new Date('2026-02-14T05:00:00Z').toISOString(),
    acknowledgedAt: null,
    acknowledgedBy: null,
    dismissedAt: null,
    autoEscalateAt: new Date('2026-02-14T06:00:00Z').toISOString(),
    relatedEquipment: ['AGV-042', 'AGV-087']
  };

  const mockWarning2: Alert = {
    id: 'WARN-002',
    severity: AlertSeverity.WARNING,
    category: 'System Health',
    message: 'Network latency increasing on GTOS subsystem',
    timestamp: new Date('2026-02-14T05:10:00Z').toISOString(),
    acknowledgedAt: null,
    acknowledgedBy: null,
    dismissedAt: null,
    autoEscalateAt: new Date('2026-02-14T06:10:00Z').toISOString(),
    relatedEquipment: ['GTOS-PRIMARY']
  };

  let mockOnDismiss: ReturnType<typeof vi.fn>;
  let mockOnViewAll: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockOnDismiss = vi.fn();
    mockOnViewAll = vi.fn();
  });

  describe('Rendering', () => {
    it('should render nothing when no warnings', () => {
      const { container } = render(
        <AlertBanner warnings={[]} onDismiss={mockOnDismiss} />
      );
      expect(container.firstChild).toBeNull();
    });

    it('should render warning banner with single warning', () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText(mockWarning.category)).toBeInTheDocument();
      expect(screen.getByText(mockWarning.message)).toBeInTheDocument();
    });

    it('should display warning icon', () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      const icon = screen.getByRole('alert').querySelector('svg');
      expect(icon).toBeInTheDocument();
    });

    it('should display related equipment', () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      expect(screen.getByText('Equipment:')).toBeInTheDocument();
      expect(screen.getByText('AGV-042, AGV-087')).toBeInTheDocument();
    });

    it('should handle warning without equipment', () => {
      const warningNoEquipment: Alert = {
        ...mockWarning,
        relatedEquipment: []
      };
      
      render(<AlertBanner warnings={[warningNoEquipment]} onDismiss={mockOnDismiss} />);
      
      expect(screen.queryByText('Equipment:')).not.toBeInTheDocument();
    });
  });

  describe('Multiple Warnings', () => {
    it('should show warning count when multiple warnings exist', () => {
      render(
        <AlertBanner 
          warnings={[mockWarning, mockWarning2]} 
          onDismiss={mockOnDismiss}
          onViewAll={mockOnViewAll}
        />
      );
      
      expect(screen.getByText('2 Active Warnings')).toBeInTheDocument();
    });

    it('should have correct aria-label for warning count', () => {
      render(
        <AlertBanner 
          warnings={[mockWarning, mockWarning2]} 
          onDismiss={mockOnDismiss}
          onViewAll={mockOnViewAll}
        />
      );
      
      const countElement = screen.getByLabelText('2 active warnings');
      expect(countElement).toBeInTheDocument();
    });

    it('should not show warning count with single warning', () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      expect(screen.queryByText(/Active Warnings/)).not.toBeInTheDocument();
    });

    it('should display "View All Warnings" button when multiple warnings and onViewAll provided', () => {
      render(
        <AlertBanner 
          warnings={[mockWarning, mockWarning2]} 
          onDismiss={mockOnDismiss}
          onViewAll={mockOnViewAll}
        />
      );
      
      expect(screen.getByRole('button', { name: /View all warnings/i })).toBeInTheDocument();
    });

    it('should not show "View All Warnings" button when onViewAll not provided', () => {
      render(
        <AlertBanner 
          warnings={[mockWarning, mockWarning2]} 
          onDismiss={mockOnDismiss}
        />
      );
      
      expect(screen.queryByRole('button', { name: /View all warnings/i })).not.toBeInTheDocument();
    });

    it('should call onViewAll when "View All Warnings" clicked', () => {
      render(
        <AlertBanner 
          warnings={[mockWarning, mockWarning2]} 
          onDismiss={mockOnDismiss}
          onViewAll={mockOnViewAll}
        />
      );
      
      const viewAllButton = screen.getByRole('button', { name: /View all warnings/i });
      fireEvent.click(viewAllButton);
      
      expect(mockOnViewAll).toHaveBeenCalledTimes(1);
    });

    it('should display first warning when multiple exist', () => {
      render(
        <AlertBanner 
          warnings={[mockWarning, mockWarning2]} 
          onDismiss={mockOnDismiss}
        />
      );
      
      expect(screen.getByText(mockWarning.message)).toBeInTheDocument();
      expect(screen.queryByText(mockWarning2.message)).not.toBeInTheDocument();
    });
  });

  describe('Dismissal', () => {
    it('should have dismiss button', () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      expect(screen.getByRole('button', { name: /Dismiss warning/i })).toBeInTheDocument();
    });

    it('should hide banner immediately when dismiss clicked', async () => {
      const { container } = render(
        <AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />
      );
      
      const dismissButton = screen.getByRole('button', { name: /Dismiss warning/i });
      fireEvent.click(dismissButton);
      
      // Banner should be hidden immediately
      await waitFor(() => {
        expect(container.firstChild).toBeNull();
      });
    });

    it('should call onDismiss after animation delay', async () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      const dismissButton = screen.getByRole('button', { name: /Dismiss warning/i });
      fireEvent.click(dismissButton);
      
      expect(mockOnDismiss).not.toHaveBeenCalled();
      
      // Wait for 300ms animation delay
      await waitFor(() => {
        expect(mockOnDismiss).toHaveBeenCalledWith(mockWarning.id);
      }, { timeout: 1000 });
      
      expect(mockOnDismiss).toHaveBeenCalledTimes(1);
    });

    it('should show dismiss button tooltip', () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      const dismissButton = screen.getByRole('button', { name: /Dismiss warning/i });
      expect(dismissButton).toHaveAttribute('title', 'Dismiss (will reappear if unresolved)');
    });
  });

  describe('Accessibility', () => {
    it('should have role="alert"', () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('should have aria-live="assertive"', () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      const banner = screen.getByRole('alert');
      expect(banner).toHaveAttribute('aria-live', 'assertive');
    });

    it('should have aria-atomic="true"', () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      const banner = screen.getByRole('alert');
      expect(banner).toHaveAttribute('aria-atomic', 'true');
    });

    it('should have accessible button labels', () => {
      render(
        <AlertBanner 
          warnings={[mockWarning, mockWarning2]} 
          onDismiss={mockOnDismiss}
          onViewAll={mockOnViewAll}
        />
      );
      
      expect(screen.getByRole('button', { name: /Dismiss warning/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /View all warnings/i })).toBeInTheDocument();
    });

    it('should mark icon as decorative with aria-hidden', () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      const iconContainer = screen.getByRole('alert').querySelector('.alert-icon');
      expect(iconContainer).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('Visibility State', () => {
    it('should reappear when new warnings arrive', () => {
      const { rerender } = render(
        <AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />
      );
      
      expect(screen.getByText(mockWarning.message)).toBeInTheDocument();
      
      // Warnings change to different warning
      rerender(
        <AlertBanner warnings={[mockWarning2]} onDismiss={mockOnDismiss} />
      );
      
      // Banner visible with new warning
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText(mockWarning2.message)).toBeInTheDocument();
    });

    it('should remain visible when warnings array changes but not dismissed', () => {
      const { rerender } = render(
        <AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />
      );
      
      expect(screen.getByText(mockWarning.message)).toBeInTheDocument();
      
      // Warnings array changes (different warning)
      rerender(
        <AlertBanner warnings={[mockWarning2]} onDismiss={mockOnDismiss} />
      );
      
      // Banner still visible with new warning
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText(mockWarning2.message)).toBeInTheDocument();
    });
  });

  describe('Styling and Animation', () => {
    it('should apply slideIn and pulse animations when visible', () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      const banner = screen.getByRole('alert');
      expect(banner).toHaveStyle({
        animation: 'slideIn 0.3s ease-out, pulse 2s ease-in-out infinite'
      });
    });

    it('should have correct CSS classes', () => {
      render(<AlertBanner warnings={[mockWarning]} onDismiss={mockOnDismiss} />);
      
      expect(screen.getByRole('alert')).toHaveClass('alert-banner');
      expect(screen.getByRole('alert').querySelector('.alert-banner-container')).toBeInTheDocument();
      expect(screen.getByRole('alert').querySelector('.alert-icon')).toBeInTheDocument();
      expect(screen.getByRole('alert').querySelector('.alert-content')).toBeInTheDocument();
    });
  });
});
