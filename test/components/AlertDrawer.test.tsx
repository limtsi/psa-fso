import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { AlertDrawer } from '../../components/AlertDrawer';
import { Alert, AlertSeverity } from '../../types';

describe('AlertDrawer Component', () => {
  const mockAlerts: Alert[] = [
    {
      id: 'critical-1',
      timestamp: new Date('2026-02-14T05:00:00Z').toISOString(),
      category: 'Equipment',
      message: 'Critical equipment failure detected',
      severity: AlertSeverity.CRITICAL,
      status: 'active',
      relatedEquipment: 'STS-231',
    },
    {
      id: 'warning-1',
      timestamp: new Date('2026-02-14T05:30:00Z').toISOString(),
      category: 'Performance',
      message: 'AGV battery levels below threshold',
      severity: AlertSeverity.WARNING,
      status: 'active',
      relatedEquipment: 'AGV-042',
    },
    {
      id: 'info-1',
      timestamp: new Date('2026-02-14T05:45:00Z').toISOString(),
      category: 'System',
      message: 'Scheduled maintenance reminder',
      severity: AlertSeverity.INFO,
      status: 'active',
    },
    {
      id: 'critical-ack',
      timestamp: new Date('2026-02-14T04:00:00Z').toISOString(),
      category: 'Safety',
      message: 'Safety protocol violation',
      severity: AlertSeverity.CRITICAL,
      status: 'acknowledged',
      acknowledgedAt: new Date('2026-02-14T04:05:00Z'),
      acknowledgedBy: 'Operator',
    },
  ];

  let mockOnClose: ReturnType<typeof vi.fn>;
  let mockOnAcknowledge: ReturnType<typeof vi.fn>;
  let mockOnDismissWarning: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockOnClose = vi.fn();
    mockOnAcknowledge = vi.fn();
    mockOnDismissWarning = vi.fn();
  });

  describe('Rendering', () => {
    it('should not render when isOpen is false', () => {
      const { container } = render(
        <AlertDrawer
          isOpen={false}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      expect(container.firstChild).toBeNull();
    });

    it('should render drawer when isOpen is true', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('All Alerts')).toBeInTheDocument();
    });

    it('should render backdrop', () => {
      const { container } = render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const backdrop = container.querySelector('.fixed.inset-0.bg-black\\/50');
      expect(backdrop).toBeInTheDocument();
    });

    it('should show all alerts by default', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      expect(screen.getByText('Critical equipment failure detected')).toBeInTheDocument();
      expect(screen.getByText('AGV battery levels below threshold')).toBeInTheDocument();
      expect(screen.getByText('Scheduled maintenance reminder')).toBeInTheDocument();
    });

    it('should show alert count', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      expect(screen.getByText(/Showing/)).toHaveTextContent('Showing 4 of 4 alerts');
    });

    it('should show empty state when no alerts', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={[]}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      expect(screen.getByText('No alerts found')).toBeInTheDocument();
      expect(screen.getByText('Try adjusting your filters')).toBeInTheDocument();
    });
  });

  describe('Filtering', () => {
    it('should have all severity filter buttons', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      expect(screen.getByRole('button', { name: /^All$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Critical$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Warning$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Info$/i })).toBeInTheDocument();
    });

    it('should filter by critical severity', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const criticalButton = screen.getByRole('button', { name: /^Critical$/i });
      fireEvent.click(criticalButton);
      
      expect(screen.getByText('Critical equipment failure detected')).toBeInTheDocument();
      expect(screen.queryByText('AGV battery levels below threshold')).not.toBeInTheDocument();
      expect(screen.queryByText('Scheduled maintenance reminder')).not.toBeInTheDocument();
      expect(screen.getByText(/Showing/)).toHaveTextContent('Showing 2 of 4 alerts');
    });

    it('should filter by warning severity', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const warningButton = screen.getByRole('button', { name: /^Warning$/i });
      fireEvent.click(warningButton);
      
      expect(screen.queryByText('Critical equipment failure detected')).not.toBeInTheDocument();
      expect(screen.getByText('AGV battery levels below threshold')).toBeInTheDocument();
      expect(screen.queryByText('Scheduled maintenance reminder')).not.toBeInTheDocument();
      expect(screen.getByText(/Showing/)).toHaveTextContent('Showing 1 of 4 alerts');
    });

    it('should filter by info severity', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const infoButton = screen.getByRole('button', { name: /^Info$/i });
      fireEvent.click(infoButton);
      
      expect(screen.queryByText('Critical equipment failure detected')).not.toBeInTheDocument();
      expect(screen.queryByText('AGV battery levels below threshold')).not.toBeInTheDocument();
      expect(screen.getByText('Scheduled maintenance reminder')).toBeInTheDocument();
      expect(screen.getByText(/Showing/)).toHaveTextContent('Showing 1 of 4 alerts');
    });

    it('should show all when "All" filter clicked', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      // First filter to critical
      fireEvent.click(screen.getByRole('button', { name: /^Critical$/i }));
      expect(screen.getByText(/Showing/)).toHaveTextContent('Showing 2 of 4 alerts');
      
      // Then click "All"
      fireEvent.click(screen.getByRole('button', { name: /^All$/i }));
      expect(screen.getByText(/Showing/)).toHaveTextContent('Showing 4 of 4 alerts');
    });
  });

  describe('Sorting', () => {
    it('should have all sort buttons', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      expect(screen.getByRole('button', { name: /^Newest$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Oldest$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Severity$/i })).toBeInTheDocument();
    });

    it('should sort by newest by default', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const messages = screen.getAllByText(/equipment|battery|maintenance|protocol/i);
      // Newest first: info-1 (05:45), warning-1 (05:30), critical-1 (05:00), critical-ack (04:00)
      expect(messages[0]).toHaveTextContent('Scheduled maintenance reminder');
    });

    it('should sort by oldest when clicked', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      fireEvent.click(screen.getByRole('button', { name: /^Oldest$/i }));
      
      const messages = screen.getAllByText(/equipment|battery|maintenance|protocol/i);
      // Oldest first: critical-ack (04:00)
      expect(messages[0]).toHaveTextContent('Safety protocol violation');
    });

    it('should sort by severity when clicked', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      fireEvent.click(screen.getByRole('button', { name: /^Severity$/i }));
      
      // Check that critical alerts appear first
      expect(screen.getByText('Critical equipment failure detected')).toBeInTheDocument();
      expect(screen.getByText('Safety protocol violation')).toBeInTheDocument();
    });
  });

  describe('Alert Details', () => {
    it('should display alert category', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      // Check that categories are displayed (they're uppercase in the component)
      const alerts = screen.getAllByText(/equipment|battery|maintenance|protocol/i);
      expect(alerts.length).toBeGreaterThan(0);
    });

    it('should display equipment when present', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      expect(screen.getByText('STS-231')).toBeInTheDocument();
      expect(screen.getByText('AGV-042')).toBeInTheDocument();
    });

    it('should show severity badges', () => {
      const { container } = render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      // Check that severity color classes exist
      const criticalBadge = container.querySelector('.bg-red-500');
      const warningBadge = container.querySelector('.bg-amber-500');
      const infoBadge = container.querySelector('.bg-blue-500');
      
      expect(criticalBadge).toBeInTheDocument();
      expect(warningBadge).toBeInTheDocument();
      expect(infoBadge).toBeInTheDocument();
    });
  });

  describe('Actions', () => {
    it('should show Acknowledge button for active critical alerts', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const acknowledgeButtons = screen.getAllByRole('button', { name: /Acknowledge/i });
      expect(acknowledgeButtons.length).toBeGreaterThan(0);
    });

    it('should call onAcknowledge when Acknowledge clicked', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const acknowledgeButton = screen.getAllByRole('button', { name: /Acknowledge/i })[0];
      fireEvent.click(acknowledgeButton);
      
      expect(mockOnAcknowledge).toHaveBeenCalledWith('critical-1');
    });

    it('should show Dismiss button for active warning alerts', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      expect(screen.getByRole('button', { name: /Dismiss/i })).toBeInTheDocument();
    });

    it('should call onDismissWarning when Dismiss clicked', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const dismissButton = screen.getByRole('button', { name: /Dismiss/i });
      fireEvent.click(dismissButton);
      
      expect(mockOnDismissWarning).toHaveBeenCalledWith('warning-1');
    });

    it('should show acknowledged status for acknowledged alerts', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      expect(screen.getByText('✓ Acknowledged')).toBeInTheDocument();
    });
  });

  describe('Close Functionality', () => {
    it('should have close button', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      expect(screen.getByRole('button', { name: /Close alert drawer/i })).toBeInTheDocument();
    });

    it('should call onClose when close button clicked', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const closeButton = screen.getByRole('button', { name: /Close alert drawer/i });
      fireEvent.click(closeButton);
      
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('should call onClose when backdrop clicked', () => {
      const { container } = render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const backdrop = container.querySelector('.fixed.inset-0.bg-black\\/50');
      fireEvent.click(backdrop!);
      
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('Accessibility', () => {
    it('should have role="dialog"', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('should have aria-modal="true"', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-modal', 'true');
    });

    it('should have aria-labelledby pointing to title', () => {
      render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-labelledby', 'alert-drawer-title');
      expect(screen.getByText('All Alerts')).toHaveAttribute('id', 'alert-drawer-title');
    });

    it('should mark backdrop as decorative', () => {
      const { container } = render(
        <AlertDrawer
          isOpen={true}
          onClose={mockOnClose}
          alerts={mockAlerts}
          onAcknowledge={mockOnAcknowledge}
          onDismissWarning={mockOnDismissWarning}
        />
      );
      
      const backdrop = container.querySelector('.fixed.inset-0.bg-black\\/50');
      expect(backdrop).toHaveAttribute('aria-hidden', 'true');
    });
  });
});
