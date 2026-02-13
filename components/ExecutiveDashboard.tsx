
import React from 'react';
import { PortData, HealthStatus, TosSubsystem } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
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
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.26 1.5 4.8 1.62 6"/><path d="M12 10V2"/></svg>
    );
    case 'tos-ym': return (
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
    );
    case 'tos-ecs': return (
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M2 5h6l4 4 4-4h6"/><circle cx="12" cy="12" r="2"/></svg>
    );
    case 'tos-gate': return (
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
    );
    case 'tos-eda': return (
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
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

      {/* Financial & Operational High-level Stats */}
      <div className="col-span-12 lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-panel p-6 rounded-xl flex items-center gap-6">
          <div className="p-4 bg-red-500/10 rounded-full text-red-500">
            <Icons.Activity />
          </div>
          <div>
            <p className="text-slate-400 text-sm">Revenue Impact Risk</p>
            <p className="text-3xl font-bold text-red-400">${data.revenueImpact.toLocaleString()}</p>
          </div>
        </div>
        <div className="glass-panel p-6 rounded-xl flex items-center gap-6">
          <div className="p-4 bg-blue-500/10 rounded-full text-blue-500">
            <Icons.Ship />
          </div>
          <div>
            <p className="text-slate-400 text-sm">Vessels in Queue</p>
            <p className="text-3xl font-bold text-blue-400">{data.vesselQueue}</p>
          </div>
        </div>
        
        {/* Trend Chart */}
        <div className="col-span-1 md:col-span-2 glass-panel p-6 rounded-xl h-64">
           <h3 className="text-sm font-semibold text-slate-400 mb-4 uppercase">Throughput vs Target (last 6 hrs)</h3>
           <ResponsiveContainer width="100%" height="100%">
             <BarChart data={[
               {time: '12:00', actual: 45, target: 50},
               {time: '13:00', actual: 48, target: 50},
               {time: '14:00', actual: 52, target: 50},
               {time: '15:00', actual: 38, target: 50},
               {time: '16:00', actual: 42, target: 50},
               {time: '17:00', actual: 46, target: 50},
             ]}>
               <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
               <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} />
               <YAxis stroke="#94a3b8" fontSize={10} />
               <Tooltip 
                 contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                 itemStyle={{ color: '#e2e8f0' }}
               />
               <Bar dataKey="actual" fill={COLORS.STABLE} radius={[4, 4, 0, 0]} />
               <Bar dataKey="target" fill="#334155" radius={[4, 4, 0, 0]} />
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
                <span className="text-slate-500 group-hover:text-slate-400 transition-colors">{subsystemIcon(sub.id)}</span>
                <span className="text-xl font-bold text-slate-100">{sub.metric}</span>
                <span className="text-[10px] text-slate-500">{sub.metricUnit}</span>
              </div>
              <p className="text-[10px] text-slate-500">{sub.metricLabel}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Critical KPIs Grid */}
      <div className="col-span-12">
        <h3 className="text-lg font-semibold text-slate-300 mb-4 border-l-4 border-blue-500 pl-3">Top Critical Metrics</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.categories.flatMap(c => c.kpis).slice(0, 8).map(kpi => (
            <KpiCard key={kpi.id} kpi={kpi} />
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
