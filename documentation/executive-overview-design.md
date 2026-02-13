# Executive Overview Dashboard — Design Document

**Project:** PSA Port Command Center (Proof of Value)
**Prepared for:** PSA Singapore
**Version:** 1.0
**Date:** February 2026

---

## 1. Purpose

The Executive Overview is a C-level dashboard designed to give PSA senior leadership a single-screen view of port operational health. It consolidates metrics from across PSA's Terminal Operating System (GTOS), automated equipment fleet, container throughput, digital infrastructure, and service KPIs into a unified, real-time display.

The dashboard follows the visual language of Splunk ITSI Glass Tables — dark theme, high-contrast status colours, and threshold-driven alerting — adapted for PSA's maritime domain.

> **Note on data:** All values displayed in the current Proof of Value are **simulated**. Metric ranges and thresholds are inspired by publicly available PSA operational benchmarks and standard port industry KPIs. In a production deployment, these would be replaced by live feeds from PSA's GTOS, SCADA systems, and network telemetry.

---

## 2. Dashboard Layout

The Executive Overview is arranged as a vertically scrolling grid with seven distinct sections, ordered by operational priority:

| Order | Section | Purpose |
|-------|---------|---------|
| 1 | Overall Port Health + Container Flow | At-a-glance health gauge and throughput metrics |
| 2 | Terminal Operating System (GTOS) | Core TOS subsystem health monitoring |
| 3 | Equipment Fleet Summary | STS cranes, ARMG cranes, AGV fleet status |
| 4 | Digital Infrastructure | 5G, Event Broker, Edge Compute, SCADA, Data Centre |
| 5 | Service KPIs (grouped by domain) | Detailed KPIs across five operational domains |
| 6 | Active Alerts | Real-time high-severity incident feed |
| 7 | AI Intelligence Banner | LLM-generated shift briefing (top of page) |

---

## 3. Section Details

### 3.1 Overall Port Health + Container Flow

**Port Health Gauge** (left column)

A half-donut radial gauge showing the weighted average health across all five service categories. The gauge colour shifts based on thresholds:

| Score | Colour | Meaning |
|-------|--------|---------|
| > 90% | Green | Stable operations |
| 80–90% | Amber | Degraded — attention required |
| < 80% | Red | Critical — immediate action needed |

**How health is calculated:** Each of the five service categories (Berth Operations, Container Handling, Terminal Operations, IT Infrastructure, OT/SCADA) carries a health score (0–100). The overall port health is the arithmetic mean of these five scores.

**Container Flow Cards** (right column, top row)

| Card | Metric | Simulated Range | Description |
|------|--------|-----------------|-------------|
| Daily TEU | TEU count | 108,000–120,000 | Total Twenty-Foot Equivalent Units processed today, shown against a daily target of 120,000 TEU. Progress bar indicates percentage of target achieved. |
| Transshipment | Percentage | 82–88% | Proportion of daily TEU that is transshipment cargo (containers transferred between vessels without leaving port). Reflects PSA Singapore's role as a global transshipment hub. |
| Avg Dwell Time | Hours | 2.8–4.2h | Average time a container spends in the yard. Colour-coded against a 3.5-hour target: green if at or below target, amber if above. |
| Revenue Risk | USD | $125k–$175k | Estimated financial impact from current operational delays and vessel queue, shown alongside the count of vessels waiting for berth. |

**Container Split** (right column, bottom-left)

A proportional bar breakdown of daily TEU by flow type:

- **Transshipment** (~85%) — containers moving vessel-to-vessel
- **Import** (~7%) — containers discharged for local delivery
- **Export** (~8%) — containers loaded for outbound shipment

**Hourly TEU Throughput Chart** (right column, bottom-right)

A bar chart showing actual TEU moved per hour over the last 8 hours, with a dashed amber reference line at the 5,000 TEU/hour target. This chart updates dynamically on each 30-second refresh cycle.

---

### 3.2 Terminal Operating System (GTOS)

This panel directly addresses the need to monitor PSA's core Terminal Operating System. PSA's GTOS — built on an Event-Driven Architecture (EDA) powered by Solace PubSub+ — orchestrates all automated port operations. The panel shows:

**Header metrics:**
- **Uptime** — GTOS platform uptime percentage (simulated: 99.5–100%)
- **Events / sec** — Real-time event throughput through the EDA message broker (simulated: 12,000–18,000 events/sec)
- **Overall status badge** — OPERATIONAL (green), DEGRADED (amber), or CRITICAL (red), derived from the worst-case subsystem status

**Five monitored subsystems:**

