# TOS Service Dependency Tree — Design Document
**Version:** 1.0
**Tab:** TOS Service Analyzer
**Audience:** PSA Singapore — Customer-facing PoV (data is simulated)

---

## Overview

The TOS Service Analyzer is a third dashboard tab in the PSA Port Command Center that visualises the dependency relationships between business services, operational domains, TOS subsystems, and digital infrastructure — inspired by Splunk ITSI's Service Analyzer tree view.

It answers the key NOC question: **"If this infra component degrades, what operations are impacted?"**

---

## Service Taxonomy (4 Tiers)

```
Tier 1 — Business Outcome
  └── PSA Terminal Service

Tier 2 — Operational Domains
  ├── Berth Operations
  ├── Container Handling (STS Cranes)
  ├── Yard Operations (ARMG + Blocks)
  ├── AGV Transport
  └── Gate Operations

Tier 3 — GTOS Subsystems
  ├── Vessel Planning      → supports Berth Ops
  ├── Yard Management      → supports Yard Ops
  ├── Equipment Control    → supports Container Handling, Yard Ops, AGV
  ├── Gate Operations      → supports Gate Ops
  └── Event Broker (EDA)   → supports all domains (EDA backbone)

Tier 4 — Digital Infrastructure
  ├── 5G Network
  ├── Wired / Wireless
  ├── Event Broker
  ├── Edge Compute
  ├── SCADA / PLC
  └── Data Centre
```

### T3 → T4 Dependency Map

| TOS Subsystem    | Depends On                              |
|------------------|-----------------------------------------|
| Vessel Planning  | 5G Network, Event Broker, Data Centre   |
| Yard Management  | Wired/Wireless, Edge Compute, Data Centre |
| Equipment Control | 5G Network, SCADA/PLC, Edge Compute   |
| Gate System      | Wired/Wireless, Data Centre             |
| Event Broker     | Event Broker (infra), Edge Compute      |

---

## Health Rollup Logic

Follows Splunk ITSI's **worst-child override** pattern:

1. **Tier 4** health is derived directly from `InfraNode.status`
2. **Tier 3** health is derived directly from `TosSubsystem.status`
3. **Tier 2** health = worst of its Tier 3 children:
   - Any child `CRITICAL` → parent `CRITICAL`
   - Any child `WARNING` → parent `WARNING`
   - All children `STABLE` → parent `STABLE`
4. **Tier 1** follows the same worst-child rule over all Tier 2 nodes
5. **Health score** (0–100) is the average of children's scores (numeric for the arc/ring display)

### Score Ranges by Status
| Status   | Score Range |
|----------|-------------|
| STABLE   | 82–97       |
| WARNING  | 50–70       |
| CRITICAL | 15–35       |
| UNKNOWN  | 50          |

---

## Visual Design

### Node Anatomy
```
┌──────────────────────────────────────┐
│▌ OPS DOMAIN               ⚠ 2      │  ← tier badge + alert count
│─────────────────────────────────────│
│  Container Handling                  │  ← service name
│  72    Utiliz: 71%  MPH: 24.1       │  ← health score + KPI chips
└──────────────────────────────────────┘
```

- **Left colour stripe** (3px): tier colour (indigo/cyan/violet/slate)
- **Health score**: 0–100, coloured by status (red/amber/green)
- **Alert badge**: top-right, only shown when `relatedAlerts.length > 0`
- **KPI chips**: up to 2 inline chips per node showing key metric + value
- **Glow effect**: critical nodes emit a red glow; warning nodes emit a subtle amber glow

### Tier Colour Coding
| Tier | Domain     | Colour  | Hex     |
|------|------------|---------|---------|
| 1    | Business   | Indigo  | #6366f1 |
| 2    | Ops Domain | Cyan    | #06b6d4 |
| 3    | TOS        | Violet  | #a855f7 |
| 4    | Infra      | Slate   | #64748b |

