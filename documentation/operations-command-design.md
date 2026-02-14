# Operations Command Dashboard — Design Document

**Project:** PSA Port Command Center (Proof of Value)
**Prepared for:** PSA Singapore
**Version:** 1.0
**Date:** February 2026

---

## 1. Purpose

The Operations Command dashboard is designed for port operations managers and shift supervisors who need real-time, per-finger visibility into automated equipment, vessel operations, and infrastructure health. While the Executive Overview provides aggregate, port-wide metrics for senior leadership, the Operations Command delivers granular, actionable data at the individual crane, AGV, and yard block level.

The dashboard models a "Glass Table" control room schematic — inspired by Splunk ITSI Glass Tables — where operators can visually track the physical flow of containers from quayside berth through AGV transport corridor to yard storage blocks.

> **Note on data:** All values displayed in the current Proof of Value are **simulated**. Metric ranges and thresholds are inspired by publicly available PSA Tuas Port operational benchmarks. In a production deployment, these would be replaced by live feeds from PSA's GTOS, SCADA systems, 5G network telemetry, and the Solace PubSub+ event broker.

---

## 2. Dashboard Layout

The Operations Command is arranged as a two-column layout with a sub-header:

| Area | Section | Purpose |
|------|---------|---------|
| Sub-header | Finger Selector + Shift Context | Switch between Tuas Fingers 1–4; shows current shift and time remaining |
| Left (9 cols) | Glass Table Automation Map | Visual schematic of berths → STS cranes → AGV corridor → yard blocks |
| Left (below map) | Equipment Fleet Strip | Per-finger STS/ARMG/AGV/Charging stats with donut rings |
| Left (below fleet) | Digital Infrastructure Strip | 6 infrastructure nodes with status and metrics |
| Right (3 cols) | Sidebar Diagnostics | AI insight, live event feed, GTOS health, quick actions |

---

## 3. Sub-Header

### 3.1 Finger Selector

Four buttons allow switching between Tuas Fingers 1–4. The selected finger determines all data shown on the dashboard.

- **Tuas Finger 2 and 3** — Operational, showing live data for all panels
- **Tuas Finger 1 and 4** — Future placement, showing dashed outlines of planned infrastructure positions

### 3.2 Shift Context

The right side of the sub-header displays real-time shift information computed from the system clock:

| Element | Description |
|---------|-------------|
| Finger Live indicator | Green pulsing dot confirming live data feed for the selected finger |
| Shift Name | Day (07:00–15:00, amber), Swing (15:00–23:00, orange), or Night (23:00–07:00, indigo) |
| Shift Window | Start and end time of the current shift |
| Time Remaining | Hours and minutes until shift handover |

PSA Tuas operates three 8-hour shifts per day. The shift label, colour, and countdown update automatically based on the current time.

---

## 4. Glass Table — Automation Map

The central panel is a dark schematic ("Glass Table") with a subtle grid overlay, representing the physical layout of a Tuas finger from quayside to yard. The flow reads top to bottom:

**Quayside (water side)** → **Berths** → **STS Cranes** → **AGV Transport Corridor** → **Yard Storage Blocks**

### 4.1 Berth Occupancy — Quayside

A horizontal strip of four berth slots (one per yard block position), showing:

| Field | Description | Example |
|-------|-------------|---------|
| Berth ID | `B[Finger][Position]` | B21 = Finger 2, Berth 1 |
| Vessel Name | Currently assigned vessel | "Ever Given" |
| Vessel Length | Length overall in metres | 380m |
| ETA / ETD | Estimated time of arrival and departure | ETA 04:32 / ETD 14:15 |
| Cargo Progress | Percentage of planned moves completed | 62% |
| Move Counter | Completed moves / total planned moves | 496/800 moves |
| Status | Current berth state | WORKING, ARRIVING, DEPARTING, or VACANT |
| Anchorage Queue | Vessels waiting at anchor (shown in header) | "12 vessels at anchorage" |

**Status colour coding:**

| Status | Colour | Meaning |
|--------|--------|---------|
| WORKING | Emerald/Green | Active cargo operations underway |
| ARRIVING | Blue | Vessel approaching or being berthed |
| DEPARTING | Amber | Vessel completing final moves, preparing to depart |
| VACANT | Grey | No vessel assigned — berth available |

**Cargo progress bar colour:** Blue (0–40%), Cyan (40–80%), Green (80–100%)

**Berth naming convention:** `B[Finger][Position]` — e.g., B21 through B24 for Finger 2, B31 through B34 for Finger 3. Each berth maps to one yard block position.

---

### 4.2 Quay Cranes (STS) — Ship-to-Shore

