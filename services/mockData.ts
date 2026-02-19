
import { HealthStatus, PortData, ServiceCategory, KpiMetric, Alert, AlertSeverity, AgvStatus, QuayCraneMetric, YardCraneMetric, TosHealth, TosSubsystem, ContainerFlow, InfraHealth, InfraNode, BerthSlot, OperationalEvent, ServiceNode, ServiceEdge, ServiceTreeData, ServiceNodeKpi } from '../types';

const generateKpis = (categoryName: string): KpiMetric[] => {
  const kpis: KpiMetric[] = [];
  
  if (categoryName === 'Berth Operations') {
    kpis.push({
      id: 'bo-1', name: 'Berth Occupancy', value: 88 + Math.random() * 10, unit: '%', target: 85, status: HealthStatus.STABLE, trend: 'stable', history: Array.from({length: 10}, () => 80 + Math.random() * 15)
    });
    kpis.push({
      id: 'bo-2', name: 'Avg Waiting Time', value: 1.5 + Math.random() * 2, unit: 'hrs', target: 2, status: HealthStatus.STABLE, trend: 'up', history: Array.from({length: 10}, () => 1 + Math.random() * 3)
    });
  } else if (categoryName === 'Container Handling') {
    kpis.push({
      id: 'ch-1', name: 'Moves Per Hour', value: 24 + Math.random() * 8, unit: 'MPH', target: 30, status: HealthStatus.WARNING, trend: 'down', history: Array.from({length: 10}, () => 20 + Math.random() * 15)
    });
    kpis.push({
      id: 'ch-2', name: 'AGV Utilization', value: 65 + Math.random() * 15, unit: '%', target: 75, status: HealthStatus.WARNING, trend: 'stable', history: Array.from({length: 10}, () => 60 + Math.random() * 20)
    });
  } else if (categoryName === 'Terminal Operations') {
    kpis.push({
      id: 'to-1', name: 'System Uptime', value: 99.5 + Math.random() * 0.5, unit: '%', target: 99.9, status: HealthStatus.STABLE, trend: 'stable', history: Array.from({length: 10}, () => 99.0 + Math.random() * 1.0)
    });
  } else if (categoryName === 'IT Infrastructure') {
    kpis.push({
      id: 'it-1', name: 'Network Uptime', value: 99.8 + Math.random() * 0.2, unit: '%', target: 99.9, status: HealthStatus.STABLE, trend: 'stable', history: Array.from({length: 10}, () => 99.6 + Math.random() * 0.4)
    });
  } else if (categoryName === 'OT/SCADA Systems') {
    kpis.push({
      id: 'ot-1', name: 'Cellular Uptime', value: 99.7 + Math.random() * 0.3, unit: '%', target: 99.9, status: HealthStatus.STABLE, trend: 'stable', history: Array.from({length: 10}, () => 99.5 + Math.random() * 0.5)
    });
  }

  kpis.forEach(kpi => {
    if (kpi.name === 'Avg Waiting Time') {
        kpi.status = kpi.value > 4 ? HealthStatus.CRITICAL : kpi.value > 2 ? HealthStatus.WARNING : HealthStatus.STABLE;
    } else if (kpi.name === 'Moves Per Hour') {
        kpi.status = kpi.value < 20 ? HealthStatus.CRITICAL : kpi.value < 28 ? HealthStatus.WARNING : HealthStatus.STABLE;
    } else if (kpi.name.includes('Uptime')) {
        kpi.status = kpi.value < 99.0 ? HealthStatus.CRITICAL : kpi.value < 99.7 ? HealthStatus.WARNING : HealthStatus.STABLE;
    }
  });

  return kpis;
};