| Subsystem | Key Metric | Simulated Range | What It Monitors |
|-----------|-----------|-----------------|------------------|
| Vessel Planning | Berths Allocated | 6–8 / 8 | Berth allocation engine — how many of the 8 available berths have active vessel assignments |
| Yard Management | Yard Utilization | 62–80% | Container stacking optimiser — percentage of yard block capacity in use |
| Equipment Control (ECS) | Dispatch Success | 96–100% | AGV and crane dispatch engine — percentage of equipment dispatch commands successfully executed |
| Gate Operations | Trucks / Hr | 38–52 | Gate processing throughput — external trucks entering/exiting the terminal per hour |
| Event Broker (EDA) | Events / sec | 12,000–18,000 | Solace PubSub+ message broker — real-time event throughput across all interconnected systems |

**Status logic:** Each subsystem independently reports STABLE, WARNING, or CRITICAL. The overall TOS status is:
- CRITICAL — if any subsystem is CRITICAL
- DEGRADED — if any subsystem is WARNING (and none CRITICAL)
- OPERATIONAL — if all subsystems are STABLE

---

### 3.3 Equipment Fleet Summary

A compact four-card strip providing fleet-level availability at a glance. Each card shows the operational count, total count, a utilisation percentage ring, and a supporting detail metric.

| Card | What It Shows | Simulated Values | Detail Metric |
|------|--------------|------------------|---------------|
| STS Cranes | Ship-to-Shore quay cranes currently operational (not in CRITICAL state) | 28–32 / 32 total | Average GMPH (Gross Moves Per Hour) across the fleet |
| ARMG Cranes | Automated Rail-Mounted Gantry yard cranes operational | 14–16 / 16 total | Yard automation status |
| AGV Fleet | Automated Guided Vehicles currently in mission | 112–122 / 150 total | Average State of Charge (SOC) across the fleet |
| Charging | AGVs currently at charging stations | 22–27 / 150 total | Count of idle AGVs (not in mission, not charging) |

**How fleet counts are derived:**
- STS and ARMG operational counts are calculated by filtering the individual crane metrics array, excluding any crane in CRITICAL status
- AGV counts come directly from the fleet status object (total, inMission, charging)
- The ring chart calculates `(operational / total) * 100` and colour-codes: green (>=85%), amber (>=70%), red (<70%)

**Equipment naming conventions:**
- STS cranes: `STS-[Finger][Block][Crane]` — e.g., STS-211 = Finger 2, Block 1, Crane 1
- ARMG cranes: `ARMG-[Finger][Block]-[Seq]` — e.g., ARMG-21-1 = Finger 2, Block 1, Crane 1
- AGVs: `AGV-[3-digit seq]` — e.g., AGV-001 (AGVs move freely, not tied to specific blocks)

---

### 3.4 Digital Infrastructure

This panel surfaces the health of the underlying IT/OT infrastructure stack that supports all port automation. This is where Cisco's network and observability capabilities are most visible.

| Node | Key Metric | Simulated Range | Detail | Relevance |
|------|-----------|-----------------|--------|-----------|
| 5G Network | Latency | 6–12ms | Uptime % | PSA's private 5G network (Singtel/Ericsson) enables real-time AGV control. Latency target is <10ms. |
| Wired / Wireless | Core Throughput | 38–54 Gbps | Combined SLA % | Cisco-managed wired and wireless campus network supporting terminal operations, CCTV, and office connectivity. |
| Event Broker | Queue Depth | 800–1,200 | Avg propagation delay | Solace PubSub+ message queues — high depth may indicate downstream processing delays. |
| Edge Compute | CPU % | 42–72% | Memory % | Terminal-side edge compute nodes processing real-time telemetry from cranes, AGVs, and sensors. |
| SCADA / PLC | Controller Count | 248–256 | % Connected | Industrial controllers managing physical equipment. Connectivity drop indicates field device issues. |
| Data Centre | Uptime % | 99.95–100% | Avg Temperature | Central data centre hosting GTOS, analytics, and AI workloads. |

**Status logic:** Same worst-case derivation as the TOS panel — any CRITICAL node turns the overall badge red, any WARNING turns it amber.

---

### 3.5 Service KPIs (Grouped by Domain)

KPIs are organised into five columns, one per service domain. Each column has a header showing the domain name, a health indicator dot, and the domain's health score percentage. Below each header, individual KPI cards display the metric value, unit, and a background sparkline showing the last 10 readings.

| Domain | KPIs Tracked | Simulated Ranges | Thresholds |
|--------|-------------|------------------|------------|
| **Berth Operations** | Berth Occupancy (%), Avg Waiting Time (hrs) | 88–98%, 1.5–3.5h | Waiting: >4h CRITICAL, >2h WARNING |
| **Container Handling** | Moves Per Hour (MPH), AGV Utilization (%) | 24–32 MPH, 65–80% | MPH: <20 CRITICAL, <28 WARNING |
| **Terminal Operations** | System Uptime (%) | 99.5–100% | <99.0% CRITICAL, <99.7% WARNING |
| **IT Infrastructure** | Network Uptime (%) | 99.8–100% | <99.0% CRITICAL, <99.7% WARNING |
| **OT/SCADA Systems** | Cellular Uptime (%) | 99.7–100% | <99.0% CRITICAL, <99.7% WARNING |

