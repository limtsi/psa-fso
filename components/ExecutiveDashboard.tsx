
import React from 'react';
import { PortData, HealthStatus, TosSubsystem, InfraNode } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, Legend } from 'recharts';
import { KpiCard } from './KpiCard';
import { Icons, COLORS } from '../constants';

const statusColor = (s: HealthStatus) =>
  s === HealthStatus.CRITICAL ? COLORS.CRITICAL
  : s === HealthStatus.WARNING ? COLORS.WARNING
  : s === HealthStatus.STABLE ? COLORS.STABLE
  : COLORS.UNKNOWN;

const statusLabel = (s: HealthStatus) =>
  s === HealthStatus.CRITICAL ? 'CRITICAL'
  : s === HealthStatus.WARNING ? 'DEGRADED'
  : 'OPERATIONAL';

const subsystemIcon = (id: string) => {
  switch (id) {
    case 'tos-vp': return (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.26 1.5 4.8 1.62 6"/><path d="M12 10V2"/></svg>
    );
    case 'tos-ym': return (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
    );
    case 'tos-ecs': return (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M2 5h6l4 4 4-4h6"/><circle cx="12" cy="12" r="2"/></svg>
    );
    case 'tos-gate': return (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
    );
    case 'tos-eda': return (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
    );
    default: return null;
  }
};

