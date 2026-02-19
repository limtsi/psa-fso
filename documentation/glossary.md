# PSA Port Command Center — Dashboard Glossary

A plain-language reference for every panel and term shown in the dashboard.
Data is simulated for demonstration purposes.

---

## 1. Executive Overview

The Executive Overview is designed for C-level and senior management audiences. It shows port-wide headline performance without operational detail.

### 1.1 Automated Intelligence Summary

An AI-generated briefing bar that appears at the top of every tab. It analyses the latest data snapshot and surfaces three prioritised insights in plain language.

#### 1.1.1 Overall Status
A single sentence summarising the current health of the entire port — whether operations are running normally, under pressure, or experiencing issues.

#### 1.1.2 Critical Bottleneck
Identifies the single most impactful constraint on throughput at this moment — for example, a slow crane, a congested yard block, or a network issue.

#### 1.1.3 Immediate Action
A concrete recommendation for what the operations team should act on first to prevent or recover from the identified bottleneck.

---

### 1.2 Overall Port Health

A semi-circular gauge showing a composite health score (0–100%) derived from five service domains: Berth Operations, Container Handling, Terminal Operations, IT Infrastructure, and OT/SCADA. The 24-hour area chart below it shows how health has trended over the day. Green (>90%), amber (>80%), or red (<80%).

---

### 1.3 Daily TEU

**TEU** = Twenty-foot Equivalent Unit — the standard measure for container volume (one 20-foot container = 1 TEU, one 40-foot container = 2 TEU). This card shows the total TEU volume handled today across all active berths, tracked against the daily target of 21,000 TEU. The bar chart samples throughput at 3-hour intervals.

---

### 1.4 Transshipment

The percentage of containers passing through the port in transit between two other ports (not originating from or destined for Singapore). PSA Singapore operates as a global hub with ~85% transshipment — containers arrive on one vessel and depart on another without leaving the port.

---

### 1.5 Avg Dwell Time

The average number of days a container spends sitting in the yard storage blocks between arriving and departing. A lower dwell time means faster container turnover and more available yard space. The target is 3.0 days; above 3.5 days is flagged as amber.

---

### 1.6 Revenue Risk

An estimated dollar value of potential revenue loss or penalty exposure arising from operational delays — primarily from vessels waiting at anchorage beyond their contracted berth window. Displayed as \$XXXk or \$X.XM. The 24-hour chart shows how this risk has accumulated over the day.

---

### 1.7 Terminal Operating System — GTOS

GTOS (Generic Terminal Operating System) is the core software platform that orchestrates all port operations. It receives instructions from vessel operators, assigns equipment, tracks every container movement, and controls the gate. It runs on an Event-Driven Architecture (EDA), meaning all subsystems communicate via a real-time event stream rather than periodic polling.

#### 1.7.1 Vessel Planning
Manages berth allocation — which vessel docks at which berth, at what time, and how cranes and AGVs are pre-assigned. The metric shows how many of the 8 berths (across Fingers 2 & 3) currently have an active berth plan.

#### 1.7.2 Yard Management
Tracks the position of every container in the yard and plans where new containers will be stacked. The metric shows current yard utilisation as a percentage of total storage capacity.

#### 1.7.3 Equipment Control
Dispatches commands to STS cranes, ARMG cranes, and AGVs in real time. The metric shows the percentage of dispatch commands that succeeded without error or retry.

#### 1.7.4 Gate Operations
Controls vehicle entry and exit through the terminal gate using OCR (Optical Character Recognition) cameras to read container and truck IDs automatically. The metric shows how many trucks are being processed per hour.

#### 1.7.5 Event Broker (EDA)
The messaging backbone that passes events between all GTOS subsystems and connected equipment in real time. The metric shows events processed per second — a healthy port generates 12,000–18,000 events per second.

---

### 1.8 Equipment Fleet Summary

An aggregate readiness view across all automated equipment. The **Readiness %** is the average of STS, ARMG, and AGV operational ratios. The donut ring for each type shows what fraction of the fleet is active (operational vs. total).

#### 1.8.1 STS Cranes
Ship-to-Shore cranes on the quayside that lift containers between vessels and AGVs. Shows how many are currently operational out of the total fleet, and the fleet average GMPH (Gross Moves Per Hour).

#### 1.8.2 ARMG Cranes
Automated Rail-Mounted Gantry cranes that operate in the yard storage blocks, stacking and retrieving containers. Shows operational count and average MPH (Moves Per Hour).

