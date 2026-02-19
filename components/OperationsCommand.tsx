
import React, { useState, useEffect, useRef } from 'react';
import { PortData, HealthStatus, YardCraneMetric, BerthSlot, OperationalEvent } from '../types';
import { Icons, COLORS } from '../constants';

// ── Deterministic per-finger operational insight ─────────────────────────────
// Analyses live data and returns a single priority-action sentence.
// Avoids Ollama to prevent queue congestion from the 3 App-level briefings.
const generateFingerInsight = (data: PortData, fingerNum: string): string => {
  const cranes    = data.quayCranes.filter(qc => qc.id.startsWith(`STS-${fingerNum}`));
  const berths    = data.berths.filter(b => b.finger === Number(fingerNum));
  const critical  = cranes.filter(c => c.status === HealthStatus.CRITICAL);
  const warning   = cranes.filter(c => c.status === HealthStatus.WARNING);
  const activeCranes = cranes.filter(c => c.gmph > 0);
  const avgGmph   = activeCranes.length
    ? activeCranes.reduce((s, c) => s + c.gmph, 0) / activeCranes.length
    : 0;
  const occupied  = berths.filter(b => b.status === 'occupied');
  const agvUtil   = data.agvFleet.inMission / Math.max(1, data.agvFleet.total);

  if (critical.length > 0) {
    return `${critical.map(c => c.id).join(' & ')} offline — dispatch maintenance immediately and redistribute load across remaining STS cranes.`;
  }
  if (warning.length > 0 && avgGmph < 25) {
    return `${warning.length} STS crane(s) underperforming at ${avgGmph.toFixed(0)} GMPH vs 30 target — inspect drive systems and optimise vessel bay plan.`;
  }
  if (avgGmph > 0 && avgGmph < 25) {
    return `Avg GMPH at ${avgGmph.toFixed(0)} below 30 target — review container sequencing and crane cycle time to recover throughput.`;
  }
  if (data.agvFleet.avgBattery < 35) {
    return `AGV fleet SOC at ${data.agvFleet.avgBattery.toFixed(0)}% — redirect 30% of units to charging stations before next vessel cycle.`;
  }
  if (agvUtil > 0.88) {
    return `AGV utilisation at ${Math.round(agvUtil * 100)}% — dispatch reserve units now to prevent yard block congestion at peak throughput.`;
  }
  if (occupied.length === 0) {
    return `All berths vacant on Finger ${fingerNum} — pre-position STS cranes and prime AGV fleet for next inbound vessel.`;
  }
  const avgProgress = occupied.length
    ? Math.round(occupied.reduce((s, b) => s + b.cargoProgress, 0) / occupied.length)
    : 0;
  return `Finger ${fingerNum} nominal — ${occupied.length} vessel(s) in operation at ${avgGmph.toFixed(0)} avg GMPH, cargo ${avgProgress}% complete.`;
};

// ── AGV State-Machine Animation ─────────────────────────────────────────────
// Block target positions as % of corridor width (Block 1 = entrance, Block 4 = far end)
const BLOCK_LEFT_PCT = [22, 42, 62, 82];

interface AGVUnitProps {
  agvId: string;
  inLaneY: number;    // top px while inbound (blue lane)
  outLaneY: number;   // top px while outbound (amber lane)
  inColor: string;
  outColor: string;
  initialDelay: number;
  activeBlockIndices: number[];  // 0-based indices of blocks with active vessels
}

const AGVUnit: React.FC<AGVUnitProps> = ({ agvId, inLaneY, outLaneY, inColor, outColor, initialDelay, activeBlockIndices }) => {
  const [leftPct, setLeftPct]         = useState<number>(-8);
  const [topPx, setTopPx]             = useState<number>(inLaneY);
  const [bgColor, setBgColor]         = useState<string>(inColor);
  const [isDwelling, setIsDwelling]   = useState<boolean>(false);
  const [leftTransMs, setLeftTransMs] = useState<number>(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const run = () => {
      timers.current = []; // all previous cycle timers have already fired

      const destIdx  = activeBlockIndices[Math.floor(Math.random() * activeBlockIndices.length)];
      const destLeft = BLOCK_LEFT_PCT[destIdx];
      const travelMs = Math.round((destLeft + 8) * 65); // ~65 ms per % of corridor
      const returnMs = Math.round(travelMs * 0.75);
      const dwellMs  = 1200 + Math.random() * 2400;
      const idleMs   = 500  + Math.random() * 1500;

      const add = (fn: () => void, ms: number) => {
        const t = setTimeout(fn, ms);
        timers.current.push(t);
      };

      // Reset to entrance — off-screen left, no transition (overflow-hidden clips it)
      setLeftTransMs(0);
      setLeftPct(-8);
      setTopPx(inLaneY);
      setBgColor(inColor);
      setIsDwelling(false);

      // INBOUND: travel from entrance to destination block
      add(() => {
        setLeftTransMs(travelMs);
        setLeftPct(destLeft);
        // DWELL: AGV arrived — load / unload containers
        add(() => {
          setIsDwelling(true);
          // OUTBOUND: switch to return lane and travel back to entrance
          add(() => {
            setIsDwelling(false);
            setTopPx(outLaneY);
            setBgColor(outColor);
            add(() => {
              setLeftTransMs(returnMs);
              setLeftPct(-8);
              // IDLE: off-screen — wait then start next mission
              add(run, returnMs + idleMs);
            }, 80);
          }, dwellMs);
        }, travelMs + 60);
      }, 80);
    };

    const t = setTimeout(run, initialDelay);
    timers.current.push(t);
    return () => { timers.current.forEach(clearTimeout); timers.current = []; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className="absolute"
      style={{
        top: `${topPx}px`,
        left: `${leftPct}%`,
        transition: `left ${leftTransMs}ms linear, top 0.3s ease`,
        zIndex: 5,
      }}
    >
      <div
        className="w-10 h-5 rounded flex items-center justify-center shadow-lg relative"
        style={{
          backgroundColor: bgColor,
          boxShadow: `0 0 8px ${bgColor}80`,
          transition: 'background-color 0.3s ease, box-shadow 0.3s ease',
        }}
      >
        <span className="text-[6px] font-bold text-white">{agvId}</span>
        {isDwelling && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 animate-bounce text-[8px]">⬆</div>
        )}
      </div>
    </div>
  );
};

interface OperationsCommandProps {
  data: PortData;
}

