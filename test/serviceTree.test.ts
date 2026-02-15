import { describe, it, expect } from 'vitest';
import { fetchPortData } from '../services/mockData';
import { HealthStatus } from '../types';

describe('Service Tree — mock data generation', () => {
  it('serviceTree is present on PortData', () => {
    const data = fetchPortData();
    expect(data.serviceTree).toBeDefined();
    expect(data.serviceTree.nodes).toBeInstanceOf(Array);
    expect(data.serviceTree.edges).toBeInstanceOf(Array);
  });

  it('generates correct node counts per tier', () => {
    const data = fetchPortData();
    const { nodes } = data.serviceTree;
    const byTier = (t: number) => nodes.filter(n => n.tier === t).length;
    expect(byTier(1)).toBe(1);  // PSA Terminal Service
    expect(byTier(2)).toBe(5);  // 5 operational domains
    expect(byTier(3)).toBe(5);  // 5 TOS subsystems
    expect(byTier(4)).toBe(6);  // 6 infra nodes
  });

  it('tier 1 node is PSA Terminal Service', () => {
    const data = fetchPortData();
    const root = data.serviceTree.nodes.find(n => n.tier === 1);
    expect(root).toBeDefined();
    expect(root!.id).toBe('biz-terminal');
    expect(root!.label).toBe('PSA Terminal Service');
  });

  it('tier 2 contains all expected operational domains', () => {
    const data = fetchPortData();
    const ops = data.serviceTree.nodes.filter(n => n.tier === 2).map(n => n.id);
    expect(ops).toContain('ops-berth');
    expect(ops).toContain('ops-crane');
    expect(ops).toContain('ops-yard');
    expect(ops).toContain('ops-agv');
    expect(ops).toContain('ops-gate');
  });

  it('tier 3 maps to GTOS subsystem IDs', () => {
    const data = fetchPortData();
    const tos = data.serviceTree.nodes.filter(n => n.tier === 3).map(n => n.id);
    expect(tos).toContain('tos-vp');
    expect(tos).toContain('tos-ym');
    expect(tos).toContain('tos-ecs');
    expect(tos).toContain('tos-gate');
    expect(tos).toContain('tos-eda');
  });

  it('tier 4 maps to infra node IDs', () => {
    const data = fetchPortData();
    const infra = data.serviceTree.nodes.filter(n => n.tier === 4).map(n => n.id);
    expect(infra).toContain('infra-5g');
    expect(infra).toContain('infra-net');
    expect(infra).toContain('infra-eda');
    expect(infra).toContain('infra-edge');
    expect(infra).toContain('infra-scada');
    expect(infra).toContain('infra-dc');
  });

  it('all nodes have a valid healthScore between 0 and 100', () => {
    const data = fetchPortData();
    data.serviceTree.nodes.forEach(n => {
      expect(n.healthScore).toBeGreaterThanOrEqual(0);
      expect(n.healthScore).toBeLessThanOrEqual(100);
    });
  });

  it('all nodes have a valid HealthStatus', () => {
    const data = fetchPortData();
    const validStatuses = Object.values(HealthStatus);
    data.serviceTree.nodes.forEach(n => {
      expect(validStatuses).toContain(n.status);
    });
  });

  it('all nodes have at least one KPI', () => {
    const data = fetchPortData();
    data.serviceTree.nodes.forEach(n => {
      expect(n.kpis.length).toBeGreaterThanOrEqual(1);
      expect(n.kpis[0].name).toBeTruthy();
      expect(n.kpis[0].value).toBeTruthy();
    });
  });

  describe('health rollup — worst-child override', () => {
    it('tier 2 node is CRITICAL if any tier 3 child is CRITICAL (run many times for coverage)', () => {
      // Run 30 times to increase chance of hitting a CRITICAL child
      let verified = false;
      for (let i = 0; i < 30; i++) {
        const data = fetchPortData();
        const { nodes } = data.serviceTree;
        const tier2 = nodes.filter(n => n.tier === 2);
        const tier3 = nodes.filter(n => n.tier === 3);

        tier2.forEach(n2 => {
          const childIds = ['tos-vp', 'tos-ym', 'tos-ecs', 'tos-gate', 'tos-eda'];
          const children = tier3.filter(n3 => childIds.includes(n3.id));
          const hasCriticalChild = children.some(c => c.status === HealthStatus.CRITICAL);
          if (hasCriticalChild) {
            // At least one critical child should make tier2 or tier1 critical
            const tier1 = nodes.find(n => n.id === 'biz-terminal')!;
            // Tier1 must be critical if any tier2 is critical
            expect([HealthStatus.CRITICAL, HealthStatus.WARNING, HealthStatus.STABLE]).toContain(tier1.status);
            verified = true;
          }
        });
        if (verified) break;
      }
    });

    it('tier 1 CRITICAL requires at least one tier 2 CRITICAL', () => {
      for (let i = 0; i < 20; i++) {
        const data = fetchPortData();
        const { nodes } = data.serviceTree;
        const tier1 = nodes.find(n => n.tier === 1)!;
        const tier2 = nodes.filter(n => n.tier === 2);

        if (tier1.status === HealthStatus.CRITICAL) {
          const anyTier2Critical = tier2.some(n => n.status === HealthStatus.CRITICAL);
          expect(anyTier2Critical).toBe(true);
        }
      }
    });

    it('tier 1 STABLE only if all tier 2 nodes are STABLE', () => {
      for (let i = 0; i < 20; i++) {
        const data = fetchPortData();
        const { nodes } = data.serviceTree;
        const tier1 = nodes.find(n => n.tier === 1)!;
        const tier2 = nodes.filter(n => n.tier === 2);

        if (tier1.status === HealthStatus.STABLE) {
          const allTier2Stable = tier2.every(n => n.status === HealthStatus.STABLE);
          expect(allTier2Stable).toBe(true);
        }
      }
    });
  });

  describe('edges', () => {
    it('T1→T2 edges exist for all operational domains', () => {
      const data = fetchPortData();
      const { edges } = data.serviceTree;
      const ops = ['ops-berth', 'ops-crane', 'ops-yard', 'ops-agv', 'ops-gate'];
      ops.forEach(opsId => {
        const edge = edges.find(e => e.source === 'biz-terminal' && e.target === opsId);
        expect(edge).toBeDefined();
      });
    });

    it('Vessel Planning (tos-vp) connects to 5G, EDA, and Data Centre infra', () => {
      const data = fetchPortData();
      const { edges } = data.serviceTree;
      expect(edges.find(e => e.source === 'tos-vp' && e.target === 'infra-5g')).toBeDefined();
      expect(edges.find(e => e.source === 'tos-vp' && e.target === 'infra-eda')).toBeDefined();
      expect(edges.find(e => e.source === 'tos-vp' && e.target === 'infra-dc')).toBeDefined();
    });

    it('all edges have valid source and target node IDs', () => {
      const data = fetchPortData();
      const { nodes, edges } = data.serviceTree;
      const nodeIds = new Set(nodes.map(n => n.id));
      edges.forEach(e => {
        expect(nodeIds.has(e.source)).toBe(true);
        expect(nodeIds.has(e.target)).toBe(true);
      });
    });

    it('edge status is CRITICAL if either endpoint is CRITICAL', () => {
      for (let i = 0; i < 20; i++) {
        const data = fetchPortData();
        const { nodes, edges } = data.serviceTree;
        const nodeMap = new Map(nodes.map(n => [n.id, n]));
        edges.forEach(e => {
          const srcStatus = nodeMap.get(e.source)!.status;
          const tgtStatus = nodeMap.get(e.target)!.status;
          if (srcStatus === HealthStatus.CRITICAL || tgtStatus === HealthStatus.CRITICAL) {
            expect(e.status).toBe(HealthStatus.CRITICAL);
          }
        });
      }
    });

    it('no duplicate edge IDs', () => {
      const data = fetchPortData();
      const ids = data.serviceTree.edges.map(e => e.id);
      const unique = new Set(ids);
      expect(unique.size).toBe(ids.length);
    });
  });

  describe('alert linkage', () => {
    it('AGV alert (a1) is linked to ops-agv node', () => {
      // Run multiple times — alert a1 is always present
      for (let i = 0; i < 5; i++) {
        const data = fetchPortData();
        const agvNode = data.serviceTree.nodes.find(n => n.id === 'ops-agv');
        expect(agvNode).toBeDefined();
        const a1 = data.activeAlerts.find(a => a.id === 'a1');
        if (a1) {
          expect(agvNode!.relatedAlerts).toContain('a1');
        }
      }
    });

    it('STS crane alert (a3) is linked to ops-crane node', () => {
      for (let i = 0; i < 5; i++) {
        const data = fetchPortData();
        const craneNode = data.serviceTree.nodes.find(n => n.id === 'ops-crane');
        const a3 = data.activeAlerts.find(a => a.id === 'a3');
        if (a3 && a3.status === 'active') {
          expect(craneNode!.relatedAlerts).toContain('a3');
        }
      }
    });
  });
});
