import { describe, it, expect } from 'vitest';
import { fetchPortData } from '../../services/mockData';
import { AlertSeverity } from '../../types';

describe('mockData.ts - fetchPortData', () => {
  it('should generate valid PortData structure', () => {
    const data = fetchPortData();
    
    expect(data).toBeDefined();
    expect(data.overallHealth).toBeGreaterThan(0);
    expect(data.overallHealth).toBeLessThanOrEqual(100);
    expect(data.categories).toHaveLength(5);
    expect(data.activeAlerts).toBeDefined();
  });

  it('should generate alerts with enhanced lifecycle fields', () => {
    const data = fetchPortData();
    
    expect(data.activeAlerts.length).toBeGreaterThan(0);
    
    const firstAlert = data.activeAlerts[0];
    expect(firstAlert).toHaveProperty('id');
    expect(firstAlert).toHaveProperty('timestamp');
    expect(firstAlert).toHaveProperty('severity');
    expect(firstAlert).toHaveProperty('status');
    expect(firstAlert.status).toBe('active');
  });

  it('should generate critical alerts with auto-escalation', () => {
    const data = fetchPortData();
    
    const criticalAlerts = data.activeAlerts.filter(
      a => a.severity === AlertSeverity.CRITICAL
    );
    
    if (criticalAlerts.length > 0) {
      const criticalAlert = criticalAlerts[0];
      expect(criticalAlert.autoEscalateAt).toBeDefined();
      expect(criticalAlert.relatedEquipment).toBeDefined();
    }
  });

  it('should generate alerts with valid ISO 8601 timestamps', () => {
    const data = fetchPortData();
    
    data.activeAlerts.forEach(alert => {
      expect(alert.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
      const timestamp = new Date(alert.timestamp);
      expect(timestamp.toString()).not.toBe('Invalid Date');
    });
  });

  it('should generate quay cranes for operational fingers only (2 and 3)', () => {
    const data = fetchPortData();
    
    expect(data.quayCranes.length).toBe(32); // 2 fingers × 4 blocks × 4 cranes
    
    data.quayCranes.forEach(crane => {
      const finger = crane.id.charAt(4); // Extract finger from "STS-231"
      expect(['2', '3']).toContain(finger);
    });
  });

  it('should generate yard cranes with correct naming convention', () => {
    const data = fetchPortData();
    
    expect(data.yardCranes.length).toBe(16); // 2 fingers × 4 blocks × 2 cranes
    
    data.yardCranes.forEach(crane => {
      expect(crane.id).toMatch(/^ARMG-[23][1-4]-[12]$/);
    });
  });

  it('should generate berth slots for operational fingers', () => {
    const data = fetchPortData();
    
    expect(data.berths.length).toBe(8); // 2 fingers × 4 berths
    
    data.berths.forEach(berth => {
      expect([2, 3]).toContain(berth.finger);
      expect(berth.position).toBeGreaterThanOrEqual(1);
      expect(berth.position).toBeLessThanOrEqual(4);
    });
  });

  it('should generate AGV fleet with valid metrics', () => {
    const data = fetchPortData();
    
    expect(data.agvFleet.total).toBe(150);
    expect(data.agvFleet.inMission).toBeLessThanOrEqual(data.agvFleet.total);
    expect(data.agvFleet.charging).toBeLessThanOrEqual(data.agvFleet.total);
    expect(data.agvFleet.avgBattery).toBeGreaterThan(0);
    expect(data.agvFleet.avgBattery).toBeLessThanOrEqual(100);
  });

  it('should generate TOS health with 5 subsystems', () => {
    const data = fetchPortData();
    
    expect(data.tosHealth.subsystems).toHaveLength(5);
    expect(data.tosHealth.uptime).toBeGreaterThan(99);
    expect(data.tosHealth.eventsPerSec).toBeGreaterThan(0);
  });

  it('should generate infrastructure health with 6 nodes', () => {
    const data = fetchPortData();

    expect(data.infraHealth.nodes).toHaveLength(6);

    const nodeNames = data.infraHealth.nodes.map(n => n.name);
    expect(nodeNames).toContain('5G Network (SingTel)');
    expect(nodeNames).toContain('SCADA / PLC'); // Note: space in name
  });
});

describe('mockData.ts - AGV SOC Distribution', () => {
  it('should include socDistribution on agvFleet', () => {
    const data = fetchPortData();
    expect(data.agvFleet).toHaveProperty('socDistribution');
  });

  it('should have all four SOC buckets: high, mid, low, critical', () => {
    const data = fetchPortData();
    const dist = data.agvFleet.socDistribution;
    expect(dist).toHaveProperty('high');
    expect(dist).toHaveProperty('mid');
    expect(dist).toHaveProperty('low');
    expect(dist).toHaveProperty('critical');
  });

  it('should have non-negative values in every SOC bucket', () => {
    const data = fetchPortData();
    const { high, mid, low, critical } = data.agvFleet.socDistribution;
    expect(high).toBeGreaterThanOrEqual(0);
    expect(mid).toBeGreaterThanOrEqual(0);
    expect(low).toBeGreaterThanOrEqual(0);
    expect(critical).toBeGreaterThanOrEqual(0);
  });

  it('should have SOC bucket totals equal to the AGV fleet total (150)', () => {
    const data = fetchPortData();
    const { high, mid, low, critical } = data.agvFleet.socDistribution;
    expect(high + mid + low + critical).toBe(data.agvFleet.total);
  });

  it('should always have a non-zero mid bucket', () => {
    // mid is fixed at Math.round(150 * 0.30) = 45
    const data = fetchPortData();
    expect(data.agvFleet.socDistribution.mid).toBeGreaterThan(0);
  });

  it('should have integer counts in all SOC buckets', () => {
    const data = fetchPortData();
    const { high, mid, low, critical } = data.agvFleet.socDistribution;
    expect(Number.isInteger(high)).toBe(true);
    expect(Number.isInteger(mid)).toBe(true);
    expect(Number.isInteger(low)).toBe(true);
    expect(Number.isInteger(critical)).toBe(true);
  });
});

describe('mockData.ts - Charging Station Count', () => {
  it('should report a non-negative charging AGV count', () => {
    const data = fetchPortData();
    expect(data.agvFleet.charging).toBeGreaterThanOrEqual(0);
  });

  it('should not exceed the total AGV fleet size', () => {
    const data = fetchPortData();
    expect(data.agvFleet.charging).toBeLessThanOrEqual(data.agvFleet.total);
  });

  // Note: agvFleet.charging may exceed 18 (the physical bay count) because
  // it includes AGVs queued to charge. The 18-bay cap is applied only in the
  // visual display (Math.min(charging, 18) in OperationsCommand.tsx).
  it('should generate a charging count in a realistic range (> 0)', () => {
    const data = fetchPortData();
    expect(data.agvFleet.charging).toBeGreaterThan(0);
  });
});

describe('mockData.ts - Container Flow Dwell Time', () => {
  it('should expose avgDwellTime on containerFlow', () => {
    const data = fetchPortData();
    expect(data.containerFlow.avgDwellTime).toBeGreaterThan(0);
  });

  it('should have a realistic avgDwellTime range (1h – 6h)', () => {
    const data = fetchPortData();
    expect(data.containerFlow.avgDwellTime).toBeGreaterThanOrEqual(1);
    expect(data.containerFlow.avgDwellTime).toBeLessThanOrEqual(6);
  });

  it('should include dwellHistory as a 24-point time-series array', () => {
    const data = fetchPortData();
    expect(data.containerFlow.dwellHistory).toHaveLength(24);
    data.containerFlow.dwellHistory.forEach(v => {
      // makeHistory() returns { time: string; value: number }[] objects
      expect(v).toHaveProperty('time');
      expect(v).toHaveProperty('value');
      expect(typeof v.value).toBe('number');
      expect(v.value).toBeGreaterThan(0);
    });
  });

  it('dwellHistory last point should equal avgDwellTime (history anchored to current value)', () => {
    const data = fetchPortData();
    const lastPt = data.containerFlow.dwellHistory[23];
    expect(lastPt.value).toBeCloseTo(data.containerFlow.avgDwellTime, 1);
  });
});
