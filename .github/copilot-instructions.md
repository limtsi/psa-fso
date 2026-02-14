# Copilot Instructions for PSA Port Command Center

## Project Overview

React + TypeScript dashboard mimicking Splunk ITSI Glass Tables for PSA Singapore port operations monitoring. Built with Vite, styled with Tailwind CSS (CDN), uses Recharts for visualization, and local Ollama (qwen3:8b) for AI-powered shift briefings.

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Start dev server at http://localhost:3000
npm run build        # Production build to dist/
npm run preview      # Preview production build locally

# Lifecycle scripts (manages both Ollama and Vite dev server)
./scripts/startup.sh     # Start Ollama + dev server
./scripts/shutdown.sh    # Stop both gracefully
```

**No test framework or linter is currently configured.**

## Architecture

### Dual-View Dashboard

Two main views toggled via `activeTab` state in `App.tsx`:

- **Executive Dashboard** (`components/ExecutiveDashboard.tsx`) — C-level overview with health gauges, revenue impact, throughput charts, KPI grid, and alert tables
- **Operations Command** (`components/OperationsCommand.tsx`) — Operations manager view with terminal-style "Glass Table" schematic showing:
  - Berth occupancy with vessel progress
  - Quay cranes (STS) with GMPH metrics
  - AGV corridor (4 lanes: 2 inbound blue, 2 outbound amber) + 18 charging stations
  - Yard blocks with dwell time, reefer monitoring, 5G indicators
  - Equipment fleet summary with donut rings
  - Digital infrastructure health
  - Live event feed and GTOS subsystem health
  - AI intelligence panel with shift briefings

### Data Flow

```
App.tsx (state orchestrator, 30s refresh interval)
  ↓
  ├─ services/mockData.ts (generates realistic port metrics, no backend)
  ├─ ollamaService.ts (calls local Ollama REST API for AI briefings)
  └─ Data flows down as props → ExecutiveDashboard | OperationsCommand
```

### Key Files

- **`types.ts`** — All TypeScript interfaces and enums (`PortData`, `KpiMetric`, `QuayCraneMetric`, `Alert`, `HealthStatus`, `BerthSlot`, `OperationalEvent`, etc.)
- **`constants.tsx`** — Color constants and SVG icon components (Ship, Crane, Alert, Activity, Server)
- **`components/KpiCard.tsx`** — Reusable metric card with status coloring and sparkline charts
- **`scripts/startup.sh` / `scripts/shutdown.sh`** — App lifecycle management

### Dependencies

- **Ollama** — Required for AI briefings. Must be running locally with `qwen3:8b` model installed
- **Tailwind CSS** — Loaded via CDN in `index.html` (not npm dependency)
- **Path alias:** `@` maps to project root (configured in `vite.config.ts`)

## Port Domain Conventions

### Equipment Naming

- **STS (Ship-to-Shore Cranes):** `STS-[Finger][Block][Crane]`  
  Example: `STS-211` = Finger 2, Block 1, Crane 1  
  Each yard block has 4 STS cranes (1-4)

- **ARMG (Automated Rail-Mounted Gantry):** `ARMG-[Finger][Block]-[Seq]`  
  Example: `ARMG-21-1` = Finger 2, Block 1, Crane 1  
  Each yard block has 2 ARMG cranes

- **AGV (Automated Guided Vehicle):** `AGV-[3-digit seq]`  
  Example: `AGV-001`  
  Sequential numbering (AGVs move freely across blocks/fingers)

### Yard Blocks

`T[Finger][Block]` — Example: `T21` = Finger 2, Block 1  
Block 1 is the entrance (leftmost), Block 4 is furthest (rightmost)

### Berth Slots

`B[Finger][Position]` — Example: `B21` = Finger 2, Berth 1  
4 berths per finger, mapped to yard block positions  
Statuses: `occupied` (working), `arriving`, `departing`, `vacant`

### Operational Status

- **Fingers 2 & 3** — Operational, with live data (STS cranes, AGVs, yard blocks)
- **Fingers 1 & 4** — Future placement (dashed outlines of planned infrastructure)

### AGV Transport Corridor

4 lanes:
- 2 inbound (blue, L→R from entrance toward Block 4)
- 2 outbound (amber, R→L back to entrance)
- AGV count per lane scales with fleet utilization (0-4 per lane)
- 18 ABB 450kW fast-charge stations visualized near Block 1 entrance

### Port Terminology

- **GMPH** — Gross Moves Per Hour (container handling rate)
- **STS** — Ship-to-Shore cranes (quay cranes)
- **ARMG** — Automated Rail-Mounted Gantry cranes (yard cranes)
- **AGV** — Automated Guided Vehicle
- **SOC** — State of Charge (battery level)
- **TEU** — Twenty-foot Equivalent Unit (container measurement)
- **Dwell Time** — Time containers remain in yard before pickup
- **Reefer** — Refrigerated container requiring power connection

## Code Conventions

### Styling

- **Dark theme throughout:** background `#0c0f14`, panels `#1e293b`
- **Glass morphism:** `backdrop-filter: blur` effects
- **Status colors:** `HealthStatus` enum (`CRITICAL`/`WARNING`/`STABLE`/`UNKNOWN`) drives red/amber/green styling consistently
- **Inline Tailwind:** All styling via Tailwind utility classes in JSX
- **Custom animations:** `slideIn`, `pulse`, `driveIn`, `driveOut` defined in component `<style>` blocks

### Component Style

- **Functional components only** — All use hooks (`useState`, `useEffect`, `useCallback`)
- **Operations Command section titles** — Consistent style: `text-[10px] font-black text-white uppercase tracking-widest`

### Type Safety

All port data structures are defined in `types.ts`. Use these interfaces for type safety:
- `PortData` (root data structure)
- `KpiMetric`, `QuayCraneMetric`, `YardCraneMetric`
- `BerthSlot`, `OperationalEvent`, `Alert`
- `TosHealth`, `InfraHealth`, `ContainerFlow`
- `HealthStatus` enum

## Documentation

- `documentation/executive-overview-design.md` — Executive Dashboard design specs
- `documentation/operations-command-design.md` — Operations Command design specs
- `CLAUDE.md` — Claude AI assistant guidance (similar content to this file)