export const OperationsCommand: React.FC<OperationsCommandProps> = ({ data }) => {
  const terminals = ['Tuas Finger 1', 'Tuas Finger 2', 'Tuas Finger 3', 'Tuas Finger 4'];
  const [selectedTerminal, setSelectedTerminal] = useState(terminals[0]);
  const fingerNum = selectedTerminal.slice(-1);
  const isOperational = fingerNum === '2' || fingerNum === '3';
  const fingerInsight = isOperational ? generateFingerInsight(data, fingerNum) : '';

  // Filter cranes for the selected finger
  const fingerQuayCranes = data.quayCranes.filter(qc => qc.id.startsWith(`STS-${fingerNum}`));
  const fingerYardCranes = data.yardCranes.filter(yc => yc.blockId.startsWith(`T${fingerNum}`));
  const fingerBerths = data.berths.filter(b => b.finger === Number(fingerNum));

  // Derive 5G signal from real infraHealth data instead of Math.random()
  const fiveGNode = data.infraHealth.nodes.find(n => n.id === 'infra-5g');
  const fiveGStatus = fiveGNode?.status ?? HealthStatus.STABLE;
  const fiveGBars = fiveGStatus === HealthStatus.CRITICAL ? 1 : fiveGStatus === HealthStatus.WARNING ? 2 : 4;
  const fiveGColor = fiveGStatus === HealthStatus.CRITICAL ? '#ef4444' : fiveGStatus === HealthStatus.WARNING ? '#f59e0b' : '#22c55e';
  const fiveGLatency = fiveGNode?.metric ?? 8;

  // Build set of alerted equipment IDs from active alerts for glass table linkage
  const alertedEquipment = new Set<string>(
    data.activeAlerts
      .filter(a => a.status === 'active' && a.relatedEquipment)
      .map(a => a.relatedEquipment!)
  );
  const hasAgvAlert = data.activeAlerts.some(
    a => a.status === 'active' && a.relatedEquipment?.startsWith('AGV-')
  );

  // Derived KPI values for the operational strip
  const teuPct = Math.round((data.containerFlow.dailyTeu / data.containerFlow.dailyTarget) * 100);
  const teuColor = teuPct >= 90 ? '#22c55e' : teuPct >= 75 ? '#f59e0b' : '#ef4444';
  const healthColor = data.overallHealth > 90 ? '#22c55e' : data.overallHealth > 80 ? '#f59e0b' : '#ef4444';
  const fmtRevenue = (v: number) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : `$${Math.round(v / 1000)}k`;
  const revenueRisk = fmtRevenue(data.revenueImpact);

  return (
    <div className="flex flex-col">
      {/* Sub Header */}
      <div className="flex flex-col gap-2 mb-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
            {terminals.map(t => (
                <button
                    key={t}
                    onClick={() => setSelectedTerminal(t)}
                    className={`px-4 py-2 rounded-lg text-sm transition-all ${selectedTerminal === t ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20 font-bold' : 'glass-panel text-slate-400 hover:text-white'}`}
                >
                    {t}
                </button>
            ))}
        </div>
        {(() => {
            const now = new Date();
            const h = now.getHours();
            const shiftName = h >= 7 && h < 15 ? 'Day' : h >= 15 && h < 23 ? 'Swing' : 'Night';
            const shiftStart = h >= 7 && h < 15 ? 7 : h >= 15 && h < 23 ? 15 : 23;
            const shiftEnd = (shiftStart + 8) % 24;
            const shiftEndDate = new Date(now);
            shiftEndDate.setHours(shiftEnd, 0, 0, 0);
            if (shiftEndDate <= now) shiftEndDate.setDate(shiftEndDate.getDate() + 1);
            const remainMs = shiftEndDate.getTime() - now.getTime();
            const remainH = Math.floor(remainMs / 3600000);
            const remainM = Math.floor((remainMs % 3600000) / 60000);
            const shiftColor = shiftName === 'Day' ? 'text-amber-400' : shiftName === 'Swing' ? 'text-orange-400' : 'text-indigo-400';
            return (
                <div className="flex items-center gap-3 text-xs font-mono text-slate-500 bg-slate-900/50 px-4 py-1.5 rounded-full border border-slate-800">
                    <span className="flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${isOperational ? 'bg-green-500 animate-pulse' : 'bg-slate-600'}`} />
                        Finger {fingerNum} {isOperational ? 'Live' : 'Future'}
                    </span>
                    <span className="text-slate-700">|</span>
                    <span className={`font-bold ${shiftColor}`}>{shiftName} Shift</span>
                    <span className="text-slate-600">{String(shiftStart).padStart(2,'0')}:00–{String(shiftEnd).padStart(2,'0')}:00</span>
                    <span className="text-slate-700">|</span>
                    <span className="text-slate-400">{remainH}h {remainM}m remaining</span>
                </div>
            );
        })()}
      </div>

      {/* Operational KPI Strip — links Ops view to Executive headline numbers */}
      <div className="flex items-center gap-3 px-1">
        {/* Daily TEU */}
        <div className="flex items-center gap-2 glass-panel px-3 py-1.5 rounded-lg border border-slate-800/60">
          <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={teuColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
          <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Daily TEU</span>
          <span className="text-[10px] font-bold font-mono" style={{ color: teuColor }}>{data.containerFlow.dailyTeu.toLocaleString()}</span>
          <span className="text-[8px] text-slate-600">/ {data.containerFlow.dailyTarget.toLocaleString()}</span>
          <div className="w-16 h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, teuPct)}%`, backgroundColor: teuColor }} />
          </div>
          <span className="text-[8px] font-mono" style={{ color: teuColor }}>{teuPct}%</span>
        </div>
        {/* Revenue Risk */}
        <div className="flex items-center gap-2 glass-panel px-3 py-1.5 rounded-lg border border-red-500/20 bg-red-500/5">
          <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
          <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Revenue Risk</span>
          <span className="text-[10px] font-bold text-red-400 font-mono">{revenueRisk}</span>
          <span className="text-[8px] text-slate-600">{data.vesselQueue} queued</span>
        </div>
        {/* Port Health */}
        <div className="flex items-center gap-2 glass-panel px-3 py-1.5 rounded-lg border border-slate-800/60">
          <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={healthColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
          <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Port Health</span>
          <span className="text-[10px] font-bold font-mono" style={{ color: healthColor }}>{data.overallHealth.toFixed(1)}%</span>
        </div>
        <div className="ml-auto text-[8px] text-slate-700 font-mono uppercase tracking-wider">Exec view ↑</div>
      </div>
      </div>

      <div className="grid grid-cols-12 gap-3 flex-1 min-h-0">
        {/* Main Automation Map (Glass Table) */}
        <div className="col-span-12 lg:col-span-9 flex flex-col gap-3">
            <div className="glass-panel rounded-2xl relative overflow-hidden bg-slate-950">
                {/* Visual Grid Lines */}
                <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'linear-gradient(#334155 1px, transparent 1px), linear-gradient(90deg, #334155 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
                
                <div className="relative w-full p-4 flex flex-col gap-4">
                  {isOperational ? (<>
                    {/* BERTH & VESSEL TIMELINE */}
                    <div className="flex flex-col gap-1 mb-1">
                      <div className="flex justify-between items-center px-2">
                        <h4 className="text-[10px] font-black text-white uppercase tracking-widest">Berth Occupancy &mdash; Quayside</h4>
                        <span className="text-[9px] text-slate-500">{data.vesselQueue} vessels at anchorage</span>
                      </div>
                      <div className="grid grid-cols-4 gap-3">
                        {fingerBerths.map(berth => {
                          const statusColors: Record<BerthSlot['status'], { bg: string; border: string; text: string; label: string }> = {
                            occupied:  { bg: 'bg-emerald-500/8', border: 'border-emerald-500/40', text: 'text-emerald-400', label: 'WORKING' },
                            arriving:  { bg: 'bg-blue-500/8',    border: 'border-blue-500/40',    text: 'text-blue-400',    label: 'ARRIVING' },
                            departing: { bg: 'bg-amber-500/8',   border: 'border-amber-500/40',   text: 'text-amber-400',   label: 'DEPARTING' },
                            vacant:    { bg: 'bg-slate-800/30',  border: 'border-slate-700/40',   text: 'text-slate-600',   label: 'VACANT' },
                          };
                          const sc = statusColors[berth.status];
                          const progressColor = berth.cargoProgress > 80 ? '#22c55e' : berth.cargoProgress > 40 ? '#06b6d4' : '#3b82f6';
                          // SLA breach detection: occupied vessel with <20% progress but ETD within 4 hours
                          const now = new Date();
                          const etdParts = berth.etd?.split(':').map(Number);
                          const etdDate = etdParts ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), etdParts[0], etdParts[1]) : null;
                          if (etdDate && etdDate < now) etdDate?.setDate(etdDate.getDate() + 1);
                          const hoursToEtd = etdDate ? (etdDate.getTime() - now.getTime()) / 3600000 : 99;
                          const slaRisk = berth.status === 'occupied' && berth.cargoProgress < 40 && hoursToEtd < 5;
                          const slaBreach = berth.status === 'occupied' && berth.cargoProgress < 20 && hoursToEtd < 3;
                          const berthBorder = slaBreach
                            ? 'border-red-500/70 shadow-[0_0_12px_rgba(239,68,68,0.2)]'
                            : slaRisk
                            ? 'border-amber-500/60'
                            : sc.border;
                          return (
                            <div key={berth.berthId} className={`${sc.bg} border ${berthBorder} rounded-lg p-2.5 relative overflow-hidden`}>
                              {/* Status badge */}
                              <div className="flex justify-between items-center mb-1.5">
                                <span className="text-[9px] font-mono text-slate-500">{berth.berthId}</span>
                                <div className="flex items-center gap-1">
                                  {slaBreach && <span className="text-[7px] font-bold text-red-400 uppercase tracking-wider animate-pulse">SLA BREACH</span>}
                                  {!slaBreach && slaRisk && <span className="text-[7px] font-bold text-amber-400 uppercase tracking-wider">SLA RISK</span>}
                                  <span className={`text-[8px] font-bold uppercase tracking-wider ${sc.text}`}>{sc.label}</span>
                                </div>
                              </div>
                              {berth.vesselName ? (
                                <>
                                  {/* Vessel info */}
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={sc.text}><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.26 1.5 4.8 1.62 6"/><path d="M12 10V2"/></svg>
                                    <span className="text-[11px] font-bold text-slate-200 truncate">{berth.vesselName}</span>
                                  </div>
                                  <div className="text-[8px] text-slate-500 font-mono mb-1.5">{berth.vesselCapacity ? `${berth.vesselCapacity.toLocaleString()} TEU | ` : ''}{berth.vesselLength}m &bull; ETA {berth.eta} &bull; ETD {berth.etd}</div>
                                  {/* Cargo progress */}
                                  <div className="flex items-center gap-1.5">
                                    <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                      <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${berth.cargoProgress}%`, backgroundColor: progressColor }} />
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-300">{berth.cargoProgress}%</span>
                                  </div>
                                  <div className="text-[8px] text-slate-600 mt-0.5">{berth.cargoCompleted}/{berth.cargoTotal} moves</div>
                                </>
                              ) : (
                                <div className="flex items-center justify-center h-10">
                                  <span className="text-[9px] text-slate-700 italic">No vessel assigned</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* QUAY CRANES (STS) SECTION - Grouped by Yard Block */}
                    <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-center mb-2 px-2">
                            <h4 className="text-[10px] font-black text-white uppercase tracking-widest">Quay Cranes (Ship-to-Shore)</h4>
                            <span className="text-[9px] text-slate-500">Function: Ship ↔ AGV Transfer</span>
                        </div>
                        <div className="grid grid-cols-4 gap-4 border-b border-slate-800/50 pb-6">
                            {[1, 2, 3, 4].map(block => {
                                const blockCranes = fingerQuayCranes.filter(qc => qc.id.startsWith(`STS-${fingerNum}${block}`));
                                const blockVessel = blockCranes[0]?.vesselName;
                                const sigStrength = fiveGBars;
                                const latency = fiveGLatency;
                                const sigColor = fiveGColor;
                                return (
                                    <div key={block} className="flex flex-col items-center gap-2 relative">
                                        {/* 5G connectivity indicator */}
                                        <div className="absolute -top-1 right-0 flex items-center gap-0.5 group/sig cursor-default">
                                            <div className="flex items-end gap-px">
                                                {[1,2,3,4].map(bar => (
                                                    <div key={bar} className="w-[2px] rounded-sm" style={{ height: `${bar * 3}px`, backgroundColor: bar <= sigStrength ? sigColor : '#334155' }} />
                                                ))}
                                            </div>
                                            <span className="text-[6px] font-bold" style={{ color: sigColor }}>5G</span>
                                            <div className="absolute -top-5 right-0 opacity-0 group-hover/sig:opacity-100 transition-opacity bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded z-30 pointer-events-none whitespace-nowrap">
                                                <span className="text-[7px] text-slate-300">{latency}ms latency</span>
                                            </div>
                                        </div>
                                        <div className={`text-[9px] font-mono mb-1 truncate w-full text-center ${blockVessel ? 'text-blue-300' : 'text-slate-700 italic'}`}>
                                            {blockVessel ?? 'Vacant'}
                                        </div>
                                        <div className="flex gap-1.5">
                                            {blockCranes.map(crane => {
                                                const craneAlerted = alertedEquipment.has(crane.id);
                                                return (
                                                <div key={crane.id} className="flex flex-col items-center gap-1 group cursor-pointer relative">
                                                    {craneAlerted && <div className="absolute -inset-1 rounded border border-red-500/60 animate-pulse pointer-events-none z-10" />}
                                                    <div className={`w-12 h-20 rounded border-t-4 flex flex-col items-center justify-center transition-all ${craneAlerted ? 'bg-red-500/10 border-red-500 shadow-[0_0_12px_rgba(239,68,68,0.3)]' : crane.status === HealthStatus.UNKNOWN ? 'bg-slate-900/30 border-slate-700 opacity-40' : crane.status === HealthStatus.STABLE ? 'bg-slate-800/50 border-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.1)]' : 'bg-amber-500/10 border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.1)]'}`}>
                                                        <div className="opacity-70 scale-75"><Icons.Crane /></div>
                                                        <span className="text-[8px] font-bold mt-0.5 tracking-tighter">{crane.id}</span>
                                                    </div>
                                                    <div className="flex flex-col items-center">
                                                        {crane.status === HealthStatus.UNKNOWN ? (
                                                            <span className="text-[8px] text-slate-700 uppercase tracking-wider">standby</span>
                                                        ) : (
                                                            <>
                                                                <span className="text-[9px] font-mono font-bold"
                                                                    style={{ color: crane.gmph >= 30 ? '#22c55e' : crane.gmph >= 25 ? '#f59e0b' : '#ef4444' }}>
                                                                    {crane.gmph.toFixed(1)}
                                                                </span>
                                                                <span className="text-[7px] text-slate-700">GMPH</span>
                                                            </>
                                                        )}
                                                    </div>
                                                    <div className="absolute -bottom-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 border border-slate-700 p-1.5 rounded z-20 pointer-events-none whitespace-nowrap">
                                                        {crane.status === HealthStatus.UNKNOWN
                                                            ? <p className="text-[7px] text-slate-500">Standby — berth vacant</p>
                                                            : <><p className="text-[7px] text-slate-300">STS Transfer Active</p>
                                                               <p className="text-[7px] text-blue-400">{crane.gmph.toFixed(1)} GMPH | {crane.availability.toFixed(0)}% Avail</p></>
                                                        }
                                                    </div>
                                                </div>
                                                );
                                            })}
                                        </div>
                                        <span className="text-[9px] text-slate-600 font-mono">Block T{fingerNum}{block}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* AGV TRANSPORT CORRIDOR & CHARGING */}
                    <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-center px-2">
                            <h4 className="text-[10px] font-black text-white uppercase tracking-widest">AGV Transport Corridor & Charging</h4>
                            <span className="text-[9px] text-slate-500">Function: Quay ↔ Yard Transfer</span>
                        </div>
                    {(() => {
                        const utilization = data.agvFleet.inMission / data.agvFleet.total;
                        const lanes = [
                            { label: 'IN-1',  direction: 'inbound',  color: '#3b82f6' },
                            { label: 'IN-2',  direction: 'inbound',  color: '#60a5fa' },
                            { label: 'OUT-1', direction: 'outbound', color: '#f59e0b' },
                            { label: 'OUT-2', direction: 'outbound', color: '#fbbf24' },
                        ];
                        // Only send AGVs to blocks where a vessel is present and being worked
                        // (arriving = just docked/ramping up, occupied = full ops, departing = finishing)
                        const activeBlockIndices = fingerBerths
                            .filter(b => b.status === 'arriving' || b.status === 'occupied' || b.status === 'departing')
                            .map(b => b.position - 1); // position 1–4 → index 0–3
                        const agvMissionCount = activeBlockIndices.length === 0
                            ? 0
                            : Math.max(2, Math.min(6, Math.round(utilization * 8)));
                        const laneConfigs = [
                            { inLaneY: 20, outLaneY: 62, inColor: '#3b82f6', outColor: '#f59e0b' },
                            { inLaneY: 42, outLaneY: 84, inColor: '#60a5fa', outColor: '#fbbf24' },
                        ];
                        const chargingTotal = 18;
                        const chargingOccupied = data.agvFleet.charging;
                        const chargingFault = Math.floor(Math.random() * 2);
                        const chargingAvailable = chargingTotal - Math.min(chargingOccupied, chargingTotal) - chargingFault;
                        return (
                            <div className="relative mb-4 overflow-hidden" style={{ height: '150px' }}>
                                {/* AGV corridor alert indicator */}
                                {hasAgvAlert && (
                                    <div className="absolute inset-0 border border-red-500/30 rounded pointer-events-none z-20 animate-pulse" />
                                )}
                                <div className="absolute top-0 left-1/2 -translate-x-1/2 text-[9px] text-slate-600 font-mono tracking-widest flex items-center gap-3">
                                    <span>ENTRANCE (Block 1)</span>
                                    <span>{'←'} {'→'}</span>
                                    <span>(Block 4)</span>
                                    {hasAgvAlert && <span className="text-[7px] font-bold text-red-400 uppercase tracking-wider animate-pulse">⚠ AGV ALERT</span>}
                                </div>
                                {/* Divider between inbound and outbound */}
                                <div className="absolute left-0 w-full border-t border-dashed border-slate-700" style={{ top: '57px' }} />
                                <div className="absolute right-2 text-[8px] text-slate-700 font-mono" style={{ top: '14px' }}>INBOUND →</div>
                                <div className="absolute right-2 text-[8px] text-slate-700 font-mono" style={{ top: '62px' }}>← OUTBOUND</div>
                                {/* Corridor 5G indicator */}
                                {(() => {
                                    const corrSig = fiveGBars;
                                    const corrLatency = fiveGLatency;
                                    const corrColor = fiveGColor;
                                    return (
                                        <div className="absolute top-0 right-20 flex items-center gap-1 group/csig cursor-default">
                                            <div className="flex items-end gap-px">
                                                {[1,2,3,4].map(bar => (
                                                    <div key={bar} className="w-[2px] rounded-sm" style={{ height: `${bar * 2.5}px`, backgroundColor: bar <= corrSig ? corrColor : '#334155' }} />
                                                ))}
                                            </div>
                                            <span className="text-[6px] font-bold" style={{ color: corrColor }}>5G</span>
                                            <div className="absolute -top-5 right-0 opacity-0 group-hover/csig:opacity-100 transition-opacity bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded z-30 pointer-events-none whitespace-nowrap">
                                                <span className="text-[7px] text-slate-300">Corridor {corrLatency}ms</span>
                                            </div>
                                        </div>
                                    );
                                })()}

                                {/* Charging Station Cluster — near entrance */}
                                <div className="absolute left-0 bottom-0 flex items-end gap-1.5" style={{ zIndex: 10 }}>
                                    <div className="flex flex-col items-start gap-0.5 mr-1">
                                        <span className="text-[8px] font-bold text-slate-300 uppercase tracking-wider">Charging Stations</span>
                                        <span className="text-[8px] text-slate-600">450kW Fast-Charge</span>
                                    </div>
                                    <div className="flex gap-px">
                                        {Array.from({ length: 9 }, (_, i) => {
                                            const isFault = i < chargingFault;
                                            const isOccupied = !isFault && i < chargingFault + Math.min(chargingOccupied, chargingTotal) / 2;
                                            const color = isFault ? '#ef4444' : isOccupied ? '#3b82f6' : '#334155';
                                            return (
                                                <div key={`cs-top-${i}`} className="w-3 h-4 rounded-t-sm border border-slate-700/50" style={{ backgroundColor: color + '40', borderBottomColor: color }}>
                                                    {isOccupied && <div className="w-full h-0.5 mt-1 rounded" style={{ backgroundColor: color }} />}
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <div className="flex gap-px">
                                        {Array.from({ length: 9 }, (_, i) => {
                                            const offset = 9;
                                            const idx = offset + i;
                                            const isFault = false;
                                            const isOccupied = idx < chargingFault + Math.min(chargingOccupied, chargingTotal);
                                            const color = isFault ? '#ef4444' : isOccupied ? '#3b82f6' : '#334155';
                                            return (
                                                <div key={`cs-bot-${i}`} className="w-3 h-4 rounded-t-sm border border-slate-700/50" style={{ backgroundColor: color + '40', borderBottomColor: color }}>
                                                    {isOccupied && <div className="w-full h-0.5 mt-1 rounded" style={{ backgroundColor: color }} />}
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <div className="flex flex-col items-center ml-1">
                                        <span className="text-[8px] font-mono text-blue-400">{Math.min(chargingOccupied, chargingTotal)}</span>
                                        <span className="text-[7px] text-slate-600">/{chargingTotal} bays</span>
                                        {chargingFault > 0 && <span className="text-[7px] text-red-400">{chargingFault} fault</span>}
                                    </div>
                                </div>
                                {lanes.map((lane, idx) => {
                                    const laneY = 18 + idx * 22;
                                    return (
                                        <div key={lane.label}>
                                            {/* Lane track */}
                                            <div className="absolute left-0 w-full h-px bg-slate-800" style={{ top: `${laneY + 8}px` }} />
                                            <div className="absolute left-0 w-full h-px blur-sm" style={{ top: `${laneY + 8}px`, backgroundColor: `${lane.color}33` }} />
                                            {/* Lane label */}
                                            <div className="absolute left-1 text-[7px] font-mono" style={{ top: `${laneY}px`, color: `${lane.color}99` }}>{lane.label}</div>
                                        </div>
                                    );
                                })}
                                {/* State-machine AGV units — each targets an active block (vessel present), dwells, then returns */}
                                {Array.from({ length: agvMissionCount }, (_, i) => {
                                    const cfg = laneConfigs[i % 2];
                                    return (
                                        <AGVUnit
                                            key={`agv-mission-${i}`}
                                            agvId={`AGV-${String(i + 1).padStart(3, '0')}`}
                                            inLaneY={cfg.inLaneY}
                                            outLaneY={cfg.outLaneY}
                                            inColor={cfg.inColor}
                                            outColor={cfg.outColor}
                                            initialDelay={i * 900}
                                            activeBlockIndices={activeBlockIndices}
                                        />
                                    );
                                })}
                            </div>
                        );
                    })()}
                    </div>

                    {/* YARD STORAGE & LOGISTICS SECTION */}
                    <div className="flex flex-col gap-2">
                         <div className="flex justify-between items-center px-2">
                            <h4 className="text-[10px] font-black text-white uppercase tracking-widest">Yard Storage Blocks & Automated Cranes (ARMG)</h4>
                            <span className="text-[9px] text-slate-500">Function: Stacking & Retrieval</span>
                        </div>
                        <div className="grid grid-cols-4 gap-4">
                            {[1, 2, 3, 4].map(i => {
                                const density = 65 + (i * 7) + Math.floor(Math.random() * 5);
                                const blockId = `T${fingerNum}${i}`;
                                const blockCranes = fingerYardCranes.filter(yc => yc.blockId === blockId);
                                // Anchor per-block dwell to fleet avgDwellTime with block-index variation
                                const dwellBase = data.containerFlow.avgDwellTime;
                                const dwellOffset = (i - 2.5) * 0.35; // blocks 1-4 spread ±0.35h around average
                                const dwellTime = +(dwellBase + dwellOffset).toFixed(1);
                                const reeferCount = 8 + Math.floor(Math.random() * 18);
                                const reeferTotal = 24 + i * 2;
                                const borderColor = density > 85 ? '#ef4444' : density > 75 ? '#f59e0b' : '#06b6d4';
                                const bgColor = density > 85 ? 'bg-red-500/5' : density > 75 ? 'bg-amber-500/5' : 'bg-cyan-500/5';
                                const dotColor = density > 85 ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : density > 75 ? 'bg-amber-500 shadow-[0_0_8px_#f59e0b]' : 'bg-green-500';
                                const dwellColor = dwellTime > 3.5 ? 'text-red-400' : dwellTime > 3.0 ? 'text-amber-400' : 'text-slate-300';

                                return (
                                    <div key={i} className={`glass-panel rounded-xl p-3.5 flex flex-col border-b-4 transition-colors ${bgColor}`} style={{ borderBottomColor: borderColor }}>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-tight">YARD {blockId}</span>
                                            <div className="flex items-center gap-1.5">
                                                {/* Yard 5G indicator — derived from infraHealth */}
                                                <div className="flex items-end gap-px">
                                                    {[1,2,3,4].map(bar => (
                                                        <div key={bar} className="w-[1.5px] rounded-sm" style={{ height: `${bar * 2}px`, backgroundColor: bar <= fiveGBars ? fiveGColor : '#334155' }} />
                                                    ))}
                                                </div>
                                                <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                                            </div>
                                        </div>

                                        {/* Density + Dwell side by side */}
                                        <div className="flex items-end justify-between mb-2">
                                            <div>
                                                <div className="flex items-baseline gap-1">
                                                    <span className="text-xl font-black">{density}%</span>
                                                    <span className="text-[9px] text-slate-500 uppercase">Density</span>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <span className={`text-sm font-bold ${dwellColor}`}>{dwellTime}d</span>
                                                <p className="text-[8px] text-slate-600">Avg Dwell</p>
                                            </div>
                                        </div>

                                        {/* Density bar — gradient */}
                                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mb-2">
                                            <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${density}%`, backgroundColor: borderColor }} />
                                        </div>

                                        {/* Reefer plugs */}
                                        <div className="flex items-center gap-1.5 mb-2 py-1.5 border-t border-b border-slate-800/50">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-400 flex-shrink-0"><path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/></svg>
                                            <span className="text-[9px] text-slate-400">Reefer</span>
                                            <span className="text-[9px] font-bold text-slate-300 ml-auto">{reeferCount}/{reeferTotal}</span>
                                            <div className="w-10 h-1 bg-slate-800 rounded-full overflow-hidden">
                                                <div className="h-full bg-blue-400 rounded-full" style={{ width: `${(reeferCount / reeferTotal) * 100}%` }} />
                                            </div>
                                        </div>

                                        {/* Yard Cranes (ARMG) */}
                                        <div>
                                            <div className="text-[8px] text-slate-500 uppercase font-bold mb-1.5">ARMG Cranes</div>
                                            <div className="flex gap-2">
                                                {blockCranes.map(yc => (
                                                    <div key={yc.id} className="flex-1 flex flex-col items-center bg-slate-900/50 p-1.5 rounded border border-slate-800 group relative">
                                                        <div className={`w-1 h-1 rounded-full mb-0.5 ${yc.status === HealthStatus.STABLE ? 'bg-green-500' : yc.status === HealthStatus.WARNING ? 'bg-amber-500' : 'bg-red-500'}`} />
                                                        <span className="text-[7px] text-slate-500 font-mono">{yc.id}</span>
                                                        <div className="text-[10px] font-bold text-slate-300 mt-0.5">{yc.movesPerHour.toFixed(0)}</div>
                                                        <div className="text-[7px] text-slate-600">MPH</div>
                                                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-[7px] px-1 py-0.5 rounded border border-slate-700 pointer-events-none z-30">
                                                            {yc.availability.toFixed(0)}% AVAIL
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                  </>) : (
                    /* FUTURE PLACEMENT - Finger 1 & 4 */
                    <div className="flex-1 flex flex-col items-center justify-center gap-6">
                        <div className="w-20 h-20 rounded-2xl border-2 border-dashed border-slate-700 flex items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-slate-600"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>
                        </div>
                        <div className="text-center">
                            <h3 className="text-lg font-bold text-slate-500 mb-2">{selectedTerminal} — Future Placement</h3>
                            <p className="text-sm text-slate-600 max-w-md">This terminal finger is planned for future development. Infrastructure placement for STS cranes, AGV corridors, and yard blocks will be configured once construction is completed.</p>
                        </div>
                        <div className="grid grid-cols-4 gap-4 mt-2">
                            {[1, 2, 3, 4].map(block => (
                                <div key={block} className="flex flex-col items-center gap-2">
                                    <div className="flex gap-1.5">
                                        {[1, 2, 3, 4].map(crane => (
                                            <div key={crane} className="w-12 h-20 rounded border-2 border-dashed border-slate-800 flex flex-col items-center justify-center">
                                                <span className="text-[7px] text-slate-700 font-mono">STS-{fingerNum}{block}{crane}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <span className="text-[8px] text-slate-700 font-mono">Block T{fingerNum}{block}</span>
                                </div>
                            ))}
                        </div>
                        <p className="text-[10px] text-slate-700 uppercase tracking-widest font-mono mt-2">Planned Crane Positions</p>
                    </div>
                  )}
                </div>
            </div>

            {/* Equipment Fleet Summary */}
            {isOperational && <div className="flex justify-between items-center px-2 mb-2">
                <h4 className="text-[10px] font-black text-white uppercase tracking-widest">Equipment Fleet Summary</h4>
                <span className="text-[9px] text-slate-500">Finger {fingerNum} Performance</span>
            </div>}
            {isOperational && (() => {
                const stsOp = fingerQuayCranes.filter(c => c.status !== HealthStatus.CRITICAL).length;
                const stsTotal = fingerQuayCranes.length;
                const stsAvgGmph = stsTotal > 0 ? +(fingerQuayCranes.reduce((s, c) => s + c.gmph, 0) / stsTotal).toFixed(1) : 0;
                const armgOp = fingerYardCranes.filter(c => c.status !== HealthStatus.CRITICAL).length;
                const armgTotal = fingerYardCranes.length;
                const armgAvgMph = armgTotal > 0 ? +(fingerYardCranes.reduce((s, c) => s + c.movesPerHour, 0) / armgTotal).toFixed(1) : 0;

                const STABLE = '#22c55e', WARNING = '#f59e0b', CRITICAL = '#ef4444';
                const fleetItems = [
                  {
                    label: 'STS Cranes',
                    operational: stsOp,
                    total: stsTotal,
                    detail: `Avg ${stsAvgGmph} GMPH`,
                    color: stsOp >= stsTotal * 0.85 ? STABLE : stsOp >= stsTotal * 0.7 ? WARNING : CRITICAL,
                    icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M5 21V3l16 2"/><path d="M8 21v-4"/><path d="M12 21v-7"/><path d="M16 21v-11"/></svg>,
                  },
                  {
                    label: 'ARMG Cranes',
                    operational: armgOp,
                    total: armgTotal,
                    detail: `Avg ${armgAvgMph} MPH`,
                    color: armgOp >= armgTotal * 0.85 ? STABLE : armgOp >= armgTotal * 0.7 ? WARNING : CRITICAL,
                    icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>,
                  },
                  {
                    label: 'AGV Fleet',
                    operational: data.agvFleet.inMission,
                    total: data.agvFleet.total,
                    detail: `SOC ${data.agvFleet.avgBattery.toFixed(0)}%`,
                    detailNode: (
                      <div className="mt-0.5">
                        <p className="text-[9px] text-slate-500 mb-1">SOC — Avg {data.agvFleet.avgBattery.toFixed(0)}%</p>
                        <div className="flex h-1 rounded-full overflow-hidden w-full gap-px">
                          <div className="bg-green-500 h-full" style={{ width: `${(data.agvFleet.socDistribution.high / data.agvFleet.total) * 100}%` }} />
                          <div className="bg-cyan-400 h-full" style={{ width: `${(data.agvFleet.socDistribution.mid / data.agvFleet.total) * 100}%` }} />
                          <div className="bg-amber-400 h-full" style={{ width: `${(data.agvFleet.socDistribution.low / data.agvFleet.total) * 100}%` }} />
                          <div className="bg-red-500 h-full" style={{ width: `${(data.agvFleet.socDistribution.critical / data.agvFleet.total) * 100}%` }} />
                        </div>
                        {data.agvFleet.socDistribution.critical > 0 && <p className="text-[8px] text-red-400 mt-0.5">{data.agvFleet.socDistribution.critical} crit low</p>}
                      </div>
                    ),
                    color: data.agvFleet.inMission >= data.agvFleet.total * 0.7 ? STABLE : data.agvFleet.inMission >= data.agvFleet.total * 0.5 ? WARNING : CRITICAL,
                    icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>,
                  },
                  {
                    label: 'Charging',
                    operational: data.agvFleet.charging,
                    total: data.agvFleet.total,
                    detail: `${data.agvFleet.total - data.agvFleet.inMission - data.agvFleet.charging} idle`,
                    color: '#3b82f6',
                    icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>,
                  },
                ];

                return (
                  <div className="grid grid-cols-4 gap-4">
                    {fleetItems.map(item => (
                      <div key={item.label} className="glass-panel p-3 rounded-xl flex items-center gap-3">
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
                        <div className="w-12 h-12 relative flex-shrink-0">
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

            {/* Digital Infrastructure Health Strip */}
            {isOperational && <>
            <div className="flex justify-between items-center px-2 mb-2">
                <h4 className="text-[10px] font-black text-white uppercase tracking-widest">Digital Infrastructure</h4>
                <span
                    className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full border"
                        style={{
                            color: data.infraHealth.overallStatus === HealthStatus.CRITICAL ? '#ef4444' : data.infraHealth.overallStatus === HealthStatus.WARNING ? '#f59e0b' : '#22c55e',
                            borderColor: (data.infraHealth.overallStatus === HealthStatus.CRITICAL ? '#ef4444' : data.infraHealth.overallStatus === HealthStatus.WARNING ? '#f59e0b' : '#22c55e') + '40',
                            backgroundColor: (data.infraHealth.overallStatus === HealthStatus.CRITICAL ? '#ef4444' : data.infraHealth.overallStatus === HealthStatus.WARNING ? '#f59e0b' : '#22c55e') + '15',
                        }}
                    >
                        {data.infraHealth.overallStatus === HealthStatus.CRITICAL ? 'CRITICAL' : data.infraHealth.overallStatus === HealthStatus.WARNING ? 'DEGRADED' : 'OK'}
                    </span>
            </div>
            <div className="glass-panel rounded-xl p-3">
                <div className="grid grid-cols-6 gap-2">
                    {data.infraHealth.nodes.map(node => {
                        const color = node.status === HealthStatus.CRITICAL ? '#ef4444' : node.status === HealthStatus.WARNING ? '#f59e0b' : '#22c55e';
                        return (
                            <div key={node.id} className="flex flex-col items-center gap-1 p-1.5 rounded-lg bg-slate-900/40 group relative">
                                <div
                                    className="w-1.5 h-1.5 rounded-full"
                                    style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}80` }}
                                />
                                <span className="text-[9px] text-slate-500 font-bold uppercase text-center leading-tight">{node.name}</span>
                                <span className="text-[11px] font-mono font-bold text-slate-300">{node.metric}</span>
                                <span className="text-[8px] text-slate-500 uppercase tracking-wide">{node.metricUnit}</span>
                                {/* Hover tooltip */}
                                <div className="absolute -top-10 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 border border-slate-700 px-2 py-1 rounded z-30 pointer-events-none whitespace-nowrap">
                                    <p className="text-[7px] text-slate-300">{node.metric} {node.metricUnit}</p>
                                    <p className="text-[7px] text-slate-500">{node.detail}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
            </>}
        </div>

        {/* Sidebar Diagnostics */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-3 pr-2">
            
            {/* AI Assistant Insight — compact */}
            <div className="glass-panel p-4 rounded-2xl border border-blue-500/30 bg-blue-500/5 relative overflow-hidden">
                 <h3 className="text-[10px] font-black text-blue-400 mb-2 uppercase tracking-wider flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
                    Operational Intelligence
                </h3>
                {isOperational ? (
                    <p className="text-[10px] text-slate-300 leading-relaxed italic border-l-2 border-blue-500/50 pl-2">
                      {fingerInsight}
                    </p>
                ) : (
                  <p className="text-[10px] text-slate-500 italic border-l-2 border-slate-700 pl-2">
                    {selectedTerminal} — future placement. No active data.
                  </p>
                )}
            </div>

            {/* Live Event Feed */}
            {isOperational && <div className="glass-panel p-4 rounded-2xl flex-1 flex flex-col min-h-0">
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                        Event Stream
                    </h3>
                    <span className="text-[8px] text-slate-600 font-mono">{data.operationalEvents.length} events</span>
                </div>
                <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
                    {data.operationalEvents.map(evt => {
                        const sevColors: Record<OperationalEvent['severity'], { dot: string; text: string }> = {
                            critical: { dot: 'bg-red-500 shadow-[0_0_6px_#ef4444]', text: 'text-red-400' },
                            warning:  { dot: 'bg-amber-500', text: 'text-amber-400' },
                            info:     { dot: 'bg-slate-600', text: 'text-slate-500' },
                        };
                        const sc = sevColors[evt.severity];
                        return (
                            <div key={evt.id} className="flex gap-2 items-start py-1.5 border-b border-slate-800/50 last:border-0">
                                <div className={`w-1.5 h-1.5 rounded-full mt-1 flex-shrink-0 ${sc.dot}`} />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 mb-0.5">
                                        <span className={`text-[9px] font-bold uppercase ${sc.text}`}>{evt.source}</span>
                                        <span className="text-[8px] text-slate-700 font-mono ml-auto flex-shrink-0">{evt.timestamp}</span>
                                    </div>
                                    <p className="text-[10px] text-slate-400 leading-snug">{evt.message}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>}

            {/* TOS (GTOS) Subsystem Health */}
            {isOperational && <div className="glass-panel p-5 rounded-2xl">
                <div className="flex items-center gap-2 mb-4">
                    <div className="p-1.5 bg-cyan-500/10 text-cyan-400 rounded-lg">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
                    </div>
                    <div>
                        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">GTOS Health</h3>
                        <p className="text-[9px] text-slate-600">Event-Driven Architecture</p>
                    </div>
                    <span
                        className="ml-auto text-[8px] font-bold uppercase px-2 py-0.5 rounded-full border"
                        style={{
                            color: data.tosHealth.overallStatus === HealthStatus.CRITICAL ? '#ef4444' : data.tosHealth.overallStatus === HealthStatus.WARNING ? '#f59e0b' : '#22c55e',
                            borderColor: (data.tosHealth.overallStatus === HealthStatus.CRITICAL ? '#ef4444' : data.tosHealth.overallStatus === HealthStatus.WARNING ? '#f59e0b' : '#22c55e') + '40',
                            backgroundColor: (data.tosHealth.overallStatus === HealthStatus.CRITICAL ? '#ef4444' : data.tosHealth.overallStatus === HealthStatus.WARNING ? '#f59e0b' : '#22c55e') + '15',
                        }}
                    >
                        {data.tosHealth.overallStatus === HealthStatus.CRITICAL ? 'CRITICAL' : data.tosHealth.overallStatus === HealthStatus.WARNING ? 'DEGRADED' : 'OK'}
                    </span>
                </div>
                <div className="space-y-3">
                    {data.tosHealth.subsystems.map(sub => {
                        const color = sub.status === HealthStatus.CRITICAL ? '#ef4444' : sub.status === HealthStatus.WARNING ? '#f59e0b' : '#22c55e';
                        return (
                            <div key={sub.id} className="flex items-center gap-2.5 group">
                                <div
                                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                                    style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}80` }}
                                />
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-center text-[10px] mb-0.5">
                                        <span className="text-slate-400 group-hover:text-white transition-colors truncate">{sub.name}</span>
                                        <span className="font-mono font-bold text-slate-300 ml-1">{sub.metric}<span className="text-[8px] text-slate-500 ml-0.5">{sub.metricUnit}</span></span>
                                    </div>
                                    <p className="text-[9px] text-slate-600">{sub.metricLabel}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
                <div className="mt-3 pt-3 border-t border-slate-800/50 flex justify-between text-[10px]">
                    <span className="text-slate-500">Uptime <span className="text-slate-300 font-mono font-bold">{data.tosHealth.uptime}%</span></span>
                    <span className="text-slate-500">Events/s <span className="text-slate-300 font-mono font-bold">{Number(data.tosHealth.eventsPerSec).toLocaleString()}</span></span>
                </div>
            </div>}

            {/* Gate Operations */}
            {isOperational && (() => {
                const gateSub = data.tosHealth.subsystems.find(s => s.id === 'tos-gate');
                const trucksPerHr = gateSub?.metric ?? 45;
                const gateStatus = gateSub?.status ?? HealthStatus.STABLE;
                const gateColor = gateStatus === HealthStatus.CRITICAL ? '#ef4444' : gateStatus === HealthStatus.WARNING ? '#f59e0b' : '#22c55e';
                const lanesActive = Math.min(6, Math.round(trucksPerHr / 9));
                const lanesTotal = 6;
                // Appointment compliance inversely proportional to truck queue pressure
                const apptCompliance = Math.min(99, Math.max(82, 98 - Math.max(0, trucksPerHr - 44) * 0.8));
                return (
                    <div className="glass-panel p-4 rounded-2xl">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
                                Gate Operations
                            </h3>
                            <span className="text-[7px] font-bold px-1.5 py-0.5 rounded-full border uppercase"
                                style={{ color: gateColor, borderColor: gateColor + '40', backgroundColor: gateColor + '15' }}>
                                {gateStatus === HealthStatus.CRITICAL ? 'CRITICAL' : gateStatus === HealthStatus.WARNING ? 'DEGRADED' : 'OK'}
                            </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <div className="flex flex-col items-center bg-slate-900/40 rounded-lg p-2">
                                <span className="text-base font-bold text-slate-100">{trucksPerHr}</span>
                                <span className="text-[8px] text-slate-500 uppercase font-bold mt-0.5">Trucks/Hr</span>
                            </div>
                            <div className="flex flex-col items-center bg-slate-900/40 rounded-lg p-2">
                                <div className="flex items-baseline gap-0.5">
                                    <span className="text-base font-bold text-slate-100">{lanesActive}</span>
                                    <span className="text-[8px] text-slate-500">/{lanesTotal}</span>
                                </div>
                                <span className="text-[8px] text-slate-500 uppercase font-bold mt-0.5">OCR Lanes</span>
                            </div>
                            <div className="flex flex-col items-center bg-slate-900/40 rounded-lg p-2">
                                <span className={`text-base font-bold ${apptCompliance >= 95 ? 'text-green-400' : apptCompliance >= 88 ? 'text-amber-400' : 'text-red-400'}`}>{apptCompliance.toFixed(0)}%</span>
                                <span className="text-[8px] text-slate-500 uppercase font-bold mt-0.5">Appt.</span>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* Quick Actions */}
            {isOperational && <div className="grid grid-cols-2 gap-3">
                <button className="p-3 glass-panel rounded-xl hover:bg-slate-800 transition-all text-left border border-slate-800 hover:border-blue-500/30">
                    <p className="text-[9px] text-slate-500 uppercase font-bold">Emergency</p>
                    <p className="text-sm font-bold text-red-400">E-STOP</p>
                </button>
                <button className="p-3 glass-panel rounded-xl hover:bg-slate-800 transition-all text-left border border-slate-800 hover:border-blue-500/30">
                    <p className="text-[9px] text-slate-500 uppercase font-bold">Fleet</p>
                    <p className="text-sm font-bold">Re-Route</p>
                </button>
                <button className="p-3 glass-panel rounded-xl hover:bg-slate-800 transition-all text-left border border-slate-800 hover:border-blue-500/30">
                    <p className="text-[9px] text-slate-500 uppercase font-bold">Yard</p>
                    <p className="text-sm font-bold">Reshuffle</p>
                </button>
                <button className="p-3 glass-panel rounded-xl hover:bg-slate-800 transition-all text-left border border-slate-800 hover:border-blue-500/30">
                    <p className="text-[9px] text-slate-500 uppercase font-bold">Berth</p>
                    <p className="text-sm font-bold">Planning</p>
                </button>
            </div>}
        </div>
      </div>

    </div>
  );
};