interface ExecutiveDashboardProps {
  data: PortData;
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({ data }) => {
  const healthData = [
    { name: 'Health', value: data.overallHealth },
    { name: 'Remainder', value: 100 - data.overallHealth }
  ];

  return (
    <div className="grid grid-cols-12 gap-6 h-full overflow-y-auto pb-10">
      {/* Port Health Gauge */}
      <div className="col-span-12 lg:col-span-4 glass-panel p-6 rounded-xl flex flex-col items-center justify-center text-center">
        <h3 className="text-lg font-semibold text-slate-300 mb-4">Overall Port Health</h3>
        <div className="w-full h-64 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={healthData}
                cx="50%"
                cy="100%"
                startAngle={180}
                endAngle={0}
                innerRadius={80}
                outerRadius={120}
                paddingAngle={0}
                dataKey="value"
              >
                <Cell fill={data.overallHealth > 90 ? COLORS.STABLE : data.overallHealth > 80 ? COLORS.WARNING : COLORS.CRITICAL} />
                <Cell fill="#1e293b" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-5xl font-bold">
            {data.overallHealth.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Container Flow & Operational Stats */}
      <div className="col-span-12 lg:col-span-8 grid grid-cols-4 gap-4">
        {/* Row 1: Four stat cards */}
        <div className="glass-panel p-4 rounded-xl">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Daily TEU</p>
          <p className="text-2xl font-bold text-white">{data.containerFlow.dailyTeu.toLocaleString()}</p>
          <div className="mt-1 flex items-center gap-1">
            <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, (data.containerFlow.dailyTeu / data.containerFlow.dailyTarget) * 100)}%`,
                  backgroundColor: data.containerFlow.dailyTeu >= data.containerFlow.dailyTarget * 0.9 ? COLORS.STABLE : COLORS.WARNING,
                }}
              />
            </div>
            <span className="text-[9px] text-slate-500">{Math.round((data.containerFlow.dailyTeu / data.containerFlow.dailyTarget) * 100)}%</span>
          </div>
        </div>

        <div className="glass-panel p-4 rounded-xl">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Transshipment</p>
          <p className="text-2xl font-bold text-cyan-400">{Math.round((data.containerFlow.transshipment / data.containerFlow.dailyTeu) * 100)}%</p>
          <p className="text-[10px] text-slate-500 mt-1">{data.containerFlow.transshipment.toLocaleString()} TEU</p>
        </div>

        <div className="glass-panel p-4 rounded-xl">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Avg Dwell Time</p>
          <p className="text-2xl font-bold" style={{ color: data.containerFlow.avgDwellTime <= data.containerFlow.dwellTimeTarget ? COLORS.STABLE : COLORS.WARNING }}>
            {data.containerFlow.avgDwellTime}h
          </p>
          <p className="text-[10px] text-slate-500 mt-1">Target: {data.containerFlow.dwellTimeTarget}h</p>
        </div>

        <div className="glass-panel p-4 rounded-xl">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Revenue Risk</p>
          <p className="text-2xl font-bold text-red-400">${Math.round(data.revenueImpact / 1000)}k</p>
          <p className="text-[10px] text-slate-500 mt-1">{data.vesselQueue} vessels queued</p>
        </div>

        {/* Row 2: Import/Export/Transshipment split + Hourly throughput chart */}
        <div className="glass-panel p-4 rounded-xl flex flex-col justify-center">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-3">Container Split</p>
          {[
            { label: 'Transshipment', value: data.containerFlow.transshipment, color: '#06b6d4' },
            { label: 'Import', value: data.containerFlow.import, color: '#3b82f6' },
            { label: 'Export', value: data.containerFlow.export, color: '#8b5cf6' },
          ].map(item => (
            <div key={item.label} className="mb-2 last:mb-0">
              <div className="flex justify-between text-[10px] mb-0.5">
                <span className="text-slate-400">{item.label}</span>
                <span className="text-slate-300 font-mono">{item.value.toLocaleString()}</span>
              </div>
              <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(item.value / data.containerFlow.dailyTeu) * 100}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Hourly Throughput Chart (dynamic) */}
        <div className="col-span-3 glass-panel p-4 rounded-xl" style={{ minHeight: '160px' }}>
          <h3 className="text-[10px] font-semibold text-slate-500 mb-2 uppercase tracking-wider">Hourly TEU Throughput</h3>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={data.containerFlow.hourlyThroughput} barCategoryGap="20%">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="time" stroke="#94a3b8" fontSize={9} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', fontSize: '11px' }}
                itemStyle={{ color: '#e2e8f0' }}
              />
              <ReferenceLine y={5000} stroke={COLORS.WARNING} strokeDasharray="4 4" strokeWidth={1} label={{ value: 'Target', position: 'right', fill: '#f59e0b', fontSize: 9 }} />
              <Bar dataKey="actual" fill="#06b6d4" radius={[3, 3, 0, 0]} name="Actual TEU" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* TOS Health Panel */}
      <div className="col-span-12 glass-panel rounded-xl">
        <div className="bg-slate-800/50 p-4 border-b border-slate-700 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/10 text-cyan-400 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
            </div>
            <div>
              <h3 className="font-semibold text-slate-200 text-sm">Terminal Operating System (GTOS)</h3>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">Core orchestration platform — Event-Driven Architecture</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">Uptime</p>
              <p className="text-sm font-mono font-bold text-slate-200">{data.tosHealth.uptime}%</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">Events / sec</p>
              <p className="text-sm font-mono font-bold text-slate-200">{Number(data.tosHealth.eventsPerSec).toLocaleString()}</p>
            </div>
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full border"
              style={{
                color: statusColor(data.tosHealth.overallStatus),
                borderColor: statusColor(data.tosHealth.overallStatus) + '40',
                backgroundColor: statusColor(data.tosHealth.overallStatus) + '15',
              }}
            >
              {statusLabel(data.tosHealth.overallStatus)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-5 divide-x divide-slate-700/50">
          {data.tosHealth.subsystems.map((sub: TosSubsystem) => (
            <div key={sub.id} className="p-4 hover:bg-slate-800/30 transition-colors group">
              <div className="flex items-center gap-2 mb-3">
                <div
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{
                    backgroundColor: statusColor(sub.status),
                    boxShadow: `0 0 8px ${statusColor(sub.status)}80`,
                  }}
                />
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider truncate">{sub.name}</span>
              </div>
              <div className="flex items-center gap-2 mb-1">
                <span style={{ color: statusColor(sub.status) }} className="transition-colors">{subsystemIcon(sub.id)}</span>
                <span className="text-xl font-bold text-slate-100">{sub.metric}</span>
                <span className="text-[10px] text-slate-500">{sub.metricUnit}</span>
              </div>
              <p className="text-[10px] text-slate-500">{sub.metricLabel}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Equipment Fleet Summary */}
      {(() => {
        const stsOp = data.quayCranes.filter(c => c.status !== HealthStatus.CRITICAL).length;
        const stsTotal = data.quayCranes.length;
        const stsAvgGmph = +(data.quayCranes.reduce((s, c) => s + c.gmph, 0) / stsTotal).toFixed(1);
        const armgOp = data.yardCranes.filter(c => c.status !== HealthStatus.CRITICAL).length;
        const armgTotal = data.yardCranes.length;
        const agvActive = data.agvFleet.inMission;
        const agvTotal = data.agvFleet.total;
        const agvBatt = data.agvFleet.avgBattery.toFixed(0);

        const fleetItems = [
          {
            label: 'STS Cranes',
            operational: stsOp,
            total: stsTotal,
            detail: `Avg ${stsAvgGmph} GMPH`,
            color: stsOp >= stsTotal * 0.85 ? COLORS.STABLE : stsOp >= stsTotal * 0.7 ? COLORS.WARNING : COLORS.CRITICAL,
            icon: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M5 21V3l16 2"/><path d="M8 21v-4"/><path d="M12 21v-7"/><path d="M16 21v-11"/></svg>,
          },
          {
            label: 'ARMG Cranes',
            operational: armgOp,
            total: armgTotal,
            detail: `Yard automation`,
            color: armgOp >= armgTotal * 0.85 ? COLORS.STABLE : armgOp >= armgTotal * 0.7 ? COLORS.WARNING : COLORS.CRITICAL,
            icon: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>,
          },
          {
            label: 'AGV Fleet',
            operational: agvActive,
            total: agvTotal,
            detail: `Avg SOC ${agvBatt}%`,
            color: agvActive >= agvTotal * 0.7 ? COLORS.STABLE : agvActive >= agvTotal * 0.5 ? COLORS.WARNING : COLORS.CRITICAL,
            icon: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>,
          },
          {
            label: 'Charging',
            operational: data.agvFleet.charging,
            total: agvTotal,
            detail: `${agvTotal - agvActive - data.agvFleet.charging} idle`,
            color: '#3b82f6',
            icon: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>,
          },
        ];

        return (
          <div className="col-span-12 grid grid-cols-4 gap-4">
            {fleetItems.map(item => (
              <div key={item.label} className="glass-panel p-4 rounded-xl flex items-center gap-3">
                <div className="p-2 rounded-lg" style={{ backgroundColor: item.color + '15', color: item.color }}>
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{item.label}</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-lg font-bold text-slate-100">{item.operational}</span>
                    <span className="text-[10px] text-slate-500">/ {item.total}</span>
                  </div>
                  <p className="text-[10px] text-slate-500">{item.detail}</p>
                </div>
                <div className="w-14 h-14 relative flex-shrink-0">
                  <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                    <circle cx="18" cy="18" r="15" fill="none" stroke="#334155" strokeWidth="2.5" />
                    <circle
                      cx="18" cy="18" r="15" fill="none"
                      stroke={item.color}
                      strokeWidth="2.5"
                      strokeDasharray={`${(item.operational / item.total) * 94.2} 94.2`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-300">
                    {Math.round((item.operational / item.total) * 100)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      {/* Digital Infrastructure Health */}
      <div className="col-span-12 glass-panel rounded-xl">
        <div className="bg-slate-800/50 px-4 py-3 border-b border-slate-700 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-violet-500/10 text-violet-400 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
            </div>
            <div>
              <h3 className="font-semibold text-slate-200 text-sm">Digital Infrastructure</h3>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">Cisco Network &bull; 5G &bull; Wired/Wireless &bull; Edge Compute &bull; SCADA/PLC</p>
            </div>
          </div>
          <span
            className="text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full border"
            style={{
              color: statusColor(data.infraHealth.overallStatus),
              borderColor: statusColor(data.infraHealth.overallStatus) + '40',
              backgroundColor: statusColor(data.infraHealth.overallStatus) + '15',
            }}
          >
            {statusLabel(data.infraHealth.overallStatus)}
          </span>
        </div>
        <div className="grid grid-cols-6 divide-x divide-slate-700/50">
          {data.infraHealth.nodes.map((node: InfraNode) => (
            <div key={node.id} className="p-4 hover:bg-slate-800/30 transition-colors">
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{
                    backgroundColor: statusColor(node.status),
                    boxShadow: `0 0 8px ${statusColor(node.status)}80`,
                  }}
                />
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">{node.name}</span>
              </div>
              <div className="flex items-baseline gap-1.5 mb-0.5">
                <span className="text-lg font-bold text-slate-100">{node.metric}</span>
                <span className="text-[9px] text-slate-500">{node.metricUnit}</span>
              </div>
              <p className="text-[10px] text-slate-500">{node.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* KPIs Grouped by Domain */}
      <div className="col-span-12">
        <h3 className="text-lg font-semibold text-slate-300 mb-4 border-l-4 border-blue-500 pl-3">Service KPIs</h3>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {data.categories.map(cat => (
            <div key={cat.id}>
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: cat.health >= 90 ? COLORS.STABLE : cat.health >= 80 ? COLORS.WARNING : COLORS.CRITICAL,
                    boxShadow: `0 0 6px ${cat.health >= 90 ? COLORS.STABLE : cat.health >= 80 ? COLORS.WARNING : COLORS.CRITICAL}80`,
                  }}
                />
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{cat.name}</span>
                <span className="text-[10px] text-slate-600 ml-auto font-mono">{cat.health}%</span>
              </div>
              <div className="flex flex-col gap-2">
                {cat.kpis.map(kpi => (
                  <KpiCard key={kpi.id} kpi={kpi} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Alerts */}
      <div className="col-span-12 glass-panel rounded-xl">
        <div className="bg-slate-800/50 p-4 border-b border-slate-700 flex justify-between items-center rounded-t-xl">
            <h3 className="font-semibold text-slate-300">Active High-Severity Alerts</h3>
            <span className="text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded border border-red-500/30">Total: {data.activeAlerts.length}</span>
        </div>
        <div className="p-2">
            {data.activeAlerts.map(alert => (
                <div key={alert.id} className="p-3 border-b border-slate-800 last:border-0 flex items-center justify-between hover:bg-slate-800/30 transition-colors">
                    <div className="flex items-center gap-4">
                        <div className={`p-2 rounded ${alert.severity === 'high' ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-500'}`}>
                            <Icons.Alert />
                        </div>
                        <div>
                            <p className="text-sm font-medium">{alert.message}</p>
                            <p className="text-xs text-slate-500">{alert.category} • {alert.timestamp}</p>
                        </div>
                    </div>
                    <button className="text-xs text-blue-400 hover:text-blue-300 uppercase font-semibold">Acknowledge</button>
                </div>
            ))}
        </div>
      </div>
    </div>
  );
};
