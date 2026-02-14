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

    it('should show badge with count when count > 0', () => {
      render(<AlertNotificationBadge count={5} />);
      
      expect(screen.getByText('5')).toBeInTheDocument();
    });

    it('should show 99+ when count exceeds 99', () => {
      render(<AlertNotificationBadge count={150} />);
      
      expect(screen.getByText('99+')).toBeInTheDocument();
    });

    it('should show exact count up to 99', () => {
      render(<AlertNotificationBadge count={99} />);
      
      expect(screen.getByText('99')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have correct aria-label with zero alerts', () => {
      render(<AlertNotificationBadge count={0} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', '0 info alerts');
    });

    it('should have correct aria-label with one alert', () => {
      render(<AlertNotificationBadge count={1} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', '1 info alerts');
    });

    it('should have correct aria-label with multiple alerts', () => {
      render(<AlertNotificationBadge count={5} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', '5 info alerts');
    });

    it('should have title with no alerts', () => {
      render(<AlertNotificationBadge count={0} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('title', 'No info alerts');
    });

    it('should have title with singular alert', () => {
      render(<AlertNotificationBadge count={1} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('title', '1 info alert');
    });

    it('should have title with plural alerts', () => {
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
