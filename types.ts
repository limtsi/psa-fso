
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
  socDistribution: { high: number; mid: number; low: number; critical: number }; // counts by SOC bucket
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

export enum AlertSeverity {
  CRITICAL = 'critical',
  WARNING = 'warning',
  INFO = 'info'
}

export interface Alert {
  id: string;
  timestamp: string;          // ISO 8601 timestamp for precise tracking
  category: string;
  message: string;
  severity: AlertSeverity;
  status: 'active' | 'acknowledged' | 'dismissed';
  acknowledgedAt?: Date;      // When alert was acknowledged
  acknowledgedBy?: string;    // Operator ID/name
  dismissedAt?: Date;         // For warning alerts that can be dismissed
  autoEscalateAt?: Date;      // When alert should escalate if unacknowledged
  relatedEquipment?: string;  // e.g. "STS-231", "AGV-042"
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
  avgDwellTime: number;       // days
  dwellTimeTarget: number;    // days
  hourlyThroughput: { time: string; actual: number; target: number }[];
  teuHistory: { time: string; value: number }[];         // 24-point hourly TEU in thousands
  transshipHistory: { time: string; value: number }[];   // 24-point transshipment %
  dwellHistory: { time: string; value: number }[];       // 24-point avg dwell time in days
}

export interface OperationalEvent {
  id: string;
  timestamp: string;          // HH:MM:SS
  severity: 'critical' | 'warning' | 'info';
  source: string;             // e.g. "STS-231", "AGV-012", "5G Network"
  message: string;
}

export interface BerthSlot {
  berthId: string;           // e.g. "B21" = Finger 2, Berth 1
  finger: number;
  position: number;          // 1-4 (maps to yard block)
  vesselName: string | null; // null if berth is empty
  vesselLength: number;      // metres
  vesselCapacity: number | null;  // TEU capacity of the vessel
  status: 'occupied' | 'arriving' | 'departing' | 'vacant';
  eta: string;               // HH:MM
  etd: string;               // HH:MM
  cargoTotal: number;        // total moves planned
  cargoCompleted: number;    // moves completed
  cargoProgress: number;     // 0-100%
}

export interface ServiceNodeKpi {
  name: string;
  value: string;
  status: HealthStatus;
}

export interface ServiceNode {
  id: string;
  label: string;
  tier: 1 | 2 | 3 | 4;          // 1=Business, 2=Ops Domain, 3=TOS Subsystem, 4=Infra
  category: string;
  status: HealthStatus;
  healthScore: number;            // 0–100 (100 = fully healthy)
  kpis: ServiceNodeKpi[];
  relatedAlerts: string[];        // Alert IDs from PortData.activeAlerts
}

export interface ServiceEdge {
  id: string;
  source: string;                 // source depends on target
  target: string;
  status: HealthStatus;           // worst of source/target status
}

export interface ServiceTreeData {
  nodes: ServiceNode[];
  edges: ServiceEdge[];
}

export interface PortData {
  overallHealth: number;
  healthHistory: { time: string; value: number }[];
  revenueHistory: { time: string; value: number }[];    // 24-point revenue risk in $k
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
  berths: BerthSlot[];
  operationalEvents: OperationalEvent[];
  serviceTree: ServiceTreeData;
}
