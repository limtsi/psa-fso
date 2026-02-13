
import { PortData } from "./types";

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

    Format:
    1. Overall Status
    2. Critical bottleneck
    3. Immediate action recommendation.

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
