/**
 * Unit tests for pure logic extracted from OperationsCommand.tsx.
 * These functions mirror the derivation logic used in the component so
 * correctness can be verified without rendering React.
 */
import { describe, it, expect } from 'vitest';
import { HealthStatus } from '../../types';
import { fetchPortData } from '../../services/mockData';

// ── 5G Signal Bar Derivation ────────────────────────────────────────────────
function getFiveGBars(status: HealthStatus): number {
  return status === HealthStatus.CRITICAL ? 1
    : status === HealthStatus.WARNING ? 2
    : 4;
}

function getFiveGColor(status: HealthStatus): string {
  return status === HealthStatus.CRITICAL ? '#ef4444'
    : status === HealthStatus.WARNING ? '#f59e0b'
    : '#22c55e';
}

// ── GMPH Target Colour ──────────────────────────────────────────────────────
function getGmphColor(gmph: number): string {
  if (gmph >= 30) return '#22c55e';
  if (gmph >= 25) return '#f59e0b';
  return '#ef4444';
}

// ── SLA Breach / Risk Flags ─────────────────────────────────────────────────
function getSlaFlags(
  berth: { status: string; cargoProgress: number },
  hoursToEtd: number,
): { slaRisk: boolean; slaBreach: boolean } {
  const slaRisk = berth.status === 'occupied' && berth.cargoProgress < 40 && hoursToEtd < 5;
  const slaBreach = berth.status === 'occupied' && berth.cargoProgress < 20 && hoursToEtd < 3;
  return { slaRisk, slaBreach };
}

// ── Per-block Dwell Time Anchoring ──────────────────────────────────────────
function getBlockDwellTime(avgDwellTime: number, blockIndex: number): number {
  // blockIndex is 0-3 for blocks 1-4
  const offset = (blockIndex - 2.5) * 0.35;
  return +(avgDwellTime + offset).toFixed(1);
}

// ── Alert Equipment Linkage ─────────────────────────────────────────────────
function buildAlertedEquipmentSet(
  alerts: { status: string; relatedEquipment?: string }[],
): Set<string> {
  return new Set<string>(
    alerts
      .filter(a => a.status === 'active' && a.relatedEquipment)
      .map(a => a.relatedEquipment!),
  );
}

// ────────────────────────────────────────────────────────────────────────────

describe('5G Signal Bar Derivation', () => {
  it('returns 4 bars for STABLE status', () => {
    expect(getFiveGBars(HealthStatus.STABLE)).toBe(4);
  });

  it('returns 2 bars for WARNING status', () => {
    expect(getFiveGBars(HealthStatus.WARNING)).toBe(2);
  });

  it('returns 1 bar for CRITICAL status', () => {
    expect(getFiveGBars(HealthStatus.CRITICAL)).toBe(1);
  });

  it('returns 4 bars for UNKNOWN status (treated as STABLE)', () => {
    expect(getFiveGBars(HealthStatus.UNKNOWN)).toBe(4);
  });
});

describe('5G Signal Colour', () => {
  it('returns green (#22c55e) for STABLE', () => {
    expect(getFiveGColor(HealthStatus.STABLE)).toBe('#22c55e');
  });

  it('returns amber (#f59e0b) for WARNING', () => {
    expect(getFiveGColor(HealthStatus.WARNING)).toBe('#f59e0b');
  });

  it('returns red (#ef4444) for CRITICAL', () => {
    expect(getFiveGColor(HealthStatus.CRITICAL)).toBe('#ef4444');
  });
});

describe('5G Data sourced from infraHealth in mockData', () => {
  it('should find a 5G node with id "infra-5g" in infraHealth', () => {
    const data = fetchPortData();
    const node = data.infraHealth.nodes.find(n => n.id === 'infra-5g');
    expect(node).toBeDefined();
  });

  it('5G node should have a valid HealthStatus', () => {
    const data = fetchPortData();
    const node = data.infraHealth.nodes.find(n => n.id === 'infra-5g')!;
    expect(Object.values(HealthStatus)).toContain(node.status);
  });

  it('5G bars derived from live data should be 1, 2, or 4', () => {
    const data = fetchPortData();
    const node = data.infraHealth.nodes.find(n => n.id === 'infra-5g')!;
    const bars = getFiveGBars(node.status);
    expect([1, 2, 4]).toContain(bars);
  });
});

describe('GMPH Target Colour', () => {
  it('returns green for GMPH exactly 30 (at-target)', () => {
    expect(getGmphColor(30)).toBe('#22c55e');
  });

  it('returns green for GMPH above target (35)', () => {
    expect(getGmphColor(35)).toBe('#22c55e');
  });

  it('returns amber for GMPH at lower warning threshold (25)', () => {
    expect(getGmphColor(25)).toBe('#f59e0b');
  });

  it('returns amber for GMPH in the 25–29.9 range', () => {
    expect(getGmphColor(27.5)).toBe('#f59e0b');
    expect(getGmphColor(29.9)).toBe('#f59e0b');
  });

  it('returns red for GMPH below 25', () => {
    expect(getGmphColor(24.9)).toBe('#ef4444');
    expect(getGmphColor(0)).toBe('#ef4444');
  });
});

