# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

PSA Port Command Center — a React + TypeScript dashboard mimicking Splunk ITSI Glass Tables for PSA Singapore port operations monitoring. Built with Vite, styled with Tailwind CSS (loaded via CDN in index.html), and uses Recharts for data visualization. Uses local Ollama (qwen3:8b) for AI-powered shift briefings.

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Start dev server at http://localhost:3000
npm run build        # Production build to dist/
npm run preview      # Preview production build locally

# Startup/shutdown scripts (manages both Ollama and Vite dev server)
./scripts/startup.sh     # Start Ollama + dev server
./scripts/shutdown.sh    # Stop both gracefully
```

No test framework or linter is currently configured.

## Architecture

### Dual-View Dashboard
The app has two main views toggled via `activeTab` state in `App.tsx`:
- **Executive Dashboard** (`components/ExecutiveDashboard.tsx`) — C-level overview with health gauges, revenue impact, throughput charts, KPI grid, and alert tables
- **Operations Command** (`components/OperationsCommand.tsx`) — Ops manager view with a terminal "Glass Table" schematic showing berth occupancy, quay cranes, AGV corridor with charging stations, yard blocks (with dwell time, reefer monitoring, 5G indicators), equipment fleet strip with donut rings, digital infrastructure health, live event feed, GTOS subsystem health, and AI intelligence panel. Per-finger filtering via Tuas Finger selector.

### Data Flow
- `App.tsx` manages all top-level state and orchestrates a 30-second refresh interval
- `services/mockData.ts` generates randomized but realistic port metrics (no backend)
- `ollamaService.ts` calls local Ollama REST API (`http://localhost:11434/api/generate`, model `qwen3:8b`) with current metrics to produce natural language shift briefings
- Data flows down as props: `App → ExecutiveDashboard | OperationsCommand`

### Key Files
- `types.ts` — All TypeScript interfaces and enums (`PortData`, `KpiMetric`, `QuayCraneMetric`, `Alert`, `HealthStatus`, `BerthSlot`, `OperationalEvent`, etc.)
- `constants.tsx` — Color constants and SVG icon components (Ship, Crane, Alert, Activity, Server)
- `components/KpiCard.tsx` — Reusable metric card with status coloring and sparkline charts
- `scripts/startup.sh` / `scripts/shutdown.sh` — App lifecycle scripts

### Environment
- Requires Ollama running locally with `qwen3:8b` model installed
- Path alias: `@` maps to project root

### Tuas Finger Operational Status
- **Finger 2 & 3** — Operational, with live data (STS cranes, AGVs, yard blocks)
- **Finger 1 & 4** — Future placement (shows dashed outlines of planned infrastructure)

## Naming Conventions

### Equipment IDs
- **STS (Quay Cranes):** `STS-[Finger][Block][Crane]` — e.g. `STS-211` = Finger 2, Block 1, Crane 1. Each yard block has 4 STS cranes (1-4).
- **ARMG (Yard Cranes):** `ARMG-[Finger][Block]-[Seq]` — e.g. `ARMG-21-1` = Finger 2, Block 1, Crane 1. Each yard block has 2 ARMG cranes.
- **AGV:** `AGV-[3-digit seq]` — e.g. `AGV-001`. Sequential numbering since AGVs move freely across blocks and fingers.

### Yard Blocks
- `T[Finger][Block]` — e.g. `T21` = Finger 2, Block 1
- Block 1 is the entrance (leftmost), Block 4 is furthest (rightmost)

## AGV Transport Corridor
- 4 lanes: 2 inbound (blue, L→R from entrance toward Block 4) + 2 outbound (amber, R→L back to entrance)
- AGV count per lane scales with fleet utilization (0-4 per lane)
- 18 charging stations (ABB 450kW fast-charge) visualized near Block 1 entrance

## Berth Slots
- `B[Finger][Position]` — e.g. `B21` = Finger 2, Berth 1
- 4 berths per finger, mapped to yard block positions
- Statuses: occupied (working), arriving, departing, vacant

## Operations Command Section Titles
- All section titles use consistent style: `text-[10px] font-black text-white uppercase tracking-widest`
- Sections: Berth Occupancy, Quay Cranes, AGV Transport Corridor & Charging, Yard Storage Blocks, Equipment Fleet Summary, Digital Infrastructure

## Documentation
- `documentation/executive-overview-design.md` — Executive Dashboard design doc
- `documentation/operations-command-design.md` — Operations Command design doc

## Conventions

- **Dark theme throughout** — background `#0c0f14`, panels `#1e293b`, glass-morphism via `backdrop-filter: blur`
- **Status color coding** — `HealthStatus` enum (CRITICAL/WARNING/STABLE/UNKNOWN) drives red/amber/green styling consistently across all components
- **Inline Tailwind** — styling is done with Tailwind utility classes directly in JSX; custom CSS animations (slideIn, pulse, driveIn, driveOut) defined in component style blocks
- **Functional components only** — all components use hooks (useState, useEffect, useCallback)
- **Port domain terminology** — GMPH (Gross Moves Per Hour), STS (Ship-to-Shore cranes), ARMG (Automated Rail-Mounted Gantry), AGV (Automated Guided Vehicle), SOC (State of Charge), Tuas Fingers 1-4