Grouped by yard block, four STS cranes per block (16 total per finger). Each crane is represented as a small card showing:

| Field | Description |
|-------|-------------|
| Crane ID | `STS-[Finger][Block][Crane]` — e.g., STS-211 |
| GMPH | Gross Moves Per Hour — real-time productivity |
| Status | Blue border = STABLE, Amber border = WARNING |
| Vessel Name | Displayed above each block group |
| Hover Tooltip | Shows GMPH and availability percentage |

**5G connectivity indicator:** Each block group has a signal-strength icon (4 bars) in the top-right corner showing the 5G network status for that zone. Hover reveals latency in milliseconds. Green = strong (4 bars, <8ms), Amber = moderate (3 bars).

**Crane naming convention:** `STS-[Finger][Block][Crane]` — 4 cranes per block, 4 blocks per finger. STS-211 through STS-214 = Finger 2, Block 1, Cranes 1–4.

---

### 4.3 AGV Transport Corridor

A horizontally animated corridor showing Automated Guided Vehicles moving between the quayside and yard:

| Element | Description |
|---------|-------------|
| 4 lanes | 2 inbound (blue, left-to-right) + 2 outbound (amber, right-to-left) |
| AGV count per lane | Scaled by fleet utilisation ratio (0–4 per lane) |
| AGV labels | Each animated vehicle shows its ID (e.g., AGV-001) |
| Lane labels | IN-1, IN-2, OUT-1, OUT-2 |
| Direction labels | "INBOUND →" and "← OUTBOUND" |
| Corridor header | "ENTRANCE (Block 1) ← AGV TRANSPORT CORRIDOR → (Block 4)" |
| Divider | Dashed line separating inbound and outbound lanes |
| 5G indicator | Signal-strength bars with hover latency tooltip |

**AGV animation:** Vehicles animate continuously using CSS keyframes (`driveIn` for inbound left-to-right, `driveOut` for outbound right-to-left). Speed and start delay are randomised per AGV.

**AGV density logic:** The number of AGVs per lane is derived from `data.agvFleet.inMission / data.agvFleet.total`, scaled to a maximum of 4 per lane with slight random variation.

**AGV naming convention:** `AGV-[3-digit sequential]` — e.g., AGV-001, AGV-042. AGVs are not tied to specific blocks or fingers; they move freely across the terminal.

#### Charging Station Cluster

Located at the bottom-left of the corridor (near the Block 1 entrance), representing PSA Tuas Port's ABB smart fast-charging infrastructure:

| Element | Description |
|---------|-------------|
| Layout | 18 bays in 2 rows of 9 |
| Bay colours | Blue = occupied/charging, Grey = available, Red = fault |
| Counter | Shows occupied count / total (e.g., "22/18") |
| Icon | Lightning bolt with "Charging" label |

The charging station count is derived from `data.agvFleet.charging`. This matches PSA Tuas Port's 18 ABB 450kW fast-charging stations that can charge an AGV battery from 0–100% in under one hour.

---

### 4.4 Yard Storage Blocks & ARMG Cranes

Four yard blocks per finger (T21–T24 for Finger 2, T31–T34 for Finger 3), each displayed as a card with:

| Field | Description | Simulated Range |
|-------|-------------|-----------------|
| Block ID | `T[Finger][Block]` | T21–T24, T31–T34 |
| Density | Yard utilisation percentage | 65–95% |
| Avg Dwell Time | Average hours containers have been in this block | 2.6–4.6h |
| Reefer Plugs | Refrigerated container connections in use / total | 8–26 / 24–32 |
| ARMG Cranes | 2 cranes per block with status, ID, and moves/hour | 14–25 MPH |
| 5G Indicator | Signal-strength bars for yard zone connectivity | 3–4 bars |

**Density heat map — 3-tier colour gradient:**

| Density Range | Border & Bar Colour | Background | Status Dot |
|---------------|-------------------|------------|------------|
| < 75% | Cyan (`#06b6d4`) | Cyan tint | Green |
| 75–85% | Amber (`#f59e0b`) | Amber tint | Amber with glow |
| > 85% | Red (`#ef4444`) | Red tint | Red with glow |

**Dwell time thresholds:**

| Dwell Time | Colour | Meaning |
|------------|--------|---------|
| ≤ 3.0h | White | Normal — within target |
| 3.0–4.0h | Amber | Elevated — review stacking plan |
| > 4.0h | Red | Excessive — action required |

**Reefer monitoring:** Displays the count of occupied reefer plugs versus total available, with a mini progress bar. Reefer containers require continuous power for temperature control; this metric helps prevent plug shortages.