**KPI card design:** Each card shows the current value prominently, with a coloured status dot (green/amber/red) in the top-right corner. A translucent sparkline area chart in the background provides trend context over the last 10 data points.

---

### 3.6 Active Alerts

A table of currently active high-severity alerts, each showing:
- Severity icon (red for high, amber for medium)
- Alert message describing the incident
- Category and timestamp
- Acknowledge action button

Alerts are generated from simulated incident scenarios such as vessel waiting time exceedances and AGV communication losses.

---

### 3.7 AI Intelligence Banner

Positioned at the top of the page, this banner displays a natural-language shift briefing generated by a local LLM (Ollama, qwen3:8b model). The briefing analyses current port metrics and provides:
1. Overall status assessment
2. Critical bottleneck identification
3. Recommended immediate actions

The briefing regenerates on each 30-second data refresh cycle.

---

## 4. Status Colour System

A consistent three-level colour system is used across all panels:

| Status | Colour | Hex | Usage |
|--------|--------|-----|-------|
| STABLE / OPERATIONAL | Green | `#22c55e` | All metrics within acceptable thresholds |
| WARNING / DEGRADED | Amber | `#f59e0b` | One or more metrics approaching or breaching soft thresholds |
| CRITICAL | Red | `#ef4444` | Hard threshold breach — immediate attention required |
| UNKNOWN | Grey | `#94a3b8` | Data unavailable or not applicable |

---

## 5. Data Refresh Behaviour

- The dashboard refreshes all data every **30 seconds** via an automatic interval timer
- Each refresh regenerates all metrics with randomised values within their defined ranges
- The AI intelligence briefing is re-generated on each refresh cycle
- A manual refresh button is available in the header
- The "Last Refresh" timestamp in the header shows when data was last updated

---

## 6. Tuas Port Operational Context

The dashboard models PSA's Tuas Port Phase 1 operations:

- **Tuas Fingers 2 and 3** are operational with live data (STS cranes, AGVs, yard blocks)
- **Tuas Fingers 1 and 4** are shown as future placements (visible in the Operations Command view with dashed outlines)
- **8 berths** across the two operational fingers
- **32 STS cranes** (4 cranes per yard block, 4 blocks per finger, 2 fingers)
- **16 ARMG cranes** (2 per yard block)
- **150 AGVs** operating 24/7 across the automated transport corridor
- **4-lane AGV corridor** — 2 inbound (blue, left-to-right) and 2 outbound (amber, right-to-left)

---

## 7. Technology Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Frontend | React 18 + TypeScript | Application framework |
| Styling | Tailwind CSS | Dark theme, glass-morphism effects |
| Charts | Recharts | Radial gauges, bar charts, sparklines |
| AI Briefing | Ollama (qwen3:8b, local) | Natural-language shift summaries |
| Build | Vite | Development server and production builds |

---

## Appendix A: Reference Sources

The following publicly available sources were consulted during the design of this dashboard to ensure KPIs, operational context, and infrastructure details align with PSA Singapore's real-world operations:

### PSA Operations and Performance

1. **PSA Group — Top 1 Container Terminal Operator 2025**
   https://www.bssc.pl/2026/02/10/psa-group-top-1-container-terminal-operator-2025-psa-management-focuses-on-people-investments-and-cooperation/
   _PSA's 2025 record throughput of 44.5 million TEU in Singapore; global TEU figures._

2. **PSA International — Company Overview**
   https://www.globalpsa.com/psa-international/
   _PSA's global port operations spanning five key regions._

3. **PSA Singapore — Tuas Port Opening**
   https://www.singaporepsa.com/2022/09/01/psa-singapore-opens-tuas-port-a-focal-point-of-the-wider-tuas-ecosystem/
   _Phase 1 opening details, berth count, and ecosystem vision._

4. **Port of Singapore — Wikipedia**
   https://en.wikipedia.org/wiki/Port_of_Singapore
   _General port statistics and historical context._

5. **PSA International — Wikipedia**
   https://en.wikipedia.org/wiki/PSA_International
   _Corporate background, CITOS and PORTNET history._

### Tuas Port Automation and Event-Driven Architecture

