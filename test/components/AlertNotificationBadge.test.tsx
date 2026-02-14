import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AlertNotificationBadge } from '../../components/AlertNotificationBadge';

describe('AlertNotificationBadge Component', () => {
  describe('Rendering', () => {
    it('should render bell icon button', () => {
      render(<AlertNotificationBadge count={0} />);
      
      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
      expect(button.querySelector('svg')).toBeInTheDocument();
    });

    it('should not show badge when count is 0', () => {
      render(<AlertNotificationBadge count={0} />);
      
      expect(screen.queryByText('0')).not.toBeInTheDocument();
    });

    it('should show badge with count when count > 0 and no critical alerts', () => {
      render(<AlertNotificationBadge count={5} hasUnacknowledgedCritical={false} />);
      
      expect(screen.getByText('5')).toBeInTheDocument();
    });

    it('should NOT show badge when critical alerts exist', () => {
      render(<AlertNotificationBadge count={5} hasUnacknowledgedCritical={true} />);
      
      expect(screen.queryByText('5')).not.toBeInTheDocument();
    });

    it('should show 99+ when count exceeds 99', () => {
      render(<AlertNotificationBadge count={150} />);
      
      expect(screen.getByText('99+')).toBeInTheDocument();
    });

    it('should show exact count up to 99', () => {
      render(<AlertNotificationBadge count={99} />);
      
      expect(screen.getByText('99')).toBeInTheDocument();
    });

    it('should have white bell icon by default', () => {
      const { container } = render(<AlertNotificationBadge count={0} />);
      
      const svg = container.querySelector('svg');
      expect(svg).toHaveClass('text-slate-300');
    });

    it('should have red bell icon when critical alerts exist', () => {
      const { container } = render(<AlertNotificationBadge count={0} hasUnacknowledgedCritical={true} />);
      
      const svg = container.querySelector('svg');
      expect(svg).toHaveClass('text-red-500');
    });
  });

  describe('Accessibility', () => {
    it('should have correct aria-label with zero alerts', () => {
      render(<AlertNotificationBadge count={0} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', '0 info alerts');
    });

    it('should have critical alert aria-label when critical alerts exist', () => {
      render(<AlertNotificationBadge count={5} hasUnacknowledgedCritical={true} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Critical alerts require acknowledgment');
    });

    it('should have correct aria-label with multiple info alerts', () => {
      render(<AlertNotificationBadge count={5} hasUnacknowledgedCritical={false} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', '5 info alerts');
    });

    it('should have title with no alerts', () => {
      render(<AlertNotificationBadge count={0} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('title', 'No info alerts');
    });

    it('should have critical alert title when critical alerts exist', () => {
      render(<AlertNotificationBadge count={3} hasUnacknowledgedCritical={true} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('title', 'Critical alerts require acknowledgment');
    });

    it('should have title with plural info alerts', () => {
      render(<AlertNotificationBadge count={3} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('title', '3 info alerts');
    });

    it('should mark badge as decorative with aria-hidden', () => {
      const { container } = render(<AlertNotificationBadge count={5} />);
      
      const badge = container.querySelector('span');
      expect(badge).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('Interaction', () => {
    it('should call onClick when clicked', () => {
      const mockOnClick = vi.fn();
      render(<AlertNotificationBadge count={3} onClick={mockOnClick} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      expect(mockOnClick).toHaveBeenCalledTimes(1);
    });

    it('should not throw when onClick is undefined', () => {
      render(<AlertNotificationBadge count={3} />);
      
      const button = screen.getByRole('button');
      expect(() => fireEvent.click(button)).not.toThrow();
    });
  });

  describe('Styling', () => {
    it('should have glass-panel class', () => {
      render(<AlertNotificationBadge count={0} />);
      
      const button = screen.getByRole('button');
      expect(button.className).toContain('glass-panel');
    });

    it('should have hover effect class', () => {
      render(<AlertNotificationBadge count={0} />);
      
      const button = screen.getByRole('button');
      expect(button.className).toContain('hover:bg-slate-700');
    });
  });
});
