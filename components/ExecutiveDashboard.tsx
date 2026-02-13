
import React from 'react';
import { PortData, HealthStatus } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { KpiCard } from './KpiCard';
import { Icons, COLORS } from '../constants';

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
      <div className="col-span-12 glass-panel rounded-xl overflow-hidden">
        <div className="bg-slate-800/50 p-4 border-b border-slate-700 flex justify-between items-center">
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
