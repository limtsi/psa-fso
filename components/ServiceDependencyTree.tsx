
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  useNodesState,
  useEdgesState,
  MarkerType,
  BackgroundVariant,
  ReactFlowProvider,
  type Node,
  type Edge,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import Dagre from '@dagrejs/dagre';
import { PortData, ServiceNode, ServiceEdge, ServiceNodeKpi, HealthStatus, AlertSeverity } from '../types';

// ─── Constants ────────────────────────────────────────────────────────────────

const NODE_WIDTH  = 196;
const NODE_HEIGHT = 90;

const TIER_META = {
  1: { border: '#6366f1', bg: '#6366f112', label: '#a5b4fc', badge: 'BUSINESS'   },
  2: { border: '#06b6d4', bg: '#06b6d412', label: '#67e8f9', badge: 'OPS DOMAIN' },
  3: { border: '#a855f7', bg: '#a855f712', label: '#d8b4fe', badge: 'TOS'         },
  4: { border: '#64748b', bg: '#64748b12', label: '#94a3b8', badge: 'INFRA'       },
} as const;

const STATUS_COLOR: Record<HealthStatus, string> = {
  [HealthStatus.CRITICAL]: '#ef4444',
  [HealthStatus.WARNING]:  '#f59e0b',
  [HealthStatus.STABLE]:   '#22c55e',
  [HealthStatus.UNKNOWN]:  '#64748b',
};

type HighlightMode = 'selected' | 'upstream' | 'downstream' | 'dimmed' | 'normal';

// ─── Graph traversal helpers ──────────────────────────────────────────────────

// Nodes that transitively depend on nodeId (follow edges backward: nodeId = target → get source)
function getTransitiveUpstream(nodeId: string, edges: ServiceEdge[]): Set<string> {
  const visited = new Set<string>();
  const queue = [nodeId];
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (visited.has(id)) continue;
    visited.add(id);
    edges.filter(e => e.target === id).forEach(e => queue.push(e.source));
  }
  return visited;
}

// Nodes that nodeId transitively depends on (follow edges forward: nodeId = source → get target)
function getTransitiveDownstream(nodeId: string, edges: ServiceEdge[]): Set<string> {
  const visited = new Set<string>();
  const queue = [nodeId];
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (visited.has(id)) continue;
    visited.add(id);
    edges.filter(e => e.source === id).forEach(e => queue.push(e.target));
  }
  return visited;
}

// ─── Dagre layout ─────────────────────────────────────────────────────────────

function applyDagreLayout(nodes: Node[], edges: Edge[]): { nodes: Node[]; edges: Edge[] } {
  const g = new Dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'LR', ranksep: 140, nodesep: 28 });
  nodes.forEach(n => g.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT }));
  edges.forEach(e => g.setEdge(e.source, e.target));
  Dagre.layout(g);
  return {
    nodes: nodes.map(n => {
      const pos = g.node(n.id);
      return { ...n, position: { x: pos.x - NODE_WIDTH / 2, y: pos.y - NODE_HEIGHT / 2 } };
    }),
    edges,
  };
}

// ─── Custom Node ──────────────────────────────────────────────────────────────

type NodeData = ServiceNode & { _highlight: HighlightMode };