**ARMG crane status:** Each crane shows a status dot (green = STABLE, amber = WARNING, red = CRITICAL), the crane sequence number, and current moves per hour. Hover reveals availability percentage.

**Yard block naming:** `T[Finger][Block]` — Block 1 is nearest the entrance (leftmost), Block 4 is furthest (rightmost).

---

### 4.5 Future Placement (Finger 1 & 4)

When Finger 1 or 4 is selected, the glass table shows a "Future Placement" view with:

- A centred placeholder icon and description
- Dashed outlines showing the planned positions of 16 STS cranes (4 blocks × 4 cranes)
- Block labels for each planned yard block
- "Planned Crane Positions" footer label

This reflects that PSA Tuas Port Phase 1 has only Fingers 2 and 3 operational, with Fingers 1 and 4 planned for future construction phases.

---

## 5. Equipment Fleet Strip

Below the glass table, a four-card strip provides per-finger equipment summary with donut ring progress indicators. This mirrors the Executive Dashboard's Equipment Fleet Summary but filters to the selected finger for STS and ARMG data.

| Card | Numerator | Denominator | Detail Metric | Ring Colour Logic |
|------|-----------|-------------|---------------|-------------------|
| STS Cranes | Operational (non-CRITICAL) cranes on this finger | Total cranes on this finger | Average GMPH across this finger's fleet | ≥85% green, ≥70% amber, <70% red |
| ARMG Cranes | Operational (non-CRITICAL) cranes on this finger | Total cranes on this finger | Average MPH across this finger's fleet | ≥85% green, ≥70% amber, <70% red |
| AGV Fleet | AGVs currently in mission | Total AGV fleet | Average SOC (State of Charge) | ≥70% green, ≥50% amber, <50% red |
| Charging | AGVs currently charging | Total AGV fleet | Count of idle AGVs | Always blue (informational) |

**Key difference from Executive Dashboard:** STS and ARMG counts are **per-finger** (filtered by the selected Tuas Finger), while AGV data is **fleet-wide** since AGVs move freely across fingers.

---

## 6. Digital Infrastructure Health Strip

A compact strip below the fleet cards showing six infrastructure nodes, matching the Executive Dashboard's Digital Infrastructure panel but in a condensed format:

| Node | Primary Metric | Simulated Range | Hover Detail |
|------|---------------|-----------------|--------------|
| 5G Network | Latency (ms) | 6–12ms | Uptime percentage |
| Wired / Wireless | Throughput (Gbps) | 38–54 Gbps | Combined SLA percentage |
| Event Broker | Queue depth | 800–1,200 | Avg propagation delay |
| Edge Compute | CPU % | 42–72% | Memory percentage |
| SCADA / PLC | Controller count | 248–256 | Percentage connected |
| Data Centre | Uptime % | 99.95–100% | Average temperature |

Each node displays: status dot with colour glow, node name, primary metric value, and a hover tooltip with the full metric unit and detail line. The strip header shows an overall status badge (OK / DEGRADED / CRITICAL).

---

## 7. Sidebar Diagnostics

The right column (3 of 12 grid columns) contains four stacked panels:

### 7.1 Operational Intelligence (AI Insight)

A compact card with a blue-tinted border displaying a short AI-generated recommendation for the selected finger. In the current PoV, this is a template-based message identifying synchronisation issues between STS cranes and the AGV fleet.

In a production deployment, this would be powered by the Ollama LLM (or cloud equivalent) analysing real-time metrics to provide:
- Equipment coordination recommendations
- Predictive maintenance alerts
- AGV routing optimisation suggestions

### 7.2 Live Event Feed

A scrolling stream of operational events simulating the output of PSA's Event-Driven Architecture (Solace PubSub+ event broker). Events are displayed newest-first with:

| Field | Description |
|-------|-------------|
| Severity dot | Red with glow (critical), Amber (warning), Grey (info) |
| Source | Equipment ID or system name (e.g., "STS-231", "AGV-017", "5G Network") |
| Timestamp | HH:MM:SS format |
| Message | Description of the event |

**Event types included in the simulation:**

| Category | Example Events |
|----------|---------------|
| STS Crane | Spreader cycle completed, GMPH drop below threshold |
| ARMG Crane | Container stack move completed, anti-collision alarm |
| AGV | Battery SOC warning, communication loss, charging complete |
| Gate Operations | Prime mover cleared gate lane |
| 5G Network | Sector handover completed with latency |
| EDA Broker | Event throughput nominal |
| SCADA/PLC | Controller response time elevated |
| Vessel Planning | Vessel ETA updated, berth allocation confirmed |
| Edge Compute | CPU utilisation scaling alert |
| Yard Management | Reshuffle task queued |

