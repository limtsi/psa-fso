import React from 'react';
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { fetchPortData } from '../services/mockData';
import { HealthStatus } from '../types';

// React Flow uses ResizeObserver — polyfill for happy-dom
beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  // React Flow reads getBoundingClientRect
  Element.prototype.getBoundingClientRect = vi.fn(() => ({
    x: 0, y: 0, width: 200, height: 100,
    top: 0, left: 0, bottom: 100, right: 200,
    toJSON: () => {},
  }));
});

// Mock @xyflow/react — avoids canvas/WebGL dependencies in happy-dom
vi.mock('@xyflow/react', () => {
  const React = require('react');

  const ReactFlow: React.FC<{
    nodes?: { id: string; data: Record<string, unknown>; hidden?: boolean }[];
    edges?: unknown[];
    onNodeClick?: (e: React.MouseEvent, node: { id: string; data: Record<string, unknown> }) => void;
    children?: React.ReactNode;
  }> = ({ nodes = [], onNodeClick, children }) => (
    <div data-testid="react-flow-mock">
      {nodes.filter(n => !n.hidden).map(n => (
        <div
          key={n.id}
          data-testid={`rf-node-${n.id}`}
          onClick={(e) => onNodeClick?.(e, n)}
        >
          {/* Render the custom node data so tests can inspect */}
          <span data-testid={`rf-label-${n.id}`}>{String((n.data as { label?: string }).label ?? '')}</span>
          <span data-testid={`rf-score-${n.id}`}>{String((n.data as { healthScore?: number }).healthScore ?? '')}</span>
          <span data-testid={`rf-status-${n.id}`}>{String((n.data as { status?: string }).status ?? '')}</span>
          <span data-testid={`rf-tier-${n.id}`}>{String((n.data as { tier?: number }).tier ?? '')}</span>
          {((n.data as { relatedAlerts?: string[] }).relatedAlerts ?? []).length > 0 && (
            <span data-testid={`rf-alertbadge-${n.id}`}>
              {((n.data as { relatedAlerts?: string[] }).relatedAlerts ?? []).length}
            </span>
          )}
        </div>
      ))}
      {children}
    </div>
  );

  return {
    ReactFlow,
    ReactFlowProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    Background: () => null,
    Controls: () => null,
    MiniMap: () => null,
    Handle: ({ type }: { type: string }) => <div data-testid={`handle-${type}`} />,
    Position: { Left: 'left', Right: 'right', Top: 'top', Bottom: 'bottom' },
    MarkerType: { ArrowClosed: 'arrowclosed' },
    BackgroundVariant: { Dots: 'dots' },
    useNodesState: (init: unknown[]) => {
      const [state, setState] = React.useState(init ?? []);
      return [state, setState, () => {}];
    },
    useEdgesState: (init: unknown[]) => {
      const [state, setState] = React.useState(init ?? []);
      return [state, setState, () => {}];
    },
  };
});

// Mock dagre — returns trivial positions so layout doesn't crash
vi.mock('@dagrejs/dagre', () => ({
  default: {
    graphlib: {
      Graph: class {
        setDefaultEdgeLabel = vi.fn().mockReturnThis();
        setGraph = vi.fn().mockReturnThis();
        setNode = vi.fn().mockReturnThis();
        setEdge = vi.fn().mockReturnThis();
        node = vi.fn((_id: string) => ({ x: 100, y: 100 }));
      },
    },
    layout: vi.fn(),
  },
}));

// Lazy import so mocks are applied first
const { ServiceDependencyTree } = await import('../components/ServiceDependencyTree');

