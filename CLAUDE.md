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
npm run test         # Run Vitest test suite
npm run test:ui      # Run Vitest with UI
npm run test:coverage # Run tests with coverage report

# Startup/shutdown scripts (manages both Ollama and Vite dev server)
./scripts/startup.sh     # Start Ollama + dev server
./scripts/shutdown.sh    # Stop both gracefully
```

Testing uses Vitest with React Testing Library and happy-dom. Config in `vitest.config.ts`, setup in `test/setup.ts`. Tests live under `test/`.

## Architecture

### Dual-View Dashboard
The app has two main views toggled via `activeTab` state in `App.tsx`:
- **Executive Dashboard** (`components/ExecutiveDashboard.tsx`) — C-level overview with: Overall Port Health semi-circle gauge + 24-hour area chart; 2×2 grid of stat cards (Daily TEU bar chart, Transshipment area chart, Avg Dwell Time area chart, Revenue Risk area chart) each with 24-hour history; TOS subsystem health panel; Equipment Fleet Summary; Digital Infrastructure; Service KPI grid
- **Operations Command** (`components/OperationsCommand.tsx`) — Ops manager view with a terminal "Glass Table" schematic showing berth occupancy, quay cranes, AGV corridor with charging stations, yard blocks (with dwell time, reefer monitoring, 5G indicators), equipment fleet strip with donut rings, digital infrastructure health, live event feed, GTOS subsystem health, and AI intelligence panel. Per-finger filtering via Tuas Finger selector.

### Data Flow
- `App.tsx` manages all top-level state, orchestrates a 30-second refresh interval, and owns alert state management (acknowledge, dismiss, sound toggle)
- `services/mockData.ts` generates randomized but realistic port metrics (no backend)
- `ollamaService.ts` calls local Ollama REST API (`http://localhost:11434/api/generate`, model `qwen3:8b`) with current metrics to produce natural language shift briefings
- Data flows down as props: `App → ExecutiveDashboard | OperationsCommand`
- Alert state persisted: acknowledged alerts to `sessionStorage`, sound preference to `localStorage`

### Alert System
Multi-tier alert notification system layered in `App.tsx`:
- **AlertModal** (`components/AlertModal.tsx`) — full-screen modal for critical alerts, requires acknowledgment to dismiss
- **AlertBanner** (`components/AlertBanner.tsx`) — warning strip below intelligence banner, auto-reappears after 5 min if not resolved
- **AlertDrawer** (`components/AlertDrawer.tsx`) — slide-out panel listing all alerts with severity filtering
- **AlertNotificationBadge** (`components/AlertNotificationBadge.tsx`) — bell icon in header with count; red indicator when unacknowledged critical alerts exist
- **SoundToggle** (`components/SoundToggle.tsx`) — mute/unmute control in header
- **useAlertSound** (`hooks/useAlertSound.ts`) — Web Audio API hook; critical = 880Hz repeating beep, warning = 440Hz single tone

### Key Files
- `types.ts` — All TypeScript interfaces and enums (`PortData`, `KpiMetric`, `QuayCraneMetric`, `Alert`, `HealthStatus`, `BerthSlot`, `OperationalEvent`, `ContainerFlow`, etc.)
- `constants.tsx` — Color constants and SVG icon components (Ship, Crane, Alert, Activity, Server)
- `components/KpiCard.tsx` — Reusable metric card with status coloring and sparkline charts
- `hooks/useAlertSound.ts` — Alert sound effects via Web Audio API
- `scripts/startup.sh` / `scripts/shutdown.sh` — App lifecycle scripts

### History Data Pattern (`services/mockData.ts`)
A `makeHistory()` helper (defined at top of `fetchPortData()`) generates 24-point hourly arrays via random walk, clamped to a realistic range, last point anchored to current value. Used for:
- `PortData.healthHistory` — overall port health % (24 pts)
- `PortData.revenueHistory` — revenue risk in $k (24 pts)
- `ContainerFlow.teuHistory` — TEU volume in thousands (24 pts, displayed as 8-bar chart sampled every 3hr)
- `ContainerFlow.transshipHistory` — transshipment % (24 pts)
- `ContainerFlow.dwellHistory` — avg dwell time in hours (24 pts)

**Critical**: `makeHistory` must be declared at the TOP of `fetchPortData()` before any usage. Similarly all variables used as history inputs (e.g. `avgDwellTime`, `revenueImpact`) must be extracted as named `const` before calling `makeHistory` — do not reference inline return-object values.

### Executive Dashboard chart conventions
- X-axis time formatter: `hrFormatter` — converts `"HH:00"` → `"0hr"` / `"6hrs"` / `"12hrs"` / `"18hrs"` (defined as named const above the component)
- Tooltip style: `chartTooltipStyle` / `chartItemStyle` (shared consts above component)
- Area charts: gradient fill via `<defs><linearGradient>`, colour matches card accent
- Daily TEU uses `BarChart` (8 bars, every 3hrs: `.filter((_, i) => i % 3 === 0)`); all others use `AreaChart`
- Reference lines: Daily TEU at 120k target; Avg Dwell Time at 3.5h target (both amber dashed)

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
- `documentation/alert-system-implementation.md` — Alert system architecture and implementation
- `documentation/alert-system-user-guide.md` — Alert system user guide
- `documentation/ui-review.md` — UI/UX review document

## Conventions

- **Dark theme throughout** — background `#0c0f14`, panels `#1e293b`, glass-morphism via `backdrop-filter: blur`
- **Status color coding** — `HealthStatus` enum (CRITICAL/WARNING/STABLE/UNKNOWN) drives red/amber/green styling consistently across all components
- **Inline Tailwind** — styling is done with Tailwind utility classes directly in JSX; custom CSS animations (slideIn, pulse, driveIn, driveOut) defined in component style blocks
- **Functional components only** — all components use hooks (useState, useEffect, useCallback)
- **Port domain terminology** — GMPH (Gross Moves Per Hour), STS (Ship-to-Shore cranes), ARMG (Automated Rail-Mounted Gantry), AGV (Automated Guided Vehicle), SOC (State of Charge), Tuas Fingers 1-4