const ServiceHealthNode: React.FC<{ data: NodeData }> = ({ data }) => {
  const tm   = TIER_META[data.tier];
  const sc   = STATUS_COLOR[data.status];
  const mode = data._highlight;

  // Border and glow based on highlight mode
  const borderStyle = (() => {
    if (mode === 'selected')    return { border: '2px solid #ffffff',  boxShadow: '0 0 0 3px rgba(255,255,255,0.2), 0 0 22px rgba(255,255,255,0.12)' };
    if (mode === 'upstream')    return { border: '2px solid #f59e0b',  boxShadow: '0 0 14px rgba(245,158,11,0.45)' };
    if (mode === 'downstream')  return { border: '2px solid #06b6d4',  boxShadow: '0 0 14px rgba(6,182,212,0.40)' };
    if (mode === 'dimmed')      return { border: `1.5px solid ${tm.border}22`, boxShadow: 'none' };
    // normal — status-based glow
    if (data.status === HealthStatus.CRITICAL) return { border: `1.5px solid ${tm.border}55`, boxShadow: `0 0 14px ${sc}30` };
    if (data.status === HealthStatus.WARNING)  return { border: `1.5px solid ${tm.border}55`, boxShadow: `0 0 8px ${sc}20` };
    return { border: `1.5px solid ${tm.border}55`, boxShadow: 'none' };
  })();

  const opacity = mode === 'dimmed' ? 0.12 : 1;
  const transition = 'opacity 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease';

  return (
    <div
      data-testid={`service-node-${data.id}`}
      style={{
        width: NODE_WIDTH, height: NODE_HEIGHT,
        background: '#1a2234',
        borderRadius: 8, overflow: 'hidden', position: 'relative', cursor: 'pointer',
        opacity, transition,
        ...borderStyle,
      }}
    >
      {/* Left tier colour stripe */}
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: tm.border }} />

      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '4px 8px 3px 10px',
        borderBottom: `1px solid ${tm.border}25`,
        background: tm.bg,
      }}>
        <span style={{ fontSize: 7, fontWeight: 900, color: tm.label, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          {tm.badge}
        </span>
        {data.relatedAlerts.length > 0 && (
          <span
            data-testid={`alert-badge-${data.id}`}
            style={{ fontSize: 8, fontWeight: 700, color: '#ef4444', background: '#ef444425', padding: '1px 5px', borderRadius: 4, lineHeight: 1.4 }}
          >
            ⚠ {data.relatedAlerts.length}
          </span>
        )}
      </div>

      {/* Service name */}
      <div style={{ padding: '4px 10px 2px 10px', fontSize: 11, fontWeight: 700, color: '#f1f5f9', lineHeight: 1.25 }}>
        {data.label}
      </div>

      {/* Health score + KPI chips */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '2px 10px 4px 10px', gap: 7 }}>
        <span style={{ fontSize: 20, fontWeight: 900, color: sc, minWidth: 34, lineHeight: 1 }}
          data-testid={`health-score-${data.id}`}>
          {data.healthScore}
        </span>
        <div style={{ flex: 1, display: 'flex', flexWrap: 'wrap', gap: 3 }}>
          {data.kpis.slice(0, 2).map((kpi: ServiceNodeKpi) => (
            <span key={kpi.name} style={{
              fontSize: 7.5, color: '#94a3b8', background: '#0f172a',
              borderRadius: 3, padding: '1.5px 4px',
              border: `1px solid ${STATUS_COLOR[kpi.status]}35`, lineHeight: 1.4,
            }}>
              {kpi.name.split(' ').slice(-1)[0]}:{' '}
              <span style={{ color: STATUS_COLOR[kpi.status] }}>{kpi.value}</span>
            </span>
          ))}
        </div>
      </div>

      <Handle type="target" position={Position.Left}
        style={{ width: 6, height: 6, background: tm.border, border: 'none', borderRadius: '50%', left: -3 }} />
      <Handle type="source" position={Position.Right}
        style={{ width: 6, height: 6, background: tm.border, border: 'none', borderRadius: '50%', right: -3 }} />
    </div>
  );
};

// ─── Node Detail Panel ────────────────────────────────────────────────────────

interface NodeDetailPanelProps {
  node: ServiceNode;
  allNodes: ServiceNode[];
  allEdges: ServiceEdge[];
  activeAlerts: PortData['activeAlerts'];
  upstreamIds: Set<string>;
  downstreamIds: Set<string>;
  onClose: () => void;
}

