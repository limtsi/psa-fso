
export enum HealthStatus {
  CRITICAL = 'CRITICAL',
  WARNING = 'WARNING',
  STABLE = 'STABLE',
  UNKNOWN = 'UNKNOWN'
}

export interface KpiMetric {
  id: string;
  name: string;
  value: number;
  unit: string;
  target: number;
  status: HealthStatus;
  trend: 'up' | 'down' | 'stable';
  history: number[];
}

export interface AgvStatus {
  total: number;
  inMission: number;
  charging: number;
  avgBattery: number;
}

export interface QuayCraneMetric {
  id: string;
  gmph: number; // Gross Moves Per Hour (Ship to Shore)
  availability: number;
  status: HealthStatus;
  vesselName?: string;
}

export interface YardCraneMetric {
  id: string;
  blockId: string;
  movesPerHour: number;
  availability: number;
  status: HealthStatus;
}

export interface ServiceCategory {
  id: string;
  name: string;
  health: number;
  kpis: KpiMetric[];
  alerts: Alert[];
}

export interface Alert {
  id: string;
  timestamp: string;
  category: string;
  message: string;
  severity: 'high' | 'medium' | 'low';
  status: 'active' | 'acknowledged';
}

export interface TosSubsystem {
  id: string;
  name: string;
  status: HealthStatus;
  metric: number;
  metricLabel: string;
  metricUnit: string;
}

export interface TosHealth {
  overallStatus: HealthStatus;
  uptime: number;
  eventsPerSec: number;
  subsystems: TosSubsystem[];
}

export interface InfraNode {
  id: string;
  name: string;
  status: HealthStatus;
  metric: number;
  metricUnit: string;
  detail: string;
}

export interface InfraHealth {
  overallStatus: HealthStatus;
  nodes: InfraNode[];
}

export interface ContainerFlow {
  dailyTeu: number;
  dailyTarget: number;
  import: number;
  export: number;
  transshipment: number;
  avgDwellTime: number;       // hours
  dwellTimeTarget: number;    // hours
  hourlyThroughput: { time: string; actual: number; target: number }[];
}

export interface PortData {
  overallHealth: number;
  categories: ServiceCategory[];
  activeAlerts: Alert[];
  vesselQueue: number;
  revenueImpact: number;
  agvFleet: AgvStatus;
  quayCranes: QuayCraneMetric[];
  yardCranes: YardCraneMetric[];
  tosHealth: TosHealth;
  containerFlow: ContainerFlow;
  infraHealth: InfraHealth;
}