6. **World's Largest Automated Terminal: PSA Tuas Port Pioneering Automation Transformation with Event-Driven Architecture (Seatrade Maritime)**
   https://www.seatrade-maritime.com/terminals/world-s-largest-automated-terminal-psa-tuas-port-pioneering-automation-transformation-with-event-driven-architecture
   _EDA backbone (Solace PubSub+), 200+ AGV fleet, real-time event processing, digital twin technology._

7. **Op-Ed: Singapore's Tuas Port is Pioneering Automation Transformation (Marine Log)**
   https://www.marinelog.com/inland-coastal/ports-terminals/op-ed-psa-tuas-port-is-pioneering-automation-transformation/
   _AGV fleet operations, crane automation phasing, centralized command centre._

8. **PSA's AI Revolution: How Singapore's Port Giant is Redefining Global Logistics (Genspark)**
   https://www.genspark.ai/spark/psas-ai-revolution-how-singapores-port-giant-is-redefining-global-logistics-through-intelligent-automation/0d8d900b-8b87-4008-97a5-04848d8d6c9f
   _AI/ML applications in berth planning, container stacking, predictive maintenance._

9. **PSA's Vision for a Smarter and More Resilient Port Ecosystem (Maritime Gateway)**
   https://www.maritimegateway.com/psas-vision-for-a-smarter-and-more-resilient-port-ecosystem/
   _Digital transformation strategy, data governance, encryption protocols._

10. **PSA is Using the Latest Automation Technology to Increase Container Throughput (Automotive Logistics)**
    https://www.automotivelogistics.media/digitalisation/psa-is-using-the-latest-automation-technology-to-increase-container-throughput-at-the-port-of-tuas/216091
    _AGV speeds, container capacity, automation phasing._

### Digital Infrastructure and 5G

11. **A Peek into the Digital Infrastructure Underneath PSA's Port of the Future (Cisco News Network — APJC)**
    https://news-blogs.cisco.com/apjc/2023/01/17/a-peek-into-the-digital-infrastructure-underneath-psas-port-of-the-future/
    _Cisco's role in PSA's digital infrastructure: connectivity, data centre, visibility, automation, and cybersecurity._

12. **Singtel and Ericsson Partner to Develop Automated 5G Port**
    https://www.ericsson.com/en/press-releases/2/2024/11/singtel-and-ericsson-partner-to-develop-fully-automated-5g-port
    _Private 5G network at Tuas Port, 10ms latency target, 50% latency reduction vs 4G, AGV 5G connectivity._

13. **PSA Makes Waves in the Future of Maritime Operations (IMDA Singapore)**
    https://www.imda.gov.sg/resources/blog/blog-articles/2022/12/psa-makes-waves-in-the-future-of-maritime-operations
    _IoT connectivity, digital twin infrastructure, 5G-enabled operations._

### Cisco Observability

14. **Cisco Launches Splunk Observability Cloud on AWS in Singapore**
    https://www.splunk.com/en_us/newsroom/press-releases/2025/cisco-launches-splunk-observability-cloud-on-aws-in-singapore.html
    _Splunk Observability Cloud availability in Singapore region, relevant to Cisco's observability portfolio for PSA._

### Terminal Operating Systems — Industry Reference

15. **Terminal Operating Systems: Main Features, Integration, and Benefits (AltexSoft)**
    https://www.altexsoft.com/blog/terminal-operating-system/
    _TOS module architecture: vessel planning, yard management, gate operations, equipment control, reporting._

16. **What Is a Terminal Operating System? Key Features and Benefits (LMITAC)**
    https://www.lmitac.com/articles/what-is-a-terminal-operating-system
    _TOS functional overview and KPI monitoring capabilities._

17. **Terminal Operating System — Exploring the Functions and Benefits**
    https://terminaloperatingsystem.com/
    _TOS KPI categories: gate events, truck movements, inventory, vessel operations, equipment productivity._

### Additional Context

18. **Port of the Future (Maritime and Port Authority of Singapore)**
    https://www.mpa.gov.sg/maritime-singapore/port-of-the-future
    _MPA's vision for Singapore's next-generation port infrastructure._

19. **Smart Technology Enables Ports of the Future (Riviera Maritime Media)**
    https://www.rivieramm.com/news-content-hub/news-content-hub/smart-technology-enables-ports-of-the-future-57505
    _GTOS capabilities, AI/ML integration, Next Generation Vessel Traffic Management System._

20. **PSA Corporation Charts a Course for Sustainable Shipping with Multicloud Innovation (Dell)**
    https://www.dell.com/en-us/blog/psa-multicloud-innovation/
    _Multicloud infrastructure, IT solution development acceleration._

21. **World Bank — Singapore PORTNET Case Study**
    https://documents1.worldbank.org/curated/en/099100324110022973/pdf/P176587-04998e7f-0d3c-4419-b209-61d8497e34d7.pdf
    _Historical context on PORTNET and Singapore's port digitisation journey._