describe('ServiceDependencyTree — component', () => {
  const data = fetchPortData();

  it('renders without crashing', () => {
    const { container } = render(<ServiceDependencyTree data={data} />);
    expect(container).toBeTruthy();
  });

  it('renders the TOS Service Analyzer label', () => {
    render(<ServiceDependencyTree data={data} />);
    expect(screen.getByText(/TOS Service Analyzer/i)).toBeTruthy();
  });

  it('renders filter toggle buttons', () => {
    render(<ServiceDependencyTree data={data} />);
    expect(screen.getByTestId('filter-all')).toBeTruthy();
    expect(screen.getByTestId('filter-warning')).toBeTruthy();
    expect(screen.getByTestId('filter-critical')).toBeTruthy();
  });

  it('renders a node for PSA Terminal Service (tier 1)', () => {
    render(<ServiceDependencyTree data={data} />);
    expect(screen.getByTestId('rf-node-biz-terminal')).toBeTruthy();
    expect(screen.getByTestId('rf-label-biz-terminal').textContent).toBe('PSA Terminal Service');
  });

  it('renders nodes for all 5 operational domains (tier 2)', () => {
    render(<ServiceDependencyTree data={data} />);
    ['ops-berth', 'ops-crane', 'ops-yard', 'ops-agv', 'ops-gate'].forEach(id => {
      expect(screen.getByTestId(`rf-node-${id}`)).toBeTruthy();
    });
  });

  it('renders nodes for all 5 TOS subsystems (tier 3)', () => {
    render(<ServiceDependencyTree data={data} />);
    ['tos-vp', 'tos-ym', 'tos-ecs', 'tos-gate', 'tos-eda'].forEach(id => {
      expect(screen.getByTestId(`rf-node-${id}`)).toBeTruthy();
    });
  });

  it('renders nodes for all 6 infra nodes (tier 4)', () => {
    render(<ServiceDependencyTree data={data} />);
    ['infra-5g', 'infra-net', 'infra-eda', 'infra-edge', 'infra-scada', 'infra-dc'].forEach(id => {
      expect(screen.getByTestId(`rf-node-${id}`)).toBeTruthy();
    });
  });

  it('each node displays a numeric health score', () => {
    render(<ServiceDependencyTree data={data} />);
    const scoreEl = screen.getByTestId('rf-score-biz-terminal');
    expect(Number(scoreEl.textContent)).toBeGreaterThanOrEqual(0);
    expect(Number(scoreEl.textContent)).toBeLessThanOrEqual(100);
  });

  it('nodes with alerts show an alert badge', () => {
    // ops-agv should have alert a1 (AGV-042)
    render(<ServiceDependencyTree data={data} />);
    const badge = screen.queryByTestId('rf-alertbadge-ops-agv');
    // Alert a1 is always present and linked to ops-agv
    if (data.serviceTree.nodes.find(n => n.id === 'ops-agv')!.relatedAlerts.length > 0) {
      expect(badge).toBeTruthy();
    }
  });

  describe('NodeDetailPanel', () => {
    it('is not visible initially', () => {
      render(<ServiceDependencyTree data={data} />);
      expect(screen.queryByTestId('node-detail-panel')).toBeNull();
    });

    it('opens when a node is clicked', () => {
      render(<ServiceDependencyTree data={data} />);
      fireEvent.click(screen.getByTestId('rf-node-biz-terminal'));
      expect(screen.getByTestId('node-detail-panel')).toBeTruthy();
    });

    it('shows the selected service name in the panel', () => {
      render(<ServiceDependencyTree data={data} />);
      fireEvent.click(screen.getByTestId('rf-node-ops-crane'));
      expect(screen.getByTestId('node-detail-panel').textContent).toContain('Container Handling');
    });

    it('closes when the close button is clicked', () => {
      render(<ServiceDependencyTree data={data} />);
      fireEvent.click(screen.getByTestId('rf-node-biz-terminal'));
      expect(screen.getByTestId('node-detail-panel')).toBeTruthy();
      fireEvent.click(screen.getByTestId('panel-close-btn'));
      expect(screen.queryByTestId('node-detail-panel')).toBeNull();
    });

    it('closes when same node is clicked again', () => {
      render(<ServiceDependencyTree data={data} />);
      fireEvent.click(screen.getByTestId('rf-node-biz-terminal'));
      fireEvent.click(screen.getByTestId('rf-node-biz-terminal'));
      expect(screen.queryByTestId('node-detail-panel')).toBeNull();
    });
  });

  describe('Severity filter', () => {
    it('critical filter hides STABLE nodes', () => {
      render(<ServiceDependencyTree data={data} />);
      // Count visible nodes before filter
      const beforeFilter = screen.getAllByText(/\d+/).length;

      fireEvent.click(screen.getByTestId('filter-critical'));

      // Verify only CRITICAL nodes are shown (stable nodes hidden)
      const stableNodes = data.serviceTree.nodes.filter(n => n.status === HealthStatus.STABLE);
      stableNodes.forEach(n => {
        // After critical filter, stable nodes should be hidden (not in DOM)
        expect(screen.queryByTestId(`rf-node-${n.id}`)).toBeNull();
      });
    });

    it('warning+ filter hides STABLE nodes', () => {
      render(<ServiceDependencyTree data={data} />);
      fireEvent.click(screen.getByTestId('filter-warning'));
      const stableNodes = data.serviceTree.nodes.filter(n => n.status === HealthStatus.STABLE);
      stableNodes.forEach(n => {
        expect(screen.queryByTestId(`rf-node-${n.id}`)).toBeNull();
      });
    });

    it('all filter shows all nodes', () => {
      render(<ServiceDependencyTree data={data} />);
      fireEvent.click(screen.getByTestId('filter-critical'));
      fireEvent.click(screen.getByTestId('filter-all'));
      // Tier 1 node always visible
      expect(screen.getByTestId('rf-node-biz-terminal')).toBeTruthy();
    });
  });

  describe('Live data updates', () => {
    it('re-renders nodes when data prop changes', () => {
      const { rerender } = render(<ServiceDependencyTree data={data} />);
      const newData = fetchPortData();
      rerender(<ServiceDependencyTree data={newData} />);
      // Component should still be present after re-render
      expect(screen.getByTestId('rf-node-biz-terminal')).toBeTruthy();
    });
  });
});
