import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SoundToggle } from '../../components/SoundToggle';

describe('SoundToggle Component', () => {
  describe('Rendering', () => {
    it('should render button with icon', () => {
      const mockOnToggle = vi.fn();
      render(<SoundToggle enabled={true} onToggle={mockOnToggle} />);
      
      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
      expect(button.querySelector('svg')).toBeInTheDocument();
    });

    it('should show speaker on icon when enabled', () => {
      const mockOnToggle = vi.fn();
      render(<SoundToggle enabled={true} onToggle={mockOnToggle} />);
      
      const button = screen.getByRole('button');
      const svg = button.querySelector('svg');
      
      // Speaker on has sound wave paths
      expect(svg?.querySelector('path[d*="15.54"]')).toBeInTheDocument();
    });

    it('should show speaker off icon when disabled', () => {
      const mockOnToggle = vi.fn();
      render(<SoundToggle enabled={false} onToggle={mockOnToggle} />);
      
      const button = screen.getByRole('button');
      const svg = button.querySelector('svg');
      
      // Speaker off has X lines
      expect(svg?.querySelector('line[x1="22"]')).toBeInTheDocument();
      expect(svg?.querySelector('line[x1="16"]')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have mute aria-label when enabled', () => {
      const mockOnToggle = vi.fn();
      render(<SoundToggle enabled={true} onToggle={mockOnToggle} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Mute alert sounds');
    });

    it('should have unmute aria-label when disabled', () => {
      const mockOnToggle = vi.fn();
      render(<SoundToggle enabled={false} onToggle={mockOnToggle} />);
      
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Unmute alert sounds');
    });

    it('should have enabled title when on', () => {
      const mockOnToggle = vi.fn();
      render(<SoundToggle enabled={true} onToggle={mockOnToggle} />);
      
      expect(screen.getByRole('button')).toHaveAttribute(
        'title',
        'Alert sounds enabled (click to mute)'
      );
    });

    it('should have disabled title when off', () => {
      const mockOnToggle = vi.fn();
      render(<SoundToggle enabled={false} onToggle={mockOnToggle} />);
      
      expect(screen.getByRole('button')).toHaveAttribute(
        'title',
        'Alert sounds muted (click to unmute)'
      );
    });
  });

  describe('Interaction', () => {
    it('should call onToggle when clicked', () => {
      const mockOnToggle = vi.fn();
      render(<SoundToggle enabled={true} onToggle={mockOnToggle} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      expect(mockOnToggle).toHaveBeenCalledTimes(1);
    });

    it('should call onToggle when disabled', () => {
      const mockOnToggle = vi.fn();
      render(<SoundToggle enabled={false} onToggle={mockOnToggle} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      expect(mockOnToggle).toHaveBeenCalledTimes(1);
    });

    it('should work when toggled multiple times', () => {
      const mockOnToggle = vi.fn();
      render(<SoundToggle enabled={true} onToggle={mockOnToggle} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      fireEvent.click(button);
      fireEvent.click(button);
      
      expect(mockOnToggle).toHaveBeenCalledTimes(3);
    });
  });

  describe('Styling', () => {
    it('should have glass-panel class', () => {
      const mockOnToggle = vi.fn();
      render(<SoundToggle enabled={true} onToggle={mockOnToggle} />);
      
      const button = screen.getByRole('button');
      expect(button.className).toContain('glass-panel');
    });

    it('should have green icon when enabled', () => {
      const mockOnToggle = vi.fn();
      const { container } = render(<SoundToggle enabled={true} onToggle={mockOnToggle} />);
      
      const svg = container.querySelector('svg');
      expect(svg).toHaveClass('text-green-400');
    });

    it('should have slate icon when disabled', () => {
      const mockOnToggle = vi.fn();
      const { container } = render(<SoundToggle enabled={false} onToggle={mockOnToggle} />);
      
      const svg = container.querySelector('svg');
      expect(svg).toHaveClass('text-slate-500');
    });
  });
});
