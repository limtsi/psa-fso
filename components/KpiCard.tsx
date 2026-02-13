
import React from 'react';
import { KpiMetric, HealthStatus } from '../types';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { COLORS } from '../constants';

interface KpiCardProps {
  kpi: KpiMetric;
}

export const KpiCard: React.FC<KpiCardProps> = ({ kpi }) => {
  const getStatusColor = (status: HealthStatus) => {
    switch (status) {
      case HealthStatus.CRITICAL: return COLORS.CRITICAL;
      case HealthStatus.WARNING: return COLORS.WARNING;
      case HealthStatus.STABLE: return COLORS.STABLE;
      default: return COLORS.UNKNOWN;
    }
  };

  const chartData = kpi.history.map((val, i) => ({ val, i }));

  return (
    <div className="glass-panel p-4 rounded-lg flex flex-col h-32 relative overflow-hidden group hover:border-blue-500/50 transition-colors">
      <div className="flex justify-between items-start z-10">
        <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider">{kpi.name}</span>
        <div 
          className="w-2 h-2 rounded-full shadow-[0_0_8px_rgba(0,0,0,0.5)]" 
          style={{ backgroundColor: getStatusColor(kpi.status), boxShadow: `0 0 10px ${getStatusColor(kpi.status)}` }}
        />
      </div>
      
      <div className="mt-auto flex items-baseline gap-1 z-10">
        <span className="text-2xl font-bold">{kpi.value.toFixed(1)}</span>
        <span className="text-xs text-slate-500">{kpi.unit}</span>
      </div>

      <div className="absolute inset-0 opacity-20 pointer-events-none translate-y-8 group-hover:translate-y-4 transition-transform">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <Area 
              type="monotone" 
              dataKey="val" 
              stroke={getStatusColor(kpi.status)} 
              fill={getStatusColor(kpi.status)} 
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