#### 1.8.3 AGV Fleet
Automated Guided Vehicles that transport containers between the quayside cranes and the yard blocks. Shows how many are currently on an active mission, plus an SOC (State of Charge) distribution bar showing battery health across the fleet.

#### 1.8.4 Charging
Shows how many AGVs are currently docked at the 18 ABB 450kW fast-charging stations near the yard entrance. Displayed in blue — this is informational capacity data, not a health indicator.

---

### 1.9 Digital Infrastructure

The underlying technology stack that the port's automation systems run on. The **Domains Up** count shows how many of the 6 infrastructure nodes are not in a critical state.

#### 1.9.1 5G Network (SingTel)
The private 5G standalone network deployed by SingTel and Ericsson, providing wireless connectivity to AGVs, cranes, and handheld devices across the terminal. The metric is **latency in milliseconds** — a healthy reading is 6–12ms.

#### 1.9.2 Wired / Wireless
The combined fibre and Wi-Fi network backbone connecting all fixed infrastructure (servers, PLCs, gate systems). The metric is **throughput in Gbps**.

#### 1.9.3 Event Broker
The physical messaging infrastructure (servers and network) that runs the EDA event stream. The metric is the current **queue depth** (number of events buffered), which should stay low for healthy real-time processing.

#### 1.9.4 Edge Compute
On-premises compute nodes located within the terminal that run time-sensitive workloads (AGV path planning, crane scheduling) locally without relying on a remote data centre. The metric is **CPU utilisation %**.

#### 1.9.5 SCADA / PLC
Supervisory Control and Data Acquisition systems and Programmable Logic Controllers — the industrial control layer that interfaces directly with physical equipment (crane motors, AGV drives, gate barriers). The metric is the **number of connected controllers**.

#### 1.9.6 Data Centre
The central on-site data centre hosting GTOS, databases, and analytics platforms. The metric is **uptime %** — target is 99.95%.

---

### 1.10 Service KPIs

A grouped scorecard of key performance indicators organised by operational domain. Each domain has a health score and its own KPIs with targets. The **Avg Health %** is the average across all five domains; the badge shows the worst-performing domain's status. Thresholds: green ≥90%, amber ≥80%, red <80%.

| Domain              | KPIs Tracked                        |
|---------------------|-------------------------------------|
| Berth Operations    | Berth Occupancy %, Avg Waiting Time |
| Container Handling  | Moves Per Hour, AGV Utilisation %   |
| Terminal Operations | System Uptime %                     |
| IT Infrastructure   | Network Uptime %                    |
| OT/SCADA Systems    | Cellular Uptime %                   |

---

## 2. Operations Command

The Operations Command view is designed for the shift supervisor and terminal control room. It presents a schematic "glass table" layout of the physical terminal, enabling real-time situational awareness of each finger.

### 2.1 Automated Intelligence Summary

The same AI banner as the Executive tab, but with an operations-focused persona and different section labels.

#### 2.1.1 Shift Status
A situational summary of current shift performance — active vessels, crane throughput, and whether the shift is on track.

#### 2.1.2 Equipment Alert
Highlights the highest-priority equipment issue that the shift supervisor should be aware of right now.

#### 2.1.3 Dispatch Action
A specific operational instruction — e.g. redirect AGVs, call maintenance, adjust crane sequencing.

---

### 2.2 Tuas Finger Selector

Tuas Port is divided into four "fingers" (peninsulas extending into the water). Fingers 2 and 3 are currently operational with live data. Fingers 1 and 4 show a "future placement" placeholder — infrastructure is planned but not yet built. Selecting a finger filters all glass table panels to that finger's equipment.

---

### 2.3 Operational KPI Strip

A compact bar linking the Operations view back to the Executive headline numbers, showing:

- **Daily TEU** — today's container volume vs. the 21,000 target, with a progress bar.
- **Revenue Risk** — current financial exposure from delays, formatted as \$XXXk or \$X.XM.
- **Port Health** — the composite port health score from the Executive gauge.

---

### 2.4 Berth Occupancy — Quayside

Shows the 4 berths for the selected finger. Each berth card displays the vessel currently assigned, its TEU capacity, length in metres, and scheduled ETA/ETD times.

| Status    | Meaning                                                      |
|-----------|--------------------------------------------------------------|
| WORKING   | Vessel is docked and crane operations are in full swing      |
| ARRIVING  | Vessel has just docked; cranes are ramping up                |
| DEPARTING | Final moves are being completed; vessel is preparing to sail |
| VACANT    | No vessel assigned; berth is empty                           |

