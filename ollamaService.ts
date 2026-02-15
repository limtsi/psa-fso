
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