describe('SLA Breach / Risk Flags', () => {
  it('flags slaBreach when occupied, cargoProgress < 20, hoursToEtd < 3', () => {
    const { slaBreach } = getSlaFlags({ status: 'occupied', cargoProgress: 10 }, 2);
    expect(slaBreach).toBe(true);
  });

  it('flags slaRisk (not slaBreach) when cargoProgress 30 with 4 hours to ETD', () => {
    const { slaRisk, slaBreach } = getSlaFlags({ status: 'occupied', cargoProgress: 30 }, 4);
    expect(slaRisk).toBe(true);
    expect(slaBreach).toBe(false);
  });

  it('flags both slaRisk and slaBreach when breach conditions are met', () => {
    // slaBreach requires cargoProgress < 20 & hoursToEtd < 3 — stricter subset of slaRisk
    const { slaRisk, slaBreach } = getSlaFlags({ status: 'occupied', cargoProgress: 15 }, 2);
    expect(slaBreach).toBe(true);
    expect(slaRisk).toBe(true); // 15 < 40 && 2 < 5
  });

  it('does not flag either for vacant berth', () => {
    const { slaRisk, slaBreach } = getSlaFlags({ status: 'vacant', cargoProgress: 10 }, 2);
    expect(slaRisk).toBe(false);
    expect(slaBreach).toBe(false);
  });

  it('does not flag risk when cargo progress is sufficient (≥ 40%)', () => {
    const { slaRisk, slaBreach } = getSlaFlags({ status: 'occupied', cargoProgress: 40 }, 4);
    expect(slaRisk).toBe(false);
    expect(slaBreach).toBe(false);
  });

  it('does not flag risk when ETD is comfortable (≥ 5 hours)', () => {
    const { slaRisk, slaBreach } = getSlaFlags({ status: 'occupied', cargoProgress: 10 }, 5);
    expect(slaRisk).toBe(false);
    expect(slaBreach).toBe(false);
  });

  it('does not flag breach when cargo progress is 20% exactly', () => {
    // Condition is strictly < 20
    const { slaBreach } = getSlaFlags({ status: 'occupied', cargoProgress: 20 }, 2);
    expect(slaBreach).toBe(false);
  });

  it('handles arriving berth as non-occupied (no breach)', () => {
    const { slaRisk, slaBreach } = getSlaFlags({ status: 'arriving', cargoProgress: 5 }, 1);
    expect(slaRisk).toBe(false);
    expect(slaBreach).toBe(false);
  });
});

describe('Per-block Dwell Time Anchoring', () => {
  it('block 4 (index 3) has the highest dwell and block 1 (index 0) the lowest', () => {
    // Offsets: index 0 → -0.875, index 1 → -0.525, index 2 → -0.175, index 3 → +0.175
    // Values are strictly increasing — farther blocks accumulate dwell time
    const avg = 3.5;
    const values = [0, 1, 2, 3].map(i => getBlockDwellTime(avg, i));
    expect(values[3]).toBeGreaterThan(values[2]);
    expect(values[2]).toBeGreaterThan(values[1]);
    expect(values[1]).toBeGreaterThan(values[0]);
  });

  it('block 4 (index 3) has a higher dwell time than block 1 (index 0)', () => {
    const avg = 3.0;
    expect(getBlockDwellTime(avg, 3)).toBeGreaterThan(getBlockDwellTime(avg, 0));
  });

  it('all four block dwell times are positive', () => {
    const avg = 2.5;
    for (let i = 0; i < 4; i++) {
      expect(getBlockDwellTime(avg, i)).toBeGreaterThan(0);
    }
  });

  it('all four block dwell times are within ±1h of avgDwellTime', () => {
    const avg = 4.0;
    for (let i = 0; i < 4; i++) {
      const diff = Math.abs(getBlockDwellTime(avg, i) - avg);
      expect(diff).toBeLessThanOrEqual(1);
    }
  });
});

describe('Alert-to-Equipment Linkage Set', () => {
  it('builds a set containing relatedEquipment IDs from active alerts', () => {
    const alerts = [
      { status: 'active', relatedEquipment: 'STS-211' },
      { status: 'active', relatedEquipment: 'AGV-042' },
      { status: 'acknowledged', relatedEquipment: 'STS-222' },
    ];
    const set = buildAlertedEquipmentSet(alerts);
    expect(set.has('STS-211')).toBe(true);
    expect(set.has('AGV-042')).toBe(true);
  });

  it('excludes non-active (acknowledged/dismissed) alerts', () => {
    const alerts = [
      { status: 'acknowledged', relatedEquipment: 'STS-222' },
      { status: 'dismissed', relatedEquipment: 'ARMG-21-1' },
    ];
    const set = buildAlertedEquipmentSet(alerts);
    expect(set.size).toBe(0);
  });

  it('excludes alerts with no relatedEquipment', () => {
    const alerts = [
      { status: 'active', relatedEquipment: undefined },
    ];
    const set = buildAlertedEquipmentSet(alerts);
    expect(set.size).toBe(0);
  });

  it('handles duplicate equipment IDs (set deduplication)', () => {
    const alerts = [
      { status: 'active', relatedEquipment: 'AGV-042' },
      { status: 'active', relatedEquipment: 'AGV-042' },
    ];
    const set = buildAlertedEquipmentSet(alerts);
    expect(set.size).toBe(1);
  });

  it('correctly identifies AGV alerts from live mock data', () => {
    const data = fetchPortData();
    const set = buildAlertedEquipmentSet(data.activeAlerts);
    // AGV-related equipment IDs start with "AGV-"
    const agvAlerts = data.activeAlerts.filter(
      a => a.status === 'active' && a.relatedEquipment?.startsWith('AGV-'),
    );
    agvAlerts.forEach(a => {
      expect(set.has(a.relatedEquipment!)).toBe(true);
    });
  });

  it('correctly identifies STS crane alerts from live mock data', () => {
    const data = fetchPortData();
    const set = buildAlertedEquipmentSet(data.activeAlerts);
    const stsAlerts = data.activeAlerts.filter(
      a => a.status === 'active' && a.relatedEquipment?.startsWith('STS-'),
    );
    stsAlerts.forEach(a => {
      expect(set.has(a.relatedEquipment!)).toBe(true);
    });
  });
});
