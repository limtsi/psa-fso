
import React from 'react';
import { PortData, HealthStatus, TosSubsystem, InfraNode } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from 'recharts';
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

const hrFormatter = (t: string) => {
  const h = parseInt(t.split(':')[0], 10);
  return h === 0 ? '0hr' : `${h}hrs`;
};

const chartTooltipStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', fontSize: '11px' };
const chartItemStyle = { color: '#e2e8f0' };

const fmtRevenue = (v: number) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : `$${Math.round(v / 1000)}k`;

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({ data }) => {
  const healthData = [
    { name: 'Health', value: data.overallHealth },
    { name: 'Remainder', value: 100 - data.overallHealth }
  ];
  const healthColor = data.overallHealth > 90 ? COLORS.STABLE : data.overallHealth > 80 ? COLORS.WARNING : COLORS.CRITICAL;
  const dwellColor = data.containerFlow.avgDwellTime <= data.containerFlow.dwellTimeTarget ? COLORS.STABLE : COLORS.WARNING;

  return (
    <div className="grid grid-cols-12 gap-6 h-full overflow-y-auto pb-10">
      {/* Port Health Gauge */}
      <div className="col-span-12 lg:col-span-4 glass-panel p-6 rounded-xl flex flex-col items-center text-center">
        <div className="flex items-center gap-2 mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66"/><path d="m18 15-2-2"/><path d="m15 18-2-2"/></svg>
          <h3 className="text-[10px] font-black text-white uppercase tracking-widest">Overall Port Health</h3>
        </div>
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

        {/* 24-Hour Health Trend */}
        <div className="w-full mt-4">
          <div className="w-full h-[100px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.healthHistory} margin={{ left: -10, right: 5, top: 5, bottom: 0 }}>
                <defs>
                  <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={healthColor} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={healthColor} stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis
                  dataKey="time"
                  stroke="#94a3b8"
                  fontSize={9}
                  tickLine={false}
                  interval={5}
                  tickFormatter={hrFormatter}
                />
                <YAxis
                  domain={[60, 100]}
                  stroke="#94a3b8"
                  fontSize={9}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  itemStyle={chartItemStyle}
                  formatter={(value: number) => [`${value}%`, 'Health']}
                  labelFormatter={(label: string) => `Time: ${hrFormatter(label)}`}
                />
                <ReferenceLine y={90} stroke={COLORS.STABLE} strokeDasharray="4 4" strokeWidth={1} />
                <ReferenceLine y={80} stroke={COLORS.WARNING} strokeDasharray="4 4" strokeWidth={1} />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={healthColor}
                  fill="url(#healthGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-2">24-Hour Trend</p>
        </div>
      </div>

      {/* Container Flow & Operational Stats */}
      <div className="col-span-12 lg:col-span-8 grid grid-cols-2 gap-4">
        {/* Daily TEU */}
        <div className="glass-panel p-4 rounded-xl flex flex-col">
          <div className="flex items-center gap-1.5 mb-1">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Daily TEU</p>
          </div>
          <p className="text-2xl font-bold text-white">{data.containerFlow.dailyTeu.toLocaleString()}</p>
          <div className="mt-1 mb-3 flex items-center gap-1">
            <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, (data.containerFlow.dailyTeu / data.containerFlow.dailyTarget) * 100)}%`, backgroundColor: data.containerFlow.dailyTeu >= data.containerFlow.dailyTarget * 0.9 ? COLORS.STABLE : COLORS.WARNING }} />
            </div>
            <span className="text-[9px] text-slate-500">{Math.round((data.containerFlow.dailyTeu / data.containerFlow.dailyTarget) * 100)}%</span>
          </div>
          <div className="flex-1 min-h-[80px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.containerFlow.teuHistory.filter((_, i) => i % 3 === 0)} margin={{ left: -5, right: 5, top: 5, bottom: 0 }} barCategoryGap="20%">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={9} tickLine={false} tickFormatter={hrFormatter} />
                <YAxis domain={[10, 25]} stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v}k`} />
                <Tooltip contentStyle={chartTooltipStyle} itemStyle={chartItemStyle} formatter={(v: number) => [`${v}k TEU`, 'Volume']} labelFormatter={(l: string) => `Time: ${hrFormatter(l)}`} />
                <ReferenceLine y={21} stroke={COLORS.WARNING} strokeDasharray="4 4" strokeWidth={1} />
                <Bar dataKey="value" fill="#06b6d4" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Transshipment */}
        <div className="glass-panel p-4 rounded-xl flex flex-col">
          <div className="flex items-center gap-1.5 mb-1">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Transshipment</p>
          </div>
          <p className="text-2xl font-bold text-cyan-400">{Math.round((data.containerFlow.transshipment / data.containerFlow.dailyTeu) * 100)}%</p>
          <p className="text-[10px] text-slate-500 mt-1 mb-3">{data.containerFlow.transshipment.toLocaleString()} TEU</p>
          <div className="flex-1 min-h-[80px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.containerFlow.transshipHistory} margin={{ left: -5, right: 5, top: 5, bottom: 0 }}>
                <defs>
                  <linearGradient id="transGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={9} tickLine={false} interval={5} tickFormatter={hrFormatter} />
                <YAxis domain={[70, 100]} stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v}%`} />
                <Tooltip contentStyle={chartTooltipStyle} itemStyle={chartItemStyle} formatter={(v: number) => [`${v}%`, 'Transship']} labelFormatter={(l: string) => `Time: ${hrFormatter(l)}`} />
                <Area type="monotone" dataKey="value" stroke="#06b6d4" fill="url(#transGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Avg Dwell Time */}
        <div className="glass-panel p-4 rounded-xl flex flex-col">
          <div className="flex items-center gap-1.5 mb-1">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={dwellColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Avg Dwell Time</p>
          </div>
          <p className="text-2xl font-bold" style={{ color: dwellColor }}>{data.containerFlow.avgDwellTime}d</p>
          <p className="text-[10px] text-slate-500 mt-1 mb-3">Target: {data.containerFlow.dwellTimeTarget} days</p>
          <div className="flex-1 min-h-[80px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.containerFlow.dwellHistory} margin={{ left: -5, right: 5, top: 5, bottom: 0 }}>
                <defs>
                  <linearGradient id="dwellGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={dwellColor} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={dwellColor} stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={9} tickLine={false} interval={5} tickFormatter={hrFormatter} />
                <YAxis domain={[1, 5]} stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v}d`} />
                <Tooltip contentStyle={chartTooltipStyle} itemStyle={chartItemStyle} formatter={(v: number) => [`${v} days`, 'Dwell']} labelFormatter={(l: string) => `Time: ${hrFormatter(l)}`} />
                <ReferenceLine y={data.containerFlow.dwellTimeTarget} stroke={COLORS.WARNING} strokeDasharray="4 4" strokeWidth={1} />
                <Area type="monotone" dataKey="value" stroke={dwellColor} fill="url(#dwellGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Risk */}
        <div className="glass-panel p-4 rounded-xl flex flex-col">
          <div className="flex items-center gap-1.5 mb-1">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Revenue Risk</p>
          </div>
          <p className="text-2xl font-bold text-red-400">{fmtRevenue(data.revenueImpact)}</p>
          <p className="text-[10px] text-slate-500 mt-1 mb-3">{data.vesselQueue} vessels queued</p>
          <div className="flex-1 min-h-[80px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueHistory} margin={{ left: -5, right: 5, top: 5, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f87171" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#f87171" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={9} tickLine={false} interval={5} tickFormatter={hrFormatter} />
                <YAxis domain={[200, 3000]} stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} tickFormatter={(v: number) => v >= 1000 ? `$${(v/1000).toFixed(1)}M` : `$${v}k`} />
                <Tooltip contentStyle={chartTooltipStyle} itemStyle={chartItemStyle} formatter={(v: number) => [v >= 1000 ? `$${(v/1000).toFixed(1)}M` : `$${v}k`, 'Risk']} labelFormatter={(l: string) => `Time: ${hrFormatter(l)}`} />
                <Area type="monotone" dataKey="value" stroke="#f87171" fill="url(#revGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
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
              <h3 className="text-[10px] font-black text-white uppercase tracking-widest">Terminal Operating System (GTOS)</h3>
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
        const armgAvgMph = armgTotal > 0 ? +(data.yardCranes.reduce((s, c) => s + c.movesPerHour, 0) / armgTotal).toFixed(1) : 0;
        const agvActive = data.agvFleet.inMission;
        const agvTotal = data.agvFleet.total;
        const agvBatt = data.agvFleet.avgBattery.toFixed(0);

        const stsStatus = stsOp >= stsTotal * 0.85 ? HealthStatus.STABLE : stsOp >= stsTotal * 0.7 ? HealthStatus.WARNING : HealthStatus.CRITICAL;
        const armgStatus = armgOp >= armgTotal * 0.85 ? HealthStatus.STABLE : armgOp >= armgTotal * 0.7 ? HealthStatus.WARNING : HealthStatus.CRITICAL;
        const agvStatus = agvActive >= agvTotal * 0.7 ? HealthStatus.STABLE : agvActive >= agvTotal * 0.5 ? HealthStatus.WARNING : HealthStatus.CRITICAL;
        const fleetStatus = [stsStatus, armgStatus, agvStatus].includes(HealthStatus.CRITICAL)
          ? HealthStatus.CRITICAL
          : [stsStatus, armgStatus, agvStatus].includes(HealthStatus.WARNING)
            ? HealthStatus.WARNING
            : HealthStatus.STABLE;
        const fleetReadiness = Math.round(((stsOp / stsTotal) + (armgOp / armgTotal) + (agvActive / agvTotal)) / 3 * 100);
        const fleetStatusLabel = fleetStatus === HealthStatus.CRITICAL ? 'CRITICAL' : fleetStatus === HealthStatus.WARNING ? 'DEGRADED' : 'NOMINAL';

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
            detail: `Avg ${armgAvgMph} MPH`,
            color: armgOp >= armgTotal * 0.85 ? COLORS.STABLE : armgOp >= armgTotal * 0.7 ? COLORS.WARNING : COLORS.CRITICAL,
            icon: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>,
          },
          {
            label: 'AGV Fleet',
            operational: agvActive,
            total: agvTotal,
            detail: `Avg SOC ${agvBatt}%`,
            detailNode: (
              <div className="mt-0.5">
                <p className="text-[9px] text-slate-500 mb-1">SOC — Avg {agvBatt}%</p>
                <div className="flex h-1.5 rounded-full overflow-hidden w-full gap-px">
                  <div className="bg-green-500 h-full rounded-l-full" style={{ width: `${(data.agvFleet.socDistribution.high / agvTotal) * 100}%` }} />
                  <div className="bg-cyan-400 h-full" style={{ width: `${(data.agvFleet.socDistribution.mid / agvTotal) * 100}%` }} />
                  <div className="bg-amber-400 h-full" style={{ width: `${(data.agvFleet.socDistribution.low / agvTotal) * 100}%` }} />
                  <div className="bg-red-500 h-full rounded-r-full" style={{ width: `${(data.agvFleet.socDistribution.critical / agvTotal) * 100}%` }} />
                </div>
                <div className="flex gap-2 mt-0.5 text-[7px]">
                  <span className="text-green-400">{data.agvFleet.socDistribution.high} &gt;80%</span>
                  {data.agvFleet.socDistribution.critical > 0 && <span className="text-red-400">{data.agvFleet.socDistribution.critical} crit</span>}
                </div>
              </div>
            ),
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
          <div className="col-span-12 glass-panel rounded-xl">
            <div className="bg-slate-800/50 p-4 border-b border-slate-700 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-400/10 text-slate-400 rounded-lg">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
                </div>
                <div>
                  <h3 className="text-[10px] font-black text-white uppercase tracking-widest">Equipment Fleet Summary</h3>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">STS cranes · ARMG cranes · AGV fleet · Charging stations</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">Readiness</p>
                  <p className="text-sm font-mono font-bold text-slate-200">{fleetReadiness}%</p>
                </div>
                <span
                  className="text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full border"
                  style={{
                    color: statusColor(fleetStatus),
                    borderColor: statusColor(fleetStatus) + '40',
                    backgroundColor: statusColor(fleetStatus) + '15',
                  }}
                >
                  {fleetStatusLabel}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-4 p-4">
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
                  {item.detailNode ?? <p className="text-[10px] text-slate-500">{item.detail}</p>}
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
              <h3 className="text-[10px] font-black text-white uppercase tracking-widest">Digital Infrastructure</h3>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">Cisco Network &bull; 5G &bull; Wired/Wireless &bull; Edge Compute &bull; SCADA/PLC</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">Domains Up</p>
              <p className="text-sm font-mono font-bold text-slate-200">
                {data.infraHealth.nodes.filter((n: InfraNode) => n.status !== HealthStatus.CRITICAL).length} / {data.infraHealth.nodes.length}
              </p>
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
      {(() => {
        const avgKpiHealth = Math.round(data.categories.reduce((s, c) => s + c.health, 0) / data.categories.length);
        const worstCatHealth = Math.min(...data.categories.map(c => c.health));
        const kpiStatus = worstCatHealth >= 90 ? HealthStatus.STABLE : worstCatHealth >= 80 ? HealthStatus.WARNING : HealthStatus.CRITICAL;
        const kpiStatusLabel = kpiStatus === HealthStatus.CRITICAL ? 'CRITICAL' : kpiStatus === HealthStatus.WARNING ? 'AT RISK' : 'ON TARGET';
        return (
          <div className="col-span-12 glass-panel rounded-xl">
            <div className="bg-slate-800/50 p-4 border-b border-slate-700 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                </div>
                <div>
                  <h3 className="text-[10px] font-black text-white uppercase tracking-widest">Service KPIs</h3>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">Port-wide operational metrics by domain</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">Avg Health</p>
                  <p className="text-sm font-mono font-bold text-slate-200">{avgKpiHealth}%</p>
                </div>
                <span
                  className="text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full border"
                  style={{
                    color: statusColor(kpiStatus),
                    borderColor: statusColor(kpiStatus) + '40',
                    backgroundColor: statusColor(kpiStatus) + '15',
                  }}
                >
                  {kpiStatusLabel}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 p-4">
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
        );
      })()}
    </div>
  );
};
