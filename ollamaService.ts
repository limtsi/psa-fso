
import { PortData, HealthStatus } from "./types";

const OLLAMA_URL = "http://localhost:11434/api/generate";
const MODEL = "qwen3:8b";

export const getAIBriefing = async (data: PortData): Promise<string> => {
  const prompt = `
    Act as a senior Splunk ITSI analyst for PSA Singapore.
    Based on the following real-time data, provide a concise 3-sentence shift briefing.

    Overall Port Health: ${data.overallHealth.toFixed(1)}%
    Revenue Impact: $${data.revenueImpact.toFixed(0)}
    Critical Alerts: ${data.activeAlerts.map(a => a.message).join(', ')}
    KPI Highlights: ${data.categories.map(c => `${c.name} (${c.health}%)`).join('; ')}

    Format (respond with ONLY this structure, no markdown, one sentence each):
    OVERALL_STATUS: [sentence] || CRITICAL_BOTTLENECK: [sentence] || IMMEDIATE_ACTION: [sentence]

    /no_think
  `;

  try {
    const response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        prompt,
        stream: false,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama returned ${response.status}`);
    }

    const result = await response.json();
    return result.response?.trim() || "Unable to generate AI briefing at this time.";
  } catch (error) {
    console.error("Ollama Error:", error);
    return "Operational intelligence currently unavailable. Ensure Ollama is running.";
  }
};

export const getOperationsBriefing = async (data: PortData): Promise<string> => {
  const h = new Date().getHours();
  const shiftName = h >= 7 && h < 15 ? 'Day' : h >= 15 && h < 23 ? 'Swing' : 'Night';
  const stsOp = data.quayCranes.filter(c => c.status !== HealthStatus.CRITICAL).length;
  const stsTotal = data.quayCranes.length;
  const avgGmph = stsTotal > 0
    ? (data.quayCranes.reduce((s, c) => s + c.gmph, 0) / stsTotal).toFixed(1)
    : 'N/A';

  const prompt = `
    Act as a PSA Tuas Port shift supervisor providing a real-time operations briefing.

    Shift: ${shiftName}
    STS Cranes: ${stsOp}/${stsTotal} operational, avg GMPH ${avgGmph} (target 30)
    AGV Fleet: ${data.agvFleet.inMission}/${data.agvFleet.total} in mission, ${data.agvFleet.charging} charging, avg SOC ${data.agvFleet.avgBattery.toFixed(0)}%
    TOS Subsystems: ${data.tosHealth.subsystems.map(s => `${s.name}: ${s.metric}${s.metricUnit}`).join(' | ')}
    Active Alerts: ${data.activeAlerts.map(a => a.message).join('; ') || 'None'}

    Format (one sentence each, no markdown, use equipment IDs where relevant):
    SHIFT_STATUS: [current shift operational posture] || EQUIPMENT_ALERT: [most critical equipment issue right now] || DISPATCH_ACTION: [specific crew action needed in next 30 minutes]

    /no_think
  `;

  try {
    const response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, prompt, stream: false }),
    });
    if (!response.ok) throw new Error(`Ollama returned ${response.status}`);
    const result = await response.json();
    return result.response?.trim() || "Unable to generate operations briefing at this time.";
  } catch (error) {
    console.error("Ollama Error:", error);
    return "Operational intelligence currently unavailable. Ensure Ollama is running.";
  }
};

export const getServiceBriefing = async (data: PortData): Promise<string> => {
  const nodes = data.serviceTree.nodes;
  const criticalNodes = nodes.filter(n => n.status === HealthStatus.CRITICAL);
  const tierScore = (tier: number) => {
    const tierNodes = nodes.filter(n => n.tier === tier);
    if (tierNodes.length === 0) return 'N/A';
    return Math.round(tierNodes.reduce((s, n) => s + n.healthScore, 0) / tierNodes.length) + '%';
  };

  const prompt = `
    Act as a PSA IT systems engineer analysing TOS service dependency health for Tuas Port.

    Critical service nodes: ${criticalNodes.map(n => n.label).join(', ') || 'None'}
    Tier health — Business: ${tierScore(1)} | Ops: ${tierScore(2)} | TOS: ${tierScore(3)} | Infra: ${tierScore(4)}
    TOS Subsystems: ${data.tosHealth.subsystems.map(s => `${s.name} (${s.status})`).join(' | ')}
    Infrastructure domains: ${data.infraHealth.nodes.map(n => `${n.name}: ${n.metric}${n.metricUnit}`).join(' | ')}

    Format (one sentence each, no markdown):
    SERVICE_HEALTH: [overall service dependency posture] || DEPENDENCY_RISK: [highest-risk dependency chain or cascade risk] || REMEDIATION_STEP: [specific technical action to restore or protect service health]

    /no_think
  `;

  try {
    const response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, prompt, stream: false }),
    });
    if (!response.ok) throw new Error(`Ollama returned ${response.status}`);
    const result = await response.json();
    return result.response?.trim() || "Unable to generate service briefing at this time.";
  } catch (error) {
    console.error("Ollama Error:", error);
    return "Service intelligence currently unavailable. Ensure Ollama is running.";
  }
};

export const getFingerBriefing = async (data: PortData, fingerNum: string): Promise<string> => {
  const fingerCranes = data.quayCranes.filter(qc => qc.id.startsWith(`STS-${fingerNum}`));
  const fingerYardCranes = data.yardCranes.filter(yc => yc.blockId.startsWith(`T${fingerNum}`));
  const avgGmph = fingerCranes.length > 0
    ? (fingerCranes.reduce((s, c) => s + c.gmph, 0) / fingerCranes.length).toFixed(1)
    : 'N/A';
  const criticalCranes = fingerCranes.filter(c => c.status === HealthStatus.CRITICAL).length;
  const fingerAlerts = data.activeAlerts.filter(a =>
    a.relatedEquipment?.includes(`-${fingerNum}`) || a.message?.includes(`T${fingerNum}`)
  );
  const yardDensities = fingerYardCranes.length > 0
    ? Array.from({ length: 4 }, (_, i) => {
        const block = i + 1;
        const density = 65 + block * 7;
        return `T${fingerNum}${block}: ${density}%`;
      }).join(', ')
    : 'N/A';

  const prompt = `
    Act as a PSA Tuas Port shift supervisor for Finger ${fingerNum}.
    Give a single concise sentence (max 25 words) of the most critical operational action needed right now.

    Finger ${fingerNum} Status:
    - STS Cranes: ${fingerCranes.length} total, ${criticalCranes} critical, avg GMPH: ${avgGmph} (target: 30)
    - AGV Fleet: ${data.agvFleet.inMission}/${data.agvFleet.total} in mission, avg SOC ${data.agvFleet.avgBattery.toFixed(0)}%
    - Yard Block Densities: ${yardDensities}
    - Active Alerts: ${fingerAlerts.length > 0 ? fingerAlerts.map(a => a.message).join('; ') : 'None'}
    - Port Health: ${data.overallHealth.toFixed(1)}%

    Respond with one direct operational recommendation only. No preamble.
    /no_think
  `;

  try {
    const response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, prompt, stream: false }),
    });
    if (!response.ok) throw new Error(`Ollama returned ${response.status}`);
    const result = await response.json();
    return result.response?.trim() || "No recommendation available.";
  } catch (error) {
    console.error("Ollama Error:", error);
    return "Operational intelligence unavailable. Ensure Ollama is running.";
  }
};
