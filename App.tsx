
import React, { useState, useEffect, useCallback } from 'react';
import { PortData, AlertSeverity } from './types';
import { fetchPortData } from './services/mockData';
import { getAIBriefing, getOperationsBriefing, getServiceBriefing } from './ollamaService';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { OperationsCommand } from './components/OperationsCommand';
import { ServiceDependencyTree } from './components/ServiceDependencyTree';
import { AlertModal } from './components/AlertModal';
import { AlertBanner } from './components/AlertBanner';
import { AlertNotificationBadge } from './components/AlertNotificationBadge';
import { SoundToggle } from './components/SoundToggle';
import { AlertDrawer } from './components/AlertDrawer';
import { useAlertSound } from './hooks/useAlertSound';

const App: React.FC = () => {
  const [data, setData] = useState<PortData | null>(null);
  const [activeTab, setActiveTab] = useState<'executive' | 'operations' | 'service-tree'>('executive');
  const [aiBriefing, setAiBriefing] = useState<string>("Initializing intelligence...");
  const [operationsBriefing, setOperationsBriefing] = useState<string>("Initializing intelligence...");
  const [serviceBriefing, setServiceBriefing] = useState<string>("Initializing intelligence...");
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAlertDrawerOpen, setIsAlertDrawerOpen] = useState(false);

  // Alert State Management
  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<Set<string>>(new Set());
  const [dismissedWarnings, setDismissedWarnings] = useState<Set<string>>(new Set());
  const [alertSoundEnabled, setAlertSoundEnabled] = useState(true);

  // Alert Handlers
  const handleAcknowledge = useCallback((alertId: string) => {
    setData(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        activeAlerts: prev.activeAlerts.map(alert =>
          alert.id === alertId
            ? {
                ...alert,
                status: 'acknowledged' as const,
                acknowledgedAt: new Date(),
                acknowledgedBy: 'Operator', // TODO: Get from auth context
              }
            : alert
        )
      };
    });
    setAcknowledgedAlerts(prev => new Set(prev).add(alertId));
  }, []);

  const handleDismissWarning = useCallback((alertId: string) => {
    setDismissedWarnings(prev => new Set(prev).add(alertId));
    
    // Warning will reappear after 5 minutes if still active
    setTimeout(() => {
      setDismissedWarnings(prev => {
        const newSet = new Set(prev);
        newSet.delete(alertId);
        return newSet;
      });
    }, 5 * 60 * 1000); // 5 minutes
  }, []);

  const toggleAlertSound = useCallback(() => {
    setAlertSoundEnabled(prev => {
      const newValue = !prev;
      localStorage.setItem('alertSoundEnabled', String(newValue));
      return newValue;
    });
  }, []);

  const refreshData = useCallback(async () => {
    setIsRefreshing(true);
    const newData = fetchPortData();
    setData(newData);
    setLastRefresh(new Date());
    
    // Attempt AI briefings — all three in parallel
    try {
      const [execBriefing, opsBriefing, svcBriefing] = await Promise.all([
        getAIBriefing(newData),
        getOperationsBriefing(newData),
        getServiceBriefing(newData),
      ]);
      setAiBriefing(execBriefing);
      setOperationsBriefing(opsBriefing);
      setServiceBriefing(svcBriefing);
    } catch (err) {
      console.warn("AI briefing failed", err);
    }
    
    setTimeout(() => setIsRefreshing(false), 500);
  }, []);

  // Load alert sound preference from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('alertSoundEnabled');
    if (saved !== null) {
      setAlertSoundEnabled(saved === 'true');
    }
  }, []);

  // Persist acknowledged alerts to sessionStorage
  useEffect(() => {
    sessionStorage.setItem('acknowledgedAlerts', JSON.stringify([...acknowledgedAlerts]));
  }, [acknowledgedAlerts]);

  // Load acknowledged alerts from sessionStorage
  useEffect(() => {
    const saved = sessionStorage.getItem('acknowledgedAlerts');
    if (saved) {
      try {
        const alertIds = JSON.parse(saved);
        setAcknowledgedAlerts(new Set(alertIds));
      } catch (err) {
        console.warn('Failed to load acknowledged alerts', err);
      }
    }
  }, []);

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, [refreshData]);

  // Computed alert lists (filter by severity and acknowledgment status)
  const criticalAlerts = data?.activeAlerts.filter(
    a => a.severity === AlertSeverity.CRITICAL && !acknowledgedAlerts.has(a.id)
  ) || [];

  const warningAlerts = data?.activeAlerts.filter(
    a => a.severity === AlertSeverity.WARNING && !dismissedWarnings.has(a.id)
  ) || [];

  const infoAlerts = data?.activeAlerts.filter(
    a => a.severity === AlertSeverity.INFO
  ) || [];

  // Alert sound effect
  useAlertSound({
    enabled: alertSoundEnabled,
    criticalAlerts,
    warningAlerts,
  });

  if (!data) return <div className="h-screen w-full flex items-center justify-center text-blue-500 font-bold text-xl animate-pulse">PSA PORT COMMAND CENTER LOADING...</div>;

  // Parse structured intelligence into 3 sections.
  // Tries multiple strategies to handle varying LLM output formats.
  const parseBriefing = (raw: string): [string | null, string | null, string | null] => {
    if (!raw) return [null, null, null];

    // Strategy 1: expected "LABEL: text || LABEL: text || LABEL: text" format
    const pipeParts = raw.split(/\s*\|\|\s*/);
    if (pipeParts.length === 3) {
      return pipeParts.map(p => p.replace(/^[A-Z_]+:\s*/, '').trim()) as [string, string, string];
    }

    // Strategy 2: model skipped || but kept LABEL: prefixes (≥6 uppercase chars before colon)
    // Matches e.g. SHIFT_STATUS: ... EQUIPMENT_ALERT: ... DISPATCH_ACTION: ...
    const labelRe = /[A-Z][A-Z_]{5,}:/g;
    const positions: { idx: number; end: number }[] = [];
    let m: RegExpExecArray | null;
    while ((m = labelRe.exec(raw)) !== null) {
      positions.push({ idx: m.index, end: m.index + m[0].length });
    }
    if (positions.length >= 3) {
      const parts = positions.slice(0, 3).map((pos, i) => {
        const start = pos.end;
        const end = i + 1 < positions.length ? positions[i + 1].idx : raw.length;
        return raw.slice(start, end).trim();
      });
      return parts as [string, string, string];
    }

    // Strategy 3: numbered list "1. text 2. text 3. text"
    const sentences = raw.split(/\d\.\s+(?:\*\*[^*]+\*\*:?\s*)?/);
    if (sentences.length >= 4) {
      return sentences.slice(1, 4).map(s => s.replace(/\s*\d+\.\s*$/, '').trim()) as [string, string, string];
    }

    return [raw, null, null];
  };

  const activeBriefing = activeTab === 'executive' ? aiBriefing : activeTab === 'operations' ? operationsBriefing : serviceBriefing;
  const intelligenceParts = parseBriefing(activeBriefing);

  const sectionLabels = activeTab === 'executive'
    ? ['Overall Status', 'Critical Bottleneck', 'Immediate Action']
    : activeTab === 'operations'
    ? ['Shift Status', 'Equipment Alert', 'Dispatch Action']
    : ['Service Health', 'Dependency Risk', 'Remediation Step'];

  return (
    <>
      {/* Critical Alert Modal - Renders on top of everything */}
      {criticalAlerts.length > 0 && (
        <AlertModal
          alert={criticalAlerts[0]}
          onAcknowledge={handleAcknowledge}
        />
      )}

      {/* Alert Drawer */}
      <AlertDrawer
        isOpen={isAlertDrawerOpen}
        onClose={() => setIsAlertDrawerOpen(false)}
        alerts={data?.activeAlerts || []}
        onAcknowledge={handleAcknowledge}
        onDismissWarning={handleDismissWarning}
      />

      <div className="h-screen w-full flex flex-col p-4 md:p-6 bg-[#0c0f14] overflow-hidden">
      {/* Global Header */}
      <header className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center font-black text-2xl shadow-lg shadow-blue-500/20">PSA</div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white uppercase">Port Command Center</h1>
          </div>
        </div>

        <nav className="flex items-center glass-panel p-0.5 rounded-lg">
          <button
            onClick={() => setActiveTab('executive')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${activeTab === 'executive' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Executive Overview
          </button>
          <button
            onClick={() => setActiveTab('operations')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${activeTab === 'operations' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Operations Command
          </button>
          <button
            onClick={() => setActiveTab('service-tree')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${activeTab === 'service-tree' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            TOS Service Analyzer
          </button>
        </nav>

        <div className="flex items-center gap-6">
            {/* Shift Context Badge */}
            {(() => {
                const h = new Date().getHours();
                const shiftName = h >= 7 && h < 15 ? 'Day' : h >= 15 && h < 23 ? 'Swing' : 'Night';
                const shiftColor = shiftName === 'Day' ? '#f59e0b' : shiftName === 'Swing' ? '#f97316' : '#818cf8';
                return (
                    <div className="hidden lg:flex items-center gap-1 text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border"
                        style={{ color: shiftColor, borderColor: shiftColor + '40', backgroundColor: shiftColor + '15' }}>
                        <span className="w-1 h-1 rounded-full animate-pulse" style={{ backgroundColor: shiftColor }} />
                        {shiftName} Shift
                    </div>
                );
            })()}
            <div className="text-right hidden lg:block">
                <p className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">Last Refresh</p>
                <p className="text-xs font-mono text-slate-300">{lastRefresh.toLocaleTimeString()}</p>
            </div>
            
            {/* Alert Notification Badge */}
            <AlertNotificationBadge 
              count={infoAlerts.length} 
              onClick={() => setIsAlertDrawerOpen(true)}
              hasUnacknowledgedCritical={criticalAlerts.length > 0}
            />
            
            {/* Sound Toggle */}
            <SoundToggle enabled={alertSoundEnabled} onToggle={toggleAlertSound} />
            
            <button 
                onClick={refreshData}
                disabled={isRefreshing}
                className={`p-3 rounded-full glass-panel hover:bg-slate-700 transition-all ${isRefreshing ? 'animate-spin' : ''}`}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/></svg>
            </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
        {/* Automated Intelligence Summary — single panel, 3 labelled sections */}
        <div className="glass-panel rounded-xl border border-slate-800/60 mb-3 overflow-hidden animate-[slideIn_0.5s_ease-out] shrink-0">
          {/* Header */}
          <div className="flex items-center gap-2 px-4 py-2 border-b border-slate-800/60 bg-slate-900/40">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-400 flex-shrink-0"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
            <span className="text-[9px] font-black text-white uppercase tracking-widest">Automated Intelligence Summary</span>
            <span className="ml-auto text-[9px] font-bold text-slate-400 uppercase tracking-wider">Powered by Splunk</span>
          </div>
          {/* 3 sections — border-l-4 on each acts as the colour accent and section divider */}
          <div className="grid grid-cols-3">
            {([
              {
                label: sectionLabels[0],
                text: intelligenceParts[0],
                borderClass: 'border-cyan-500',
                bgClass: 'bg-cyan-500/5',
                textClass: 'text-cyan-400',
                icon: <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>,
              },
              {
                label: sectionLabels[1],
                text: intelligenceParts[1],
                borderClass: 'border-amber-500',
                bgClass: 'bg-amber-500/5',
                textClass: 'text-amber-400',
                icon: <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>,
              },
              {
                label: sectionLabels[2],
                text: intelligenceParts[2],
                borderClass: 'border-green-500',
                bgClass: 'bg-green-500/5',
                textClass: 'text-green-400',
                icon: <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>,
              },
            ]).map(card => (
              <div key={card.label} className={`border-l-4 ${card.borderClass} ${card.bgClass} px-4 py-3 flex flex-col gap-1.5`}>
                <div className="flex items-center gap-1.5">
                  <span className={card.textClass}>{card.icon}</span>
                  <span className={`text-[9px] font-black uppercase tracking-widest ${card.textClass}`}>{card.label}</span>
                </div>
                {card.text ? (
                  <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">{card.text}</p>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="w-1 h-1 bg-slate-600 rounded-full animate-pulse" />
                    <span className="text-[10px] text-slate-600 italic">Analysing…</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Warning Alert Banner */}
        <div className="shrink-0">
          <AlertBanner
            warnings={warningAlerts}
            onDismiss={handleDismissWarning}
          />
        </div>

        {/* View Switcher */}
        <div className="flex-1 min-h-0 overflow-y-auto">
            {activeTab === 'executive' ? (
                <ExecutiveDashboard data={data} />
            ) : activeTab === 'operations' ? (
                <OperationsCommand data={data} />
            ) : (
                <ServiceDependencyTree data={data} />
            )}
        </div>
      </main>

      <footer className="mt-4 pt-4 border-t border-slate-800 flex justify-between items-center text-[10px] text-slate-500 uppercase font-bold tracking-widest">
        <div>© 2026 PSA Singapore - Operational Technology Division</div>
        <div className="flex gap-4">
            <span className="flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-slate-500" /> SECURE CONTEXT</span>
            <span className="flex items-center gap-1"><span className="w-1 h-1 rounded-full bg-slate-500" /> API: v2.4.1-stable</span>
        </div>
      </footer>

      <style>{`
        @keyframes slideIn {
            from { transform: translateX(-20px); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
    </>
  );
};

export default App;
