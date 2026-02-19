# PSA Port Command Center Dashboard - Implementation Plan

> **⚠️ ARCHIVED DOCUMENT**  
> This was the original planning document from project inception.  
> The project has evolved significantly since this was written.  
> **Current documentation:** See README.md, CLAUDE.md, and files in `documentation/` folder.  
> **Key change:** Project now uses local Ollama (qwen3:8b) instead of Gemini API.

---

# Original Implementation Plan

## 1. Objective
Create a high-fidelity, React-based Command Center dashboard that mimics the visual language and functional depth of Splunk ITSI Glass Tables, specifically tailored for PSA Singapore's port operations (Berth Ops, Container Handling, Terminal Ops, IT/OT).

## 2. Design Philosophy
- **Splunk Aesthetics:** Dark mode by default, high-contrast status colors (Semantic Red/Amber/Green), and "Glass Table" layout (schematic/map-based visualization).
- **Real-time Simulation:** Data will update every 10-30 seconds to simulate a live operational environment.
- **Contextual Intelligence:** Integration with Gemini API to provide automated shift summaries and incident remediation suggestions.

## 3. Component Architecture
- **Global Header:** Time-to-next-refresh, System Status, and Quick Navigation between C-Level and Ops views.
- **KPI Matrix:** A sidebar/top-bar of critical metrics with threshold-based color coding.
- **Executive Overview (C-Level):** 
    - Radial gauges for "Overall Port Health".
    - Recharts for "Vessel Waiting Time" and "Throughput" trends.
    - Financial impact estimation based on current delays.
- **Operations Command (Ops Manager):**
    - Schematic "Glass Table" of a terminal (e.g., Pasir Panjang).
    - AGV Heatmap and Crane Performance Matrix.
    - Incident Triage Board with AI-assisted recommendations.

## 4. Technical Stack
- **React 18 & TypeScript:** Robust application framework.
- **Tailwind CSS:** For custom "Glass" UI effects and layout.
- **Recharts & D3:** Data visualization for trends and complex relationships.
- **Gemini API:** To analyze current metrics and provide natural language insights for the "Shift Briefing" feature.

## 5. Mock Data Strategy
- Randomized but realistic ranges for KPIs (MPH: 20-35, Crane Avail: 85-100%, etc.).
- Simulated "Incidents" that trigger threshold alerts.