### Status Colour Coding
| Status   | Colour | Hex     |
|----------|--------|---------|
| STABLE   | Green  | #22c55e |
| WARNING  | Amber  | #f59e0b |
| CRITICAL | Red    | #ef4444 |
| UNKNOWN  | Slate  | #64748b |

### Edge Styling
- **STABLE** edges: slate gray, 1px, semi-transparent
- **WARNING** edges: amber, 1.5px, semi-transparent
- **CRITICAL** edges: red, 1.5px, animated (React Flow `animated: true`)
- All edges use `smoothstep` type with `ArrowClosed` marker

---

## Layout

- **Algorithm**: Dagre left-to-right (`rankdir: 'LR'`)
- **Rank separation**: 140px (horizontal spacing between tiers)
- **Node separation**: 28px (vertical spacing within a tier)
- **Node size**: 196×90px (fixed, uniform)
- **Viewport**: `fitView` on load and on each data refresh
- **Controls**: zoom in/out, fit-view (bottom-left)
- **Minimap**: status-coloured dots (bottom-right)

---

## Interactions

### Node Click → NodeDetailPanel
Clicking a node opens a 300px slide-out panel on the right showing:
- Service name, tier badge, status chip, health score
- **Key Indicators**: all KPIs for this service
- **Active Alerts**: alerts from `PortData.activeAlerts` linked to this service
- **Depends On**: downstream services this node depends on (with status)
- **Upstream Impact**: upstream services that depend on this node (what would be affected by an outage here)

Clicking the same node again, or the ✕ button, closes the panel.

### Severity Filter Bar
Three toggle pills at the top of the canvas:
- **All** — show all 17 nodes
- **Warning+** — hide STABLE nodes; show WARNING and CRITICAL only
- **Critical** — show only CRITICAL nodes

Filtered nodes are hidden (`hidden: true` in React Flow state) without re-running the layout, preserving spatial positions.

### Search
Text input filters visible nodes by service label (case-insensitive substring match). Combined with severity filter.

### Live Updates (30s refresh)
`useEffect` watches `data.serviceTree` prop. On each 30-second data refresh from `App.tsx`:
1. Re-runs `buildRFGraph()` to re-compute positions and health colours
2. Re-runs `setNodes()` and `setEdges()` with the new data
3. Nodes smoothly update colours (React Flow re-renders on data change)

---

## Implementation

### Files Changed / Added
| File | Change |
|------|--------|
| `types.ts` | Added `ServiceNodeKpi`, `ServiceNode`, `ServiceEdge`, `ServiceTreeData`; extended `PortData` |
| `services/mockData.ts` | Added `generateServiceTree()` logic inside `fetchPortData()`; added `serviceTree` to return |
| `components/ServiceDependencyTree.tsx` | New component (~350 lines) |
| `App.tsx` | Added import, third tab button, conditional render |
| `test/serviceTree.test.ts` | 19 tests covering rollup logic, edge validation, alert linkage |
| `test/ServiceDependencyTree.test.tsx` | 18 tests covering rendering, detail panel, filters, live updates |

### Dependencies Added
| Package | Version | Purpose |
|---------|---------|---------|
| `@xyflow/react` | latest v12 | React Flow graph renderer (React 19 compatible) |
| `@dagrejs/dagre` | latest | Dagre hierarchical layout algorithm |

---

## Alert Linkage

Existing `PortData.activeAlerts` are linked to tree nodes via `ServiceNode.relatedAlerts` (array of Alert IDs):

| Alert ID | Equipment | Linked Node |
|----------|-----------|-------------|
| `a1` | AGV-042 | `ops-agv` |
| `a2` | Berth B24 | `ops-berth` |
| `a3` | STS-231 | `ops-crane` |
| `a-critical-network` | 5G Network | `infra-5g` |

---

## Known Limitations (PoV Scope)

- Data is simulated; health scores randomise on every 30-second refresh
- No user-configurable KPI importance weights (ITSI feature)
- No service depth slider (ITSI feature; not needed for 4-tier tree)
- No custom saved views / bookmarks
- Tile Grid view not implemented (tree view only, per design decision)
