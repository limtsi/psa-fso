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
    expect(nodeNames).toContain('5G Network');
    expect(nodeNames).toContain('SCADA / PLC'); // Note: space in name
  });
});