export const fetchPortData = (): PortData => {
  // Helper: generate a 24-point random-walk history anchored to a current value
  const makeHistory = (
    current: number,
    drift: number,
    min: number,
    max: number,
    decimals: number = 1
  ): { time: string; value: number }[] => {
    const arr: { time: string; value: number }[] = [];
    let v = current - drift + Math.random() * drift * 2;
    for (let h = 0; h < 24; h++) {
      v = Math.max(min, Math.min(max, v + (Math.random() - 0.5) * drift * 2));
      arr.push({ time: `${String(h).padStart(2, '0')}:00`, value: +v.toFixed(decimals) });
    }
    arr[23].value = +current.toFixed(decimals);
    return arr;
  };

  const categories: ServiceCategory[] = [
    { id: '1', name: 'Berth Operations', health: 92, kpis: generateKpis('Berth Operations'), alerts: [] },
    { id: '2', name: 'Container Handling', health: 78, kpis: generateKpis('Container Handling'), alerts: [] },
    { id: '3', name: 'Terminal Operations', health: 85, kpis: generateKpis('Terminal Operations'), alerts: [] },
    { id: '4', name: 'IT Infrastructure', health: 98, kpis: generateKpis('IT Infrastructure'), alerts: [] },
    { id: '5', name: 'OT/SCADA Systems', health: 95, kpis: generateKpis('OT/SCADA Systems'), alerts: [] },
  ];

  // Generate realistic alerts with proper lifecycle tracking
  const now = new Date();
  const alerts: Alert[] = [
    {
      id: 'a1',
      timestamp: new Date(now.getTime() - 12 * 60000).toISOString(), // 12 minutes ago
      category: 'Container Handling',
      message: 'AGV-042 communication loss in Yard Block T23 - 5G signal degraded',
      severity: AlertSeverity.CRITICAL,
      status: 'active',
      relatedEquipment: 'AGV-042',
      autoEscalateAt: new Date(now.getTime() + 3 * 60000), // Escalate in 3 minutes if unacknowledged
    },
    {
      id: 'a2',
      timestamp: new Date(now.getTime() - 8 * 60000).toISOString(), // 8 minutes ago
      category: 'Berth Operations',
      message: 'Vessel "MSC Irina" waiting time exceeding SLA — berth B24 allocation delayed',
      severity: AlertSeverity.WARNING,
      status: 'active',
      relatedEquipment: 'Berth B24',
    },
  ];

  // Randomly add a critical network alert (20% chance)
  if (Math.random() > 0.8) {
    alerts.unshift({
      id: 'a-critical-network',
      timestamp: new Date(now.getTime() - 2 * 60000).toISOString(), // 2 minutes ago
      category: 'IT Infrastructure',
      message: 'CRITICAL: 5G Core Network latency spike detected - 450ms (normal: <10ms)',
      severity: AlertSeverity.CRITICAL,
      status: 'active',
      relatedEquipment: '5G Network',
      autoEscalateAt: new Date(now.getTime() + 5 * 60000),
    });
  }

  const overallHealth = categories.reduce((acc, cat) => acc + cat.health, 0) / categories.length;

  const agvAvgBattery = 78 + Math.random() * 10;
  // Derive SOC distribution from average — normal-ish spread around the average
  const agvSocHigh = Math.round(150 * (agvAvgBattery > 80 ? 0.55 : 0.40));
  const agvSocMid = Math.round(150 * 0.30);
  const agvSocLow = Math.round(150 * (agvAvgBattery < 82 ? 0.12 : 0.08));
  const agvSocCritical = 150 - agvSocHigh - agvSocMid - agvSocLow;
  const agvFleet: AgvStatus = {
    total: 150,
    inMission: 112 + Math.floor(Math.random() * 10),
    charging: 22 + Math.floor(Math.random() * 5),
    avgBattery: agvAvgBattery,
    socDistribution: { high: agvSocHigh, mid: agvSocMid, low: agvSocLow, critical: Math.max(0, agvSocCritical) }
  };

  // Berth vessel assignments and statuses — single source of truth used by both
  // quayCranes and berths generation. Index: (finger-2)*4 + (block-1), fingers 2&3, blocks 1-4.
  const berthVessels = [
    'MSC Tessa', 'Maersk Essen', 'CMA CGM Jacques Saadé', 'HMM Algeciras',  // Finger 2: B21–B24
    'COSCO Taurus', 'OOCL Hong Kong', 'ONE Minato', 'Ever Apex',             // Finger 3: B31–B34
  ];
  const vesselCapacities: Record<string, number> = {
    'MSC Tessa': 24116,
    'Maersk Essen': 18340,
    'CMA CGM Jacques Saadé': 23112,
    'HMM Algeciras': 23964,
    'COSCO Taurus': 20119,
    'OOCL Hong Kong': 21413,
    'ONE Minato': 14000,
    'Ever Apex': 24004,
  };
  const berthStatuses: BerthSlot['status'][] = [
    'occupied', 'occupied', 'occupied', 'arriving',   // Finger 2
    'departing', 'occupied', 'occupied', 'vacant',    // Finger 3 — B34 vacant
  ];

  // Only Tuas Finger 2 and 3 are operational; Finger 1 and 4 are future builds
  // 4 STS cranes per yard block, naming: STS-[Finger][Block][Crane]
  // GMPH and status are driven by the berth lifecycle:
  //   vacant   → GMPH=0, UNKNOWN (standby — no vessel at all)
  //   arriving → GMPH 18–24 (ramping up — vessel just docked, work starting), mostly WARNING
  //   occupied → GMPH 25–33 (full operation, cranes busy), rarely WARNING
  //   departing→ GMPH 18–28 (winding down, finishing last moves), mix of STABLE/WARNING
  const quayCranes: QuayCraneMetric[] = [];
  for (const finger of [2, 3]) {
    for (let block = 1; block <= 4; block++) {
      const vesselIdx = (finger - 2) * 4 + (block - 1);
      const berthStatus = berthStatuses[vesselIdx];
      for (let crane = 1; crane <= 4; crane++) {
        let gmph: number;
        let status: HealthStatus;
        const availability = 82 + Math.random() * 18;
        if (berthStatus === 'vacant') {
          // No vessel — cranes idle
          gmph = 0;
          status = HealthStatus.UNKNOWN;
        } else if (berthStatus === 'arriving') {
          // Vessel just docked, crane operations ramping up
          gmph = 18 + Math.random() * 6;
          status = gmph < 21 || availability < 85 ? HealthStatus.WARNING : HealthStatus.STABLE;
        } else if (berthStatus === 'departing') {
          // Finishing last moves, cranes winding down
          gmph = 18 + Math.random() * 10;
          status = gmph < 22 || availability < 85 ? HealthStatus.WARNING : HealthStatus.STABLE;
        } else {
          // Occupied — full active operation, most cranes at high GMPH
          gmph = 25 + Math.random() * 8;
          status = gmph < 27 || availability < 84 ? HealthStatus.WARNING : HealthStatus.STABLE;
        }
        quayCranes.push({
          id: `STS-${finger}${block}${crane}`,
          gmph,
          availability,
          status,
          vesselName: berthStatus === 'vacant' ? undefined : berthVessels[vesselIdx],
        });
      }
    }
  }

  // Alert a3 — only raised when STS-231 GMPH is genuinely in the red zone (< 25)
  const sts231Gmph = quayCranes.find(c => c.id === 'STS-231')?.gmph ?? 0;
  if (sts231Gmph < 25) {
    alerts.push({
      id: 'a3',
      timestamp: new Date(now.getTime() - 5 * 60000).toISOString(),
      category: 'Equipment',
      message: `STS-231 GMPH below threshold (${sts231Gmph.toFixed(1)} vs 30 target)`,
      severity: AlertSeverity.WARNING,
      status: 'active',
      relatedEquipment: 'STS-231',
    });
  }

  const yardCranes: YardCraneMetric[] = [];
  for (const i of [2, 3]) { // Only operational fingers
    for (let j = 1; j <= 4; j++) { // For each block
      yardCranes.push({
        id: `ARMG-${i}${j}-1`,
        blockId: `T${i}${j}`,
        movesPerHour: 15 + Math.random() * 10,
        availability: 95 + Math.random() * 5,
        status: Math.random() > 0.1 ? HealthStatus.STABLE : HealthStatus.WARNING
      });
      yardCranes.push({
        id: `ARMG-${i}${j}-2`,
        blockId: `T${i}${j}`,
        movesPerHour: 14 + Math.random() * 10,
        availability: 94 + Math.random() * 6,
        status: Math.random() > 0.05 ? HealthStatus.STABLE : HealthStatus.CRITICAL
      });
    }
  }

  // TOS (GTOS) Health — subsystem simulation
  const tosSubsystems: TosSubsystem[] = [
    {
      id: 'tos-vp',
      name: 'Vessel Planning',
      status: Math.random() > 0.08 ? HealthStatus.STABLE : HealthStatus.WARNING,
      metric: 6 + Math.floor(Math.random() * 3),
      metricLabel: 'Berths Allocated',
      metricUnit: '/ 8',
    },
    {
      id: 'tos-ym',
      name: 'Yard Management',
      status: Math.random() > 0.1 ? HealthStatus.STABLE : HealthStatus.WARNING,
      metric: +(62 + Math.random() * 18).toFixed(1),
      metricLabel: 'Yard Utilization',
      metricUnit: '%',
    },
    {
      id: 'tos-ecs',
      name: 'Equipment Control',
      status: Math.random() > 0.05 ? HealthStatus.STABLE : HealthStatus.CRITICAL,
      metric: +(96 + Math.random() * 4).toFixed(1),
      metricLabel: 'Dispatch Success',
      metricUnit: '%',
    },
    {
      id: 'tos-gate',
      name: 'Gate Operations',
      status: Math.random() > 0.12 ? HealthStatus.STABLE : HealthStatus.WARNING,
      metric: 38 + Math.floor(Math.random() * 14),
      metricLabel: 'Trucks / Hr',
      metricUnit: '',
    },
    {
      id: 'tos-eda',
      name: 'Event Broker (EDA)',
      status: Math.random() > 0.03 ? HealthStatus.STABLE : HealthStatus.CRITICAL,
      metric: +(12000 + Math.random() * 6000).toFixed(0),
      metricLabel: 'Events / sec',
      metricUnit: '',
    },
  ];

  const tosStableCount = tosSubsystems.filter(s => s.status === HealthStatus.STABLE).length;
  const tosOverall = tosStableCount === tosSubsystems.length
    ? HealthStatus.STABLE
    : tosSubsystems.some(s => s.status === HealthStatus.CRITICAL)
      ? HealthStatus.CRITICAL
      : HealthStatus.WARNING;

  const tosHealth: TosHealth = {
    overallStatus: tosOverall,
    uptime: +(99.5 + Math.random() * 0.5).toFixed(3),
    eventsPerSec: +tosSubsystems.find(s => s.id === 'tos-eda')!.metric,
    subsystems: tosSubsystems,
  };

  // Container Flow — PSA transshipment is ~85% of volume
  const dailyTeu = 15000 + Math.floor(Math.random() * 6000); // ~15-21k TEU/day for 8-berth (2-finger) view
  const transshipPct = 0.82 + Math.random() * 0.06; // 82-88%
  const transshipment = Math.floor(dailyTeu * transshipPct);
  const remaining = dailyTeu - transshipment;
  const importTeu = Math.floor(remaining * (0.45 + Math.random() * 0.1));
  const exportTeu = remaining - importTeu;

  // Reuse 'now' from earlier in the function
  const hourlyThroughput = Array.from({ length: 8 }, (_, i) => {
    const h = new Date(now.getTime() - (7 - i) * 3600000);
    return {
      time: h.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      actual: Math.floor(600 + Math.random() * 300),
      target: 850,
    };
  });

  // Derive avgDwellTime (in days) before building containerFlow so dwellHistory can use it
  const avgDwellTime = +(2.5 + Math.random() * 1.0).toFixed(1);

  // Per-metric 24-hour histories (must be declared before containerFlow)
  const teuHistory       = makeHistory(dailyTeu / 1000, 1.5, 10, 25, 1);
  const transshipHistory = makeHistory(Math.round((transshipment / dailyTeu) * 100), 3, 75, 95, 1);
  const dwellHistory     = makeHistory(avgDwellTime, 0.3, 1.5, 5, 1);

  const containerFlow: ContainerFlow = {
    dailyTeu,
    dailyTarget: 21000,
    import: importTeu,
    export: exportTeu,
    transshipment,
    avgDwellTime,
    dwellTimeTarget: 3.0,
    hourlyThroughput,
    teuHistory,
    transshipHistory,
    dwellHistory,
  };

  // Digital Infrastructure Health — Cisco / 5G / EDA / Edge / SCADA
  const infraNodes: InfraNode[] = [
    {
      id: 'infra-5g',
      name: '5G Network (SingTel)',
      status: Math.random() > 0.06 ? HealthStatus.STABLE : HealthStatus.WARNING,
      metric: +(6 + Math.random() * 6).toFixed(1),
      metricUnit: 'ms',
      detail: `${(99.7 + Math.random() * 0.3).toFixed(2)}% uptime`,
    },
    {
      id: 'infra-net',
      name: 'Wired / Wireless',
      status: Math.random() > 0.06 ? HealthStatus.STABLE : HealthStatus.WARNING,
      metric: +(38 + Math.random() * 16).toFixed(1),
      metricUnit: 'Gbps',
      detail: `${(99.8 + Math.random() * 0.2).toFixed(2)}% combined SLA`,
    },
    {
      id: 'infra-eda',
      name: 'Event Broker',
      status: Math.random() > 0.04 ? HealthStatus.STABLE : HealthStatus.WARNING,
      metric: Math.floor(800 + Math.random() * 400),
      metricUnit: 'events',
      detail: `${(0.5 + Math.random() * 1.5).toFixed(1)}ms avg propagation`,
    },
    {
      id: 'infra-edge',
      name: 'Edge Compute',
      status: Math.random() > 0.08 ? HealthStatus.STABLE : HealthStatus.WARNING,
      metric: +(42 + Math.random() * 30).toFixed(0),
      metricUnit: '% cpu',
      detail: `${(55 + Math.random() * 25).toFixed(0)}% memory`,
    },
    {
      id: 'infra-scada',
      name: 'SCADA / PLC',
      status: Math.random() > 0.05 ? HealthStatus.STABLE : HealthStatus.CRITICAL,
      metric: 248 + Math.floor(Math.random() * 8),
      metricUnit: 'ctrl',
      detail: `${(99.8 + Math.random() * 0.2).toFixed(2)}% connected`,
    },
    {
      id: 'infra-dc',
      name: 'Data Centre',
      status: Math.random() > 0.03 ? HealthStatus.STABLE : HealthStatus.WARNING,
      metric: +(99.95 + Math.random() * 0.05).toFixed(3),
      metricUnit: '% uptime',
      detail: `${(22 + Math.random() * 4).toFixed(1)}°C avg temp`,
    },
  ];

  const infraCritical = infraNodes.some(n => n.status === HealthStatus.CRITICAL);
  const infraWarn = infraNodes.some(n => n.status === HealthStatus.WARNING);
  const infraHealth: InfraHealth = {
    overallStatus: infraCritical ? HealthStatus.CRITICAL : infraWarn ? HealthStatus.WARNING : HealthStatus.STABLE,
    nodes: infraNodes,
  };

  // Berth slots — 4 berths per operational finger (2 & 3)
  // berthVessels and berthStatuses are declared above (shared with quayCranes)
  const berths: BerthSlot[] = [];
  let bvIdx = 0;
  for (const finger of [2, 3]) {
    for (let pos = 1; pos <= 4; pos++) {
      const status = berthStatuses[bvIdx];
      const isVacant = status === 'vacant';
      const cargoTotal = isVacant ? 0 : 3000 + Math.floor(Math.random() * 5000);
      const cargoProgress = isVacant ? 0
        : status === 'arriving' ? Math.floor(Math.random() * 10)
        : status === 'departing' ? 85 + Math.floor(Math.random() * 15)
        : 15 + Math.floor(Math.random() * 70);
      const h = now.getHours();
      const etaH = (h - 2 + Math.floor(Math.random() * 4) + 24) % 24;
      const etdH = (etaH + 6 + Math.floor(Math.random() * 12)) % 24;
      berths.push({
        berthId: `B${finger}${pos}`,
        finger,
        position: pos,
        vesselName: isVacant ? null : berthVessels[bvIdx],
        vesselLength: isVacant ? 0 : 350 + Math.floor(Math.random() * 50),
        vesselCapacity: isVacant ? null : (vesselCapacities[berthVessels[bvIdx]] ?? null),
        status,
        eta: `${String(etaH).padStart(2, '0')}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`,
        etd: `${String(etdH).padStart(2, '0')}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`,
        cargoTotal,
        cargoCompleted: Math.floor(cargoTotal * cargoProgress / 100),
        cargoProgress,
      });
      bvIdx++;
    }
  }

  // Operational Events — simulated EDA event stream
  const eventTemplates: { severity: OperationalEvent['severity']; source: string; message: string }[] = [
    { severity: 'info',     source: 'STS-231',      message: 'Spreader cycle completed — vessel MSC Tessa' },
    { severity: 'info',     source: 'ARMG-22-1',    message: 'Container stack move completed at T22 Bay 14' },
    { severity: 'warning',  source: 'AGV-017',      message: 'Battery SOC below 25% — routing to charging station' },
    { severity: 'info',     source: 'Gate Ops',      message: 'Prime mover PMV-0384 cleared gate lane 3' },
    { severity: 'warning',  source: 'STS-312',      message: 'GMPH dropped below 20 — possible spreader fault' },
    { severity: 'critical', source: 'AGV-042',      message: 'Communication loss — last known position corridor lane IN-2' },
    { severity: 'info',     source: '5G Network',   message: 'Sector F2-North handover completed — latency 4.2ms' },
    { severity: 'info',     source: 'EDA Broker',   message: 'Event throughput nominal — 14,832 events/sec' },
    { severity: 'warning',  source: 'SCADA/PLC',    message: 'Controller PLC-T23 response time elevated (12ms)' },
    { severity: 'info',     source: 'Vessel Plan',  message: 'Maersk Essen ETA updated — berth B22 allocation confirmed' },
    { severity: 'critical', source: 'ARMG-31-2',    message: 'Anti-collision alarm triggered — crane halted at T31' },
    { severity: 'info',     source: 'AGV-088',      message: 'Charging complete — SOC 95% — returning to dispatch' },
    { severity: 'warning',  source: 'Edge Compute', message: 'Node EC-02 CPU utilization at 89% — scaling workload' },
    { severity: 'info',     source: 'STS-244',      message: 'Twin-lift cycle initiated — vessel CMA CGM Jacques Saadé' },
    { severity: 'info',     source: 'Yard Mgmt',    message: 'Reshuffle task queued for T24 — 3 re-handles planned' },
  ];
  const operationalEvents: OperationalEvent[] = [];
  const evtNow = new Date();
  for (let i = 0; i < 12; i++) {
    const tmpl = eventTemplates[Math.floor(Math.random() * eventTemplates.length)];
    const evtTime = new Date(evtNow.getTime() - i * (8000 + Math.floor(Math.random() * 20000)));
    operationalEvents.push({
      id: `evt-${i}`,
      timestamp: evtTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      severity: tmpl.severity,
      source: tmpl.source,
      message: tmpl.message,
    });
  }

  // ─── Service Dependency Tree ─────────────────────────────────────────────
  const scoreFromStatus = (s: HealthStatus): number => {
    if (s === HealthStatus.CRITICAL) return 15 + Math.floor(Math.random() * 20);
    if (s === HealthStatus.WARNING)  return 50 + Math.floor(Math.random() * 20);
    if (s === HealthStatus.STABLE)   return 82 + Math.floor(Math.random() * 15);
    return 50;
  };

  const rollupStatus = (statuses: HealthStatus[]): HealthStatus => {
    if (statuses.includes(HealthStatus.CRITICAL)) return HealthStatus.CRITICAL;
    if (statuses.includes(HealthStatus.WARNING))  return HealthStatus.WARNING;
    return HealthStatus.STABLE;
  };

  const rollupScore = (scores: number[]): number =>
    Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

  // Tier 4 — Digital Infrastructure (map directly from infraNodes)
  const tier4Nodes: ServiceNode[] = infraNodes.map(n => ({
    id: n.id,
    label: n.name,
    tier: 4 as const,
    category: 'Digital Infrastructure',
    status: n.status,
    healthScore: scoreFromStatus(n.status),
    kpis: [{ name: n.metricUnit || 'Metric', value: String(n.metric), status: n.status }] as ServiceNodeKpi[],
    relatedAlerts: alerts.filter(a => a.relatedEquipment === n.name).map(a => a.id),
  }));

  // Tier 3 — TOS Subsystems (map directly from tosSubsystems)
  const tier3Nodes: ServiceNode[] = tosSubsystems.map(s => ({
    id: s.id,
    label: s.name,
    tier: 3 as const,
    category: 'GTOS Subsystem',
    status: s.status,
    healthScore: scoreFromStatus(s.status),
    kpis: [{ name: s.metricLabel, value: `${s.metric}${s.metricUnit}`, status: s.status }] as ServiceNodeKpi[],
    relatedAlerts: [],
  }));

  // Tier 3→4 dependency map (which TOS subsystem depends on which infra nodes)
  const tosTier4Deps: Record<string, string[]> = {
    'tos-vp':   ['infra-5g', 'infra-eda', 'infra-dc'],
    'tos-ym':   ['infra-net', 'infra-edge', 'infra-dc'],
    'tos-ecs':  ['infra-5g', 'infra-scada', 'infra-edge'],
    'tos-gate': ['infra-net', 'infra-dc'],
    'tos-eda':  ['infra-eda', 'infra-edge'],
  };

  // Tier 2 — Operational Domains
  const tier2Defs: {
    id: string; label: string; childTos: string[];
    alertMatch: (a: Alert) => boolean;
    kpiFn: () => ServiceNodeKpi[];
  }[] = [
    {
      id: 'ops-berth', label: 'Berth Operations', childTos: ['tos-vp', 'tos-eda'],
      alertMatch: a => !!(a.relatedEquipment?.includes('Berth') || a.relatedEquipment?.includes('berth')),
      kpiFn: () => {
        const bo = categories.find(c => c.name === 'Berth Operations')!;
        return bo.kpis.slice(0, 2).map(k => ({
          name: k.name, value: `${k.value.toFixed(1)}${k.unit}`, status: k.status,
        }));
      },
    },
    {
      id: 'ops-crane', label: 'Container Handling', childTos: ['tos-ecs', 'tos-eda'],
      alertMatch: a => !!(a.relatedEquipment?.match(/^STS-/)),
      kpiFn: () => {
        const ch = categories.find(c => c.name === 'Container Handling')!;
        return ch.kpis.slice(0, 2).map(k => ({
          name: k.name, value: `${k.value.toFixed(1)}${k.unit}`, status: k.status,
        }));
      },
    },
    {
      id: 'ops-yard', label: 'Yard Operations', childTos: ['tos-ym', 'tos-ecs'],
      alertMatch: a => !!(a.relatedEquipment?.match(/^ARMG-/)),
      kpiFn: () => {
        const ym = tosSubsystems.find(s => s.id === 'tos-ym')!;
        const stableYard = yardCranes.filter(c => c.status === HealthStatus.STABLE).length;
        return [
          { name: ym.metricLabel, value: `${ym.metric}${ym.metricUnit}`, status: ym.status },
          { name: 'Cranes OK', value: `${stableYard}/${yardCranes.length}`, status: rollupStatus(yardCranes.map(c => c.status)) },
        ];
      },
    },
    {
      id: 'ops-agv', label: 'AGV Transport', childTos: ['tos-ecs', 'tos-eda'],
      alertMatch: a => !!(a.relatedEquipment?.match(/^AGV-/)),
      kpiFn: () => [
        { name: 'In Mission', value: `${agvFleet.inMission}/${agvFleet.total}`, status: HealthStatus.STABLE },
        { name: 'Avg SOC', value: `${agvFleet.avgBattery.toFixed(0)}%`, status: agvFleet.avgBattery < 40 ? HealthStatus.CRITICAL : agvFleet.avgBattery < 60 ? HealthStatus.WARNING : HealthStatus.STABLE },
      ],
    },
    {
      id: 'ops-gate', label: 'Gate Operations', childTos: ['tos-gate', 'tos-eda'],
      alertMatch: () => false,
      kpiFn: () => {
        const gate = tosSubsystems.find(s => s.id === 'tos-gate')!;
        return [{ name: gate.metricLabel, value: `${gate.metric}${gate.metricUnit}`, status: gate.status }];
      },
    },
  ];

  const tier2Nodes: ServiceNode[] = tier2Defs.map(def => {
    const childStatuses = def.childTos.map(id => tier3Nodes.find(n => n.id === id)!.status);
    const childScores   = def.childTos.map(id => tier3Nodes.find(n => n.id === id)!.healthScore);
    const status = rollupStatus(childStatuses);
    return {
      id: def.id,
      label: def.label,
      tier: 2 as const,
      category: 'Operational Domain',
      status,
      healthScore: rollupScore(childScores),
      kpis: def.kpiFn(),
      relatedAlerts: alerts.filter(def.alertMatch).map(a => a.id),
    };
  });

  // Tier 1 — Business Service
  const tier1Status = rollupStatus(tier2Nodes.map(n => n.status));
  const tier1Score  = rollupScore(tier2Nodes.map(n => n.healthScore));
  const tier1Node: ServiceNode = {
    id: 'biz-terminal',
    label: 'PSA Terminal Service',
    tier: 1,
    category: 'Business Service',
    status: tier1Status,
    healthScore: tier1Score,
    kpis: [
      { name: 'Overall Health', value: `${overallHealth.toFixed(0)}%`, status: tier1Status },
      { name: 'Daily TEU', value: `${(containerFlow.dailyTeu / 1000).toFixed(0)}k`, status: containerFlow.dailyTeu >= containerFlow.dailyTarget ? HealthStatus.STABLE : HealthStatus.WARNING },
      { name: 'Active Alerts', value: String(alerts.filter(a => a.status === 'active').length), status: alerts.some(a => a.severity === AlertSeverity.CRITICAL && a.status === 'active') ? HealthStatus.CRITICAL : HealthStatus.WARNING },
    ],
    relatedAlerts: [],
  };

  const treeNodes: ServiceNode[] = [tier1Node, ...tier2Nodes, ...tier3Nodes, ...tier4Nodes];

  // Build edges
  const treeEdges: ServiceEdge[] = [];

  // T1 → T2
  tier2Nodes.forEach(n2 => {
    treeEdges.push({ id: `e-biz-${n2.id}`, source: 'biz-terminal', target: n2.id, status: rollupStatus([tier1Node.status, n2.status]) });
  });

  // T2 → T3
  tier2Defs.forEach(def => {
    const n2 = tier2Nodes.find(n => n.id === def.id)!;
    def.childTos.forEach(tosId => {
      if (!treeEdges.find(e => e.source === def.id && e.target === tosId)) {
        const n3 = tier3Nodes.find(n => n.id === tosId)!;
        treeEdges.push({ id: `e-${def.id}-${tosId}`, source: def.id, target: tosId, status: rollupStatus([n2.status, n3.status]) });
      }
    });
  });

  // T3 → T4
  Object.entries(tosTier4Deps).forEach(([tosId, infraIds]) => {
    const n3 = tier3Nodes.find(n => n.id === tosId)!;
    infraIds.forEach(infraId => {
      const n4 = tier4Nodes.find(n => n.id === infraId);
      if (n3 && n4 && !treeEdges.find(e => e.source === tosId && e.target === infraId)) {
        treeEdges.push({ id: `e-${tosId}-${infraId}`, source: tosId, target: infraId, status: rollupStatus([n3.status, n4.status]) });
      }
    });
  });

  const serviceTree: ServiceTreeData = { nodes: treeNodes, edges: treeEdges };

  // 24-hour health history
  const healthHistory = makeHistory(overallHealth, 3, 65, 100, 1);

  const revenueImpact = 500000 + Math.random() * 1500000;
  const revenueHistory = makeHistory(Math.round(revenueImpact / 1000), 200, 200, 3000, 0);

  return {
    overallHealth,
    healthHistory,
    revenueHistory,
    categories,
    activeAlerts: alerts,
    vesselQueue: 35 + Math.floor(Math.random() * 20),
    revenueImpact,
    agvFleet,
    quayCranes,
    yardCranes,
    tosHealth,
    containerFlow,
    infraHealth,
    berths,
    operationalEvents,
    serviceTree,
  };
};