const NodeDetailPanel: React.FC<NodeDetailPanelProps> = ({
  node, allNodes, allEdges, activeAlerts, upstreamIds, downstreamIds, onClose,
}) => {
  const tm = TIER_META[node.tier];
  const sc = STATUS_COLOR[node.status];

  const linkedAlerts  = activeAlerts.filter(a => node.relatedAlerts.includes(a.id));
  const impactedCount = upstreamIds.size; // excludes self (self was removed before passing in)

  const dependsOn = allEdges
    .filter(e => e.source === node.id)
    .map(e => allNodes.find(n => n.id === e.target))
    .filter(Boolean) as ServiceNode[];

  const affects = allEdges
    .filter(e => e.target === node.id)
    .map(e => allNodes.find(n => n.id === e.source))
    .filter(Boolean) as ServiceNode[];

  return (
    <div
      data-testid="node-detail-panel"
      style={{
        position: 'absolute', right: 0, top: 0, bottom: 0, width: 300,
        background: '#0d1624', borderLeft: '1px solid rgba(255,255,255,0.08)',
        zIndex: 10, overflowY: 'auto', display: 'flex', flexDirection: 'column',
      }}
    >
      {/* Header */}
      <div style={{ padding: '14px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span style={{ fontSize: 7, fontWeight: 900, color: tm.label, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              {tm.badge}
            </span>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9', margin: '3px 0 0', lineHeight: 1.3 }}>
              {node.label}
            </h3>
          </div>
          <button
            onClick={onClose}
            data-testid="panel-close-btn"
            style={{ color: '#475569', fontSize: 14, background: 'none', border: 'none', cursor: 'pointer', padding: '0 2px', lineHeight: 1, marginTop: 2 }}
          >
            ✕
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
          <span style={{ fontSize: 30, fontWeight: 900, color: sc, lineHeight: 1 }}>{node.healthScore}</span>
          <div>
            <div style={{ fontSize: 8, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 3 }}>
              Health Score
            </div>
            <span style={{ fontSize: 8, fontWeight: 700, color: sc, background: sc + '20', padding: '2px 7px', borderRadius: 4, textTransform: 'uppercase' }}>
              {node.status}
            </span>
          </div>
        </div>

        {/* Blast radius badge */}
        {impactedCount > 0 && (
          <div style={{
            marginTop: 10, padding: '6px 10px',
            background: '#f59e0b12', border: '1px solid #f59e0b30', borderRadius: 6,
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span style={{ fontSize: 13 }}>⚡</span>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#f59e0b' }}>
                {impactedCount} service{impactedCount !== 1 ? 's' : ''} at risk
              </div>
              <div style={{ fontSize: 8, color: '#94a3b8' }}>if this node fails (amber path)</div>
            </div>
          </div>
        )}
        {downstreamIds.size > 0 && (
          <div style={{
            marginTop: 6, padding: '5px 10px',
            background: '#06b6d412', border: '1px solid #06b6d430', borderRadius: 6,
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span style={{ fontSize: 11 }}>↓</span>
            <div style={{ fontSize: 9, color: '#67e8f9' }}>
              Depends on {downstreamIds.size} infrastructure service{downstreamIds.size !== 1 ? 's' : ''} (cyan path)
            </div>
          </div>
        )}
      </div>

      {/* KPIs */}
      <div style={{ padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <div style={{ fontSize: 7.5, fontWeight: 900, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 7 }}>
          Key Indicators
        </div>
        {node.kpis.map(kpi => (
          <div key={kpi.name} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.04)',
          }}>
            <span style={{ fontSize: 10, color: '#94a3b8' }}>{kpi.name}</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: STATUS_COLOR[kpi.status] }}>{kpi.value}</span>
          </div>
        ))}
      </div>

      {/* Linked Alerts */}
      {linkedAlerts.length > 0 && (
        <div style={{ padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div style={{ fontSize: 7.5, fontWeight: 900, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 7 }}>
            Active Alerts ({linkedAlerts.length})
          </div>
          {linkedAlerts.map(alert => (
            <div key={alert.id} style={{
              padding: '6px 8px', marginBottom: 5,
              background: alert.severity === AlertSeverity.CRITICAL ? '#ef444412' : '#f59e0b12',
              borderLeft: `3px solid ${alert.severity === AlertSeverity.CRITICAL ? '#ef4444' : '#f59e0b'}`,
              borderRadius: '0 4px 4px 0',
            }}>
              <p style={{ fontSize: 9, color: '#e2e8f0', lineHeight: 1.45, margin: 0 }}>{alert.message}</p>
              <span style={{ fontSize: 8, color: '#475569' }}>{new Date(alert.timestamp).toLocaleTimeString()}</span>
            </div>
          ))}
        </div>
      )}

      {/* Depends On (cyan) */}
      {dependsOn.length > 0 && (
        <div style={{ padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div style={{ fontSize: 7.5, fontWeight: 900, color: '#0e7490', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 7 }}>
            ── Depends On (cyan)
          </div>
          {dependsOn.map(dep => (
            <div key={dep.id} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '3px 0' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: STATUS_COLOR[dep.status], flexShrink: 0 }} />
              <span style={{ fontSize: 10, color: '#94a3b8', flex: 1 }}>{dep.label}</span>
              <span style={{ fontSize: 8, fontWeight: 700, color: STATUS_COLOR[dep.status], textTransform: 'uppercase' }}>{dep.status}</span>
            </div>
          ))}
        </div>
      )}

      {/* Upstream Impact (amber) */}
      {affects.length > 0 && (
        <div style={{ padding: '10px 16px' }}>
          <div style={{ fontSize: 7.5, fontWeight: 900, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 7 }}>
            ── Impacts (amber)
          </div>
          {affects.map(dep => (
            <div key={dep.id} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '3px 0' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: STATUS_COLOR[dep.status], flexShrink: 0 }} />
              <span style={{ fontSize: 10, color: '#94a3b8', flex: 1 }}>{dep.label}</span>
              <span style={{ fontSize: 8, fontWeight: 700, color: STATUS_COLOR[dep.status], textTransform: 'uppercase' }}>{dep.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Node type registry (stable reference — outside component) ────────────────

const nodeTypes: NodeTypes = { serviceHealth: ServiceHealthNode as React.ComponentType<never> };

// ─── Build React Flow graph from ServiceTreeData ──────────────────────────────

function buildRFGraph(treeNodes: ServiceNode[], treeEdges: ServiceEdge[]) {
  const rfNodes: Node[] = treeNodes.map(n => ({
    id: n.id,
    type: 'serviceHealth',
    data: { ...n, _highlight: 'normal' } as unknown as Record<string, unknown>,
    position: { x: 0, y: 0 },
    style: { width: NODE_WIDTH, height: NODE_HEIGHT },
  }));

  const rfEdges: Edge[] = treeEdges.map(e => ({
    id: e.id,
    source: e.source,
    target: e.target,
    type: 'smoothstep',
    animated: e.status === HealthStatus.CRITICAL,
    style: {
      stroke: e.status === HealthStatus.CRITICAL ? '#ef4444'
            : e.status === HealthStatus.WARNING  ? '#f59e0b70'
            : '#47556955',
      strokeWidth: e.status === HealthStatus.STABLE ? 1 : 1.5,
    },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: e.status === HealthStatus.CRITICAL ? '#ef4444'
           : e.status === HealthStatus.WARNING  ? '#f59e0b70'
           : '#47556955',
      width: 10, height: 10,
    },
  }));

  return applyDagreLayout(rfNodes, rfEdges);
}

// ─── Main component ───────────────────────────────────────────────────────────

type SeverityFilter = 'all' | 'warning' | 'critical';

interface Props { data: PortData; }

const ServiceDependencyTreeInner: React.FC<Props> = ({ data }) => {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedId, setSelectedId]         = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [searchQuery, setSearchQuery]       = useState('');

  // Rebuild graph on live data refresh
  useEffect(() => {
    const { nodes: laid, edges: laidEdges } = buildRFGraph(
      data.serviceTree.nodes, data.serviceTree.edges,
    );
    setNodes(laid);
    setEdges(laidEdges);
  }, [data.serviceTree, setNodes, setEdges]);

  // ── Compute transitive highlight sets ────────────────────────────────────
  const { upstreamIds, downstreamIds } = useMemo(() => {
    if (!selectedId) return { upstreamIds: new Set<string>(), downstreamIds: new Set<string>() };
    const up   = getTransitiveUpstream(selectedId, data.serviceTree.edges);
    up.delete(selectedId);
    const down = getTransitiveDownstream(selectedId, data.serviceTree.edges);
    down.delete(selectedId);
    return { upstreamIds: up, downstreamIds: down };
  }, [selectedId, data.serviceTree.edges]);

  const allHighlightedIds = useMemo(() => {
    if (!selectedId) return null;
    return new Set([selectedId, ...upstreamIds, ...downstreamIds]);
  }, [selectedId, upstreamIds, downstreamIds]);

  // ── Apply highlight + visibility filter to nodes ──────────────────────────
  const visibleNodes = useMemo(() => nodes.map(n => {
    const nd  = n.data as unknown as ServiceNode;
    // Severity / search visibility
    let hidden = false;
    if (severityFilter === 'critical' && nd.status !== HealthStatus.CRITICAL) hidden = true;
    if (severityFilter === 'warning'  && nd.status === HealthStatus.STABLE)   hidden = true;
    if (searchQuery && !nd.label.toLowerCase().includes(searchQuery.toLowerCase())) hidden = true;

    // Highlight mode
    let _highlight: HighlightMode = 'normal';
    if (allHighlightedIds) {
      if (n.id === selectedId)          _highlight = 'selected';
      else if (upstreamIds.has(n.id))   _highlight = 'upstream';
      else if (downstreamIds.has(n.id)) _highlight = 'downstream';
      else                              _highlight = 'dimmed';
    }

    return { ...n, hidden, data: { ...n.data, _highlight } as unknown as Record<string, unknown> };
  }), [nodes, severityFilter, searchQuery, allHighlightedIds, selectedId, upstreamIds, downstreamIds]);

  // ── Apply highlight styles to edges ──────────────────────────────────────
  const visibleEdges = useMemo(() => {
    if (!allHighlightedIds || !selectedId) return edges;
    const amberSet = new Set([selectedId, ...upstreamIds]);
    const cyanSet  = new Set([selectedId, ...downstreamIds]);

    return edges.map(e => {
      const isAmber = amberSet.has(e.source) && amberSet.has(e.target);
      const isCyan  = cyanSet.has(e.source)  && cyanSet.has(e.target);

      if (isAmber) return {
        ...e,
        animated: true,
        style: { stroke: '#f59e0b', strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#f59e0b', width: 12, height: 12 },
      };
      if (isCyan) return {
        ...e,
        animated: true,
        style: { stroke: '#06b6d4', strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#06b6d4', width: 12, height: 12 },
      };
      // Dimmed — almost invisible
      return {
        ...e,
        animated: false,
        style: { stroke: '#ffffff', strokeWidth: 0.5, opacity: 0.04 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#ffffff', width: 8, height: 8 },
      };
    });
  }, [edges, allHighlightedIds, selectedId, upstreamIds, downstreamIds]);

  const selectedNode = useMemo(
    () => (selectedId ? data.serviceTree.nodes.find(n => n.id === selectedId) ?? null : null),
    [selectedId, data.serviceTree.nodes],
  );

  const handleNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedId(prev => prev === node.id ? null : node.id);
  }, []);

  // Click on empty canvas → clear selection
  const handlePaneClick = useCallback(() => setSelectedId(null), []);

  const miniMapNodeColor = useCallback((n: Node) => {
    const nd = n.data as unknown as ServiceNode;
    return STATUS_COLOR[nd?.status] ?? '#64748b';
  }, []);

  return (
    <div className="h-full flex flex-col" data-testid="service-dependency-tree">

      {/* ── Filter / Legend bar ── */}
      <div
        className="flex items-center gap-3 px-4 border-b border-slate-800/60 flex-shrink-0"
        style={{ height: 46, background: '#0d1624' }}
      >
        <span className="text-[9px] font-black text-white uppercase tracking-widest whitespace-nowrap">
          TOS Service Analyzer
        </span>

        <div className="flex items-center gap-0.5 ml-1">
          {(['all', 'warning', 'critical'] as SeverityFilter[]).map(f => (
            <button
              key={f}
              data-testid={`filter-${f}`}
              onClick={() => setSeverityFilter(f)}
              className={`px-2.5 py-0.5 rounded-full transition-all whitespace-nowrap
                text-[8px] font-bold uppercase tracking-widest
                ${severityFilter === f ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}
            >
              {f === 'all' ? 'All' : f === 'warning' ? 'Warning+' : 'Critical'}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="Search services…"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="bg-slate-900/70 border border-slate-700/50 rounded-lg px-3 py-1
            text-[9px] text-slate-300 placeholder-slate-600 outline-none
            focus:border-slate-500 w-36"
        />

        {/* Context hint when a node is selected */}
        {selectedId && (
          <span className="text-[8px] text-slate-500 italic whitespace-nowrap">
            Click canvas to clear
          </span>
        )}

        {/* Tier + highlight legend */}
        <div className="hidden xl:flex items-center gap-3 ml-auto">
          {([
            { tier: 1, label: 'Business' },
            { tier: 2, label: 'Ops' },
            { tier: 3, label: 'TOS' },
            { tier: 4, label: 'Infra' },
          ] as const).map(t => (
            <div key={t.tier} className="flex items-center gap-1.5">
              <span style={{ width: 8, height: 8, borderRadius: 2, background: TIER_META[t.tier].border }} />
              <span className="text-[8px] text-slate-500">{t.label}</span>
            </div>
          ))}
          <div className="w-px h-4 bg-slate-700/60 mx-1" />
          <div className="flex items-center gap-1.5">
            <span style={{ width: 18, height: 2, background: '#f59e0b', borderRadius: 1 }} />
            <span className="text-[8px] text-slate-500">Impacted</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span style={{ width: 18, height: 2, background: '#06b6d4', borderRadius: 1 }} />
            <span className="text-[8px] text-slate-500">Depends on</span>
          </div>
        </div>
      </div>

      {/* ── Canvas + detail panel ── */}
      <div className="flex-1 relative overflow-hidden">
        <style>{`
          .react-flow__controls {
            box-shadow: none !important;
          }
          .react-flow__controls-button {
            background: #1a2234 !important;
            border-bottom: 1px solid rgba(255,255,255,0.06) !important;
            fill: #475569 !important;
          }
          .react-flow__controls-button:hover {
            background: #243044 !important;
            fill: #94a3b8 !important;
          }
          .react-flow__controls-button:last-child {
            border-bottom: none !important;
          }
          .react-flow__controls-button svg {
            fill: inherit !important;
            max-width: 11px;
            max-height: 11px;
          }
        `}</style>
        <ReactFlow
          nodes={visibleNodes}
          edges={visibleEdges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          onPaneClick={handlePaneClick}
          fitView
          fitViewOptions={{ padding: 0.15, includeHiddenNodes: false }}
          minZoom={0.2}
          maxZoom={2.5}
          nodesDraggable
          nodesConnectable={false}
          elementsSelectable
          proOptions={{ hideAttribution: true }}
          style={{ background: '#0c0f14' }}
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#1a2234" />
          <Controls
            style={{ background: '#1a2234', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, boxShadow: 'none' }}
            showInteractive={false}
          />
          <MiniMap
            style={{ background: '#0d1624', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6 }}
            nodeColor={miniMapNodeColor}
            maskColor="rgba(12,15,20,0.75)"
          />
        </ReactFlow>

        {selectedNode && (
          <NodeDetailPanel
            node={selectedNode}
            allNodes={data.serviceTree.nodes}
            allEdges={data.serviceTree.edges}
            activeAlerts={data.activeAlerts}
            upstreamIds={upstreamIds}
            downstreamIds={downstreamIds}
            onClose={() => setSelectedId(null)}
          />
        )}
      </div>
    </div>
  );
};

// ─── Public export ────────────────────────────────────────────────────────────

export const ServiceDependencyTree: React.FC<Props> = (props) => (
  <ReactFlowProvider>
    <ServiceDependencyTreeInner {...props} />
  </ReactFlowProvider>
);