**SLA RISK** — an occupied vessel has less than 40% cargo progress with under 5 hours to its scheduled departure.
**SLA BREACH** — an occupied vessel has less than 20% cargo progress with under 3 hours to departure. Displayed in red with a pulsing border.

The **cargo progress bar** shows moves completed vs. total planned moves for that vessel call.

---

### 2.5 Quay Cranes (Ship-to-Shore)

Four STS cranes are shown per yard block (16 cranes per finger). Each crane tile shows:

- **GMPH** (Gross Moves Per Hour) — how many container lifts the crane is completing per hour. Target is 30 GMPH. Green ≥30, amber ≥25, red <25.
- **Standby** — shown when the berth is vacant; the crane is idle waiting for the next vessel.
- **5G signal bars** — the 5G connectivity strength to that crane cluster, derived from the live 5G network health.
- A **red pulsing border** appears if the crane has an active alert linked to it.

Naming convention: `STS-[Finger][Block][Crane]` — e.g. `STS-231` = Finger 2, Block 3, Crane 1.

---

### 2.6 AGV Transport Corridor & Charging

A schematic view of the 4-lane AGV corridor running the length of the terminal:

- **IN-1 / IN-2** (blue) — inbound lanes carrying loaded containers from the quayside toward the yard blocks (left to right).
- **OUT-1 / OUT-2** (amber) — outbound lanes returning empty AGVs from the yard back to the quayside (right to left).
- Animated AGV units show live missions — each AGV travels to a yard block corresponding to an active vessel, dwells briefly (container transfer), then returns.
- AGVs only travel to blocks with an active vessel (ARRIVING, WORKING, or DEPARTING). Vacant blocks are excluded.

**Charging Stations** — 18 ABB 450kW fast-charge bays located near the corridor entrance (Block 1 side). Blue = occupied, grey = available, red = fault.

---

### 2.7 Yard Storage Blocks & ARMG Cranes

Four yard blocks per finger (`T[Finger][Block]` — e.g. `T21` = Finger 2, Block 1). Each block card shows:

- **Density %** — how full the block is as a percentage of its stacking capacity. Green <75%, amber <85%, red ≥85%.
- **Avg Dwell (d)** — average days containers in this specific block have been waiting. Anchored to the port-wide average with a slight variation per block position.
- **Reefer X/Y** — X reefer (refrigerated container) power plugs currently in use out of Y total plug points. Reefer containers carry perishable cargo and require continuous electricity while stored.
- **ARMG Cranes** — the two automated cranes operating in this block. Each sub-box shows the full crane ID (e.g. `ARMG-21-1`), its current MPH (Moves Per Hour), and a status dot (green = healthy, amber = warning, red = critical). Hover to see availability %.

---

### 2.8 Equipment Fleet Summary (Per-Finger)

The same donut-ring fleet view as the Executive tab, but filtered to the selected finger only — showing STS cranes, ARMG cranes, AGVs, and charging activity for that finger's equipment.

---

### 2.9 Digital Infrastructure Strip

A compact 6-tile version of the Executive Digital Infrastructure panel, showing the same 6 nodes with their live metric values and health status dots. Hover over a tile to see the detail tooltip.

---

### 2.10 Sidebar: Operational Intelligence

A deterministic AI insight for the selected finger, generated from live data without calling an external AI. It prioritises the most urgent condition — e.g. a critical crane, low AGV battery, high utilisation — and suggests a single action. Avoids repeating the same analysis as the top-level AI banner.

---

### 2.11 Sidebar: Event Stream

A live scrolling feed of the last 12 events from the EDA event broker, showing real-time equipment activity across the terminal. Events are colour-coded: red = critical, amber = warning, grey = informational. Each entry shows the source equipment ID, timestamp, and a plain-language description of what happened.

---

### 2.12 Sidebar: GTOS Health

A compact version of the TOS subsystem health panel from the Executive tab, showing all 5 subsystems with their live metric and status. Also shows the overall GTOS uptime % and events/second at the bottom.

---

### 2.13 Sidebar: Gate Operations

Focuses on the truck gate throughput for the selected finger:

- **Trucks/Hr** — how many trucks are being processed through the gate per hour.
- **OCR Lanes** — how many of the 6 automated OCR (camera-based ID scanning) lanes are currently active.
- **Appt.** — appointment compliance %; the percentage of trucks arriving within their booked time slot.

---

### 2.14 Sidebar: Quick Actions

Four shortcut buttons for common shift supervisor commands. These are placeholders that would connect to GTOS control actions in a production deployment.