**Event generation:** 12 events per refresh cycle, randomly selected from 15 templates, with timestamps spaced 8–28 seconds apart from the current time.

### 7.3 GTOS Subsystem Health

Displays the five Terminal Operating System subsystems with their live metrics, matching the Executive Dashboard's TOS panel but in a vertical sidebar format:

| Subsystem | Metric | Simulated Range | What It Monitors |
|-----------|--------|-----------------|------------------|
| Vessel Planning | Berths Allocated | 6–8 / 8 | Berth allocation engine |
| Yard Management | Yard Utilization | 62–80% | Container stacking optimiser |
| Equipment Control | Dispatch Success | 96–100% | AGV and crane dispatch engine |
| Gate Operations | Trucks / Hr | 38–52 | Gate processing throughput |
| Event Broker (EDA) | Events / sec | 12,000–18,000 | Solace PubSub+ message throughput |

Each subsystem shows: status dot with glow, name, metric value with unit, and metric label. The panel header includes a GTOS icon, overall status badge, and footer with uptime and events/sec totals.

### 7.4 Quick Actions

A 2×2 grid of action buttons for common operational commands:

| Button | Label | Purpose |
|--------|-------|---------|
| Emergency | E-STOP | Emergency stop for all automated equipment |
| Fleet | Re-Route | Redirect AGV traffic to alternative corridors |
| Yard | Reshuffle | Trigger container re-stacking optimisation |
| Berth | Planning | Open berth allocation planning interface |

These are currently non-functional UI placeholders. In a production deployment, they would integrate with GTOS command APIs.

---

## 8. 5G / Network Connectivity Indicators

Small signal-strength bar indicators are placed throughout the glass table to visualise the health of PSA's private 5G network across different terminal zones:

| Location | Placement | Hover Info |
|----------|-----------|------------|
| STS crane block groups | Top-right corner of each block | Latency in ms |
| AGV transport corridor | Header area, right side | "Corridor" + latency in ms |
| Yard storage blocks | Header row, next to status dot | (Signal bars only, no tooltip) |

**Signal strength display:**
- 4 ascending bars, each coloured green (4/4 bars = strong) or amber (3/4 bars = moderate)
- Inactive bars shown in dark grey
- "5G" label next to the bars (on STS and corridor indicators)

This reflects PSA Tuas Port's Singtel/Ericsson private 5G network that connects all AGVs, cranes, and sensors with a target latency below 10ms.

---

## 9. Status Colour System

Consistent with the Executive Dashboard, a three-level colour system is used throughout:

| Status | Colour | Hex | Usage |
|--------|--------|-----|-------|
| STABLE / OPERATIONAL | Green | `#22c55e` | Equipment operational, metrics within thresholds |
| WARNING / DEGRADED | Amber | `#f59e0b` | Metric approaching threshold, attention needed |
| CRITICAL | Red | `#ef4444` | Threshold breached, immediate action required |
| Informational | Blue | `#3b82f6` | Non-health data (charging status, berth arriving) |

---

## 10. Data Refresh Behaviour

- All data refreshes every **30 seconds** via the parent `App.tsx` interval timer
- The same `PortData` object feeds both Executive and Operations views
- Per-finger filtering happens at render time using the selected finger number
- AGV corridor animations run continuously via CSS keyframes (independent of data refresh)
- The shift context timer updates on each render cycle from the system clock

---

## 11. Alignment with Executive Dashboard

The Operations Command dashboard was designed to complement the Executive Overview. The table below shows how each Executive panel maps to its Operations counterpart:

| Executive Panel | Operations Equivalent | Key Difference |
|----------------|----------------------|----------------|
| Overall Port Health gauge | — (not shown) | Ops focuses on per-finger detail, not aggregate health |
| Container Flow (TEU, dwell, hourly chart) | Berth cargo progress + yard dwell time | Per-berth and per-block granularity |
| TOS (GTOS) Health | Sidebar GTOS Health panel | Same subsystems, vertical layout |
| Equipment Fleet Summary | Fleet strip with donut rings | STS/ARMG filtered per-finger; AGV fleet-wide |
| Digital Infrastructure | Infrastructure health strip | Same 6 nodes, compact format |
| Service KPIs (5 domains) | — (not shown) | KPIs are an executive concern; ops has event feed instead |
| Active Alerts | Live Event Feed | Ops shows granular EDA events, not just high-severity alerts |
| AI Intelligence Banner | Compact AI Insight card | Shorter, per-finger recommendation |

---

## 12. Tuas Port Operational Context

The dashboard models PSA's Tuas Port Phase 1:

- **Tuas Fingers 2 and 3** — Operational with live data
- **Tuas Fingers 1 and 4** — Future placement (dashed outlines)
- **4 berths per finger** — 8 total across operational fingers
- **16 STS cranes per finger** — 4 cranes × 4 blocks
- **8 ARMG cranes per finger** — 2 cranes × 4 blocks
- **150 AGVs** — Operating 24/7, fleet-wide (not finger-specific)
- **18 charging stations** — ABB 450kW fast-chargers near Block 1 entrance
- **4-lane AGV corridor** — 2 inbound (blue), 2 outbound (amber)
- **Private 5G network** — Singtel/Ericsson, <10ms latency target
- **Event-Driven Architecture** — Solace PubSub+ broker, 12,000–18,000 events/sec
- **3 shifts per day** — Day (07:00–15:00), Swing (15:00–23:00), Night (23:00–07:00)

---

## 13. Technology Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Frontend | React 18 + TypeScript | Application framework |
| Styling | Tailwind CSS | Dark theme, glass-morphism effects |
| Charts | Recharts | Donut rings (fleet strip) |
| Animations | CSS Keyframes | AGV corridor movement |
| AI Briefing | Ollama (qwen3:8b, local) | Operational intelligence insights |
| Build | Vite | Development server and production builds |

---

## Appendix A: Reference Sources

The following publicly available sources informed the design of the Operations Command dashboard:

### PSA Tuas Port Automation

1. **World's Largest Automated Terminal: PSA Tuas Port (Seatrade Maritime)**
   https://www.seatrade-maritime.com/terminals/world-s-largest-automated-terminal-psa-tuas-port-pioneering-automation-transformation-with-event-driven-architecture
   _EDA backbone, 200+ AGV fleet, Solace PubSub+, digital twin technology._

2. **Developing Solutions with PSA to Manage AGV Fleets at Tuas Port (A*STAR)**
   https://www.a-star.edu.sg/News/astarNews/news/press-releases/developing-solutions-with-psa-to-manage-agv-fleets-at-tuas-port
   _AI-driven AGV fleet management, route optimisation._

3. **Smart Charging Infrastructure for Singapore Port's AGVs (ABB)**
   https://new.abb.com/news/detail/63868/smart-charging-infrastructure-for-singapore-ports-automated-guided-vehicles
   _18 fast-charging stations, 450kW chargers, fault tolerance._

### Digital Infrastructure and 5G

4. **A Peek into the Digital Infrastructure Underneath PSA's Port of the Future (Cisco)**
   https://news-blogs.cisco.com/apjc/2023/01/17/a-peek-into-the-digital-infrastructure-underneath-psas-port-of-the-future/
   _Cisco's role: connectivity, data centre, visibility, automation, cybersecurity._

5. **Singtel and Ericsson Partner to Develop Automated 5G Port**
   https://www.rcrwireless.com/20241121/private-5g/singtel-ericsson-5g-port
   _Private 5G at Tuas Port, 10ms latency target, AGV 5G connectivity._

### Port Control Room Design

6. **Remote Operating Station (Konecranes)**
   https://www.konecranes.com/discover/remote-operating-station-0
   _Control room layout, remote crane operation, operator workstation design._

7. **Terminal Operating System Supervision (Motilde)**
   https://motilde.com/en/supervision-of-terminal-operating-system/
   _TOS monitoring: container positions, crane status, AGV tracking, SCADA alarms._

### Vessel Traffic and Berth Management

8. **Navi-Harbour VTMS (Wartsila)**
   https://www.wartsila.com/marine/products/port-optimisation/vtms
   _Vessel traffic management: AIS, radar, hydro-meteo integration._

9. **Port of the Future (MPA Singapore)**
   https://www.mpa.gov.sg/maritime-singapore/port-of-the-future
   _Next Generation VTMS, AI-powered vessel traffic management._

### Yard Management and TOS

10. **Terminal Operating Systems: Main Features (AltexSoft)**
    https://www.altexsoft.com/blog/terminal-operating-system/
    _TOS modules: vessel planning, yard management, gate operations, equipment control._

### Digital Twin Technology

11. **Digital Twin at Shanghai Yangshan Phase 4 (Wiley)**
    https://onlinelibrary.wiley.com/doi/10.1155/2023/6909801
    _Decision Support System, real-time monitoring, equipment status tracking._

12. **Port of Rotterdam Digital Twin (IBM)**
    https://www.ibm.com/blog/iot-digital-twin-rotterdam/
    _IoT sensors, real-time operations dashboard, 1-hour berthing time savings._