- **E-STOP** — emergency halt of all automated equipment on the finger.
- **Re-Route** — trigger AGV fleet re-routing around a blocked area.
- **Reshuffle** — instruct ARMG cranes to reorganise container stacks in a yard block.
- **Berth Planning** — open the berth allocation planner for the next vessel arrival.

---

## 3. TOS Service Analyzer

The TOS Service Analyzer is designed for IT and systems engineers. It maps the full dependency chain from business outcome down to physical infrastructure, making it easy to trace the root cause of any degradation.

### 3.1 Automated Intelligence Summary

The same AI banner, now with a systems engineering persona.

#### 3.1.1 Service Health
A summary of which service tiers are healthy or degraded, and the overall impact on the terminal service.

#### 3.1.2 Dependency Risk
Identifies which infrastructure or TOS dependency is posing the greatest risk of cascading failure to upstream services.

#### 3.1.3 Remediation Step
A specific technical action to stabilise or recover the at-risk dependency — e.g. failover a node, scale a service, restart a controller.

---

### 3.2 Service Dependency Tree

An interactive node-graph showing how the terminal's technology stack connects across four tiers, laid out left to right. Each node is colour-coded: green = healthy, amber = warning, red = critical. Edges (lines) between nodes also colour to reflect the worst status of the two connected nodes.

| Tier | What it represents | Examples |
|---|---|---|
| **Tier 1 — Business Service** | The overall terminal service as experienced by shipping lines | PSA Terminal Service |
| **Tier 2 — Operational Domains** | The five major port operations | Berth Operations, Container Handling, Yard Operations, AGV Transport, Gate Operations |
| **Tier 3 — TOS Subsystems** | The GTOS software modules | Vessel Planning, Yard Management, Equipment Control, Gate Ops, Event Broker |
| **Tier 4 — Digital Infrastructure** | The physical technology infrastructure | 5G Network, Wired/Wireless, Edge Compute, SCADA/PLC, Data Centre |

**Health rollup rule** — a parent node's status is the worst of its children. If any child is CRITICAL, the parent is CRITICAL. The health score shown on each node is the average of its children's scores.

---

### 3.3 Filter Bar

Three toggle buttons to focus the graph on nodes of interest:

- **All** — show the full 17-node tree.
- **Warning+** — hide healthy nodes; show only WARNING and CRITICAL nodes and their edges.
- **Critical** — show only CRITICAL nodes.

The **search box** filters nodes by name, highlighting matches and dimming unrelated nodes.

---

### 3.4 Node Detail Panel

Clicking any node slides out a detail panel from the right side showing:

- **Health score** and current status badge.
- **KPIs** — the live metrics relevant to that service node (e.g. dispatch success %, yard utilisation %).
- **Linked Alerts** — any active system alerts associated with this node, with severity and message.
- **Depends On** — the downstream nodes this service relies on (its children in the tree).
- **Used By** — the upstream nodes that depend on this service (its parents in the tree).

---

## Key Terms Reference

| Term          | Definition |
|---------------|---|
| **TEU**       | Twenty-foot Equivalent Unit — standard container size measure |
| **GMPH**      | Gross Moves Per Hour — crane productivity for STS cranes |
| **MPH**       | Moves Per Hour — crane productivity for ARMG yard cranes |
| **SOC**       | State of Charge — AGV battery level (%) |
| **Dwell Time** | Days a container spends in the yard between arrival and departure |
| **Transshipment** | Containers in transit between two other ports via Singapore hub |
| **STS**       | Ship-to-Shore crane — lifts containers between vessel and AGV |
| **ARMG**      | Automated Rail-Mounted Gantry — stacks containers in the yard |
| **AGV**       | Automated Guided Vehicle — driverless truck transporting containers |
| **GTOS**      | Generic Terminal Operating System — core port orchestration software |
| **EDA**       | Event-Driven Architecture — real-time messaging between subsystems |
| **SCADA**     | Supervisory Control and Data Acquisition — industrial control system |
| **PLC**       | Programmable Logic Controller — hardware controller for equipment |
| **OCR**       | Optical Character Recognition — automated camera-based ID scanning at gates |
| **SLA**       | Service Level Agreement — contractual commitment on berth/turnaround time |
| **Reefer**    | Refrigerated container requiring power while stored in the yard |
| **Finger**    | A peninsula at Tuas Port; Fingers 2 & 3 are operational, 1 & 4 are future |
| **Berth**     | A docking slot where one vessel can be moored and worked |
| **Anchorage** | Offshore waiting area where vessels queue before a berth is assigned |
