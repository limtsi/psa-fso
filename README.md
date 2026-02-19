# PSA Port Command Center

A React + TypeScript dashboard mimicking Splunk ITSI Glass Tables for PSA Singapore port operations monitoring. Features real-time operational metrics, automated equipment tracking, and AI-powered shift briefings.

## Features

- **Dual-View Dashboard**: Executive overview and operations command views
- **Real-time Monitoring**: Berth occupancy, quay cranes, AGV fleet, yard blocks
- **Alert Management**: Multi-tier alert system with critical modals and warning banners
- **AI Intelligence**: Natural language shift briefings powered by local Ollama LLM
- **Service Dependency Tree**: Visual service health and dependency tracking
- **Dark Theme**: Optimized for 24/7 control room operations

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS (CDN)
- **Charts**: Recharts
- **AI**: Ollama (qwen3:8b model, running locally)
- **Testing**: Vitest + React Testing Library

## Prerequisites

1. **Node.js** (v18 or higher)
2. **Ollama** with `qwen3:8b` model installed

### Installing Ollama

1. Download and install Ollama from [https://ollama.ai](https://ollama.ai)
2. Pull the required model:
   ```bash
   ollama pull qwen3:8b
   ```
3. Verify installation:
   ```bash
   ollama list
   ```

## Quick Start

### Option 1: Automated Startup (Recommended)

```bash
npm install
./scripts/startup.sh
```

This script automatically:
- Starts Ollama server
- Pulls qwen3:8b model if not present
- Starts Vite dev server at http://localhost:3000

To stop everything:
```bash
./scripts/shutdown.sh
```

### Option 2: Manual Startup

```bash
# Terminal 1: Start Ollama
ollama serve

# Terminal 2: Start dev server
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

## Available Commands

```bash
npm install          # Install dependencies
npm run dev          # Start dev server at http://localhost:3000
npm run build        # Production build to dist/
npm run preview      # Preview production build locally
npm run test         # Run Vitest test suite
npm run test:ui      # Run Vitest with UI
npm run test:coverage # Run tests with coverage report

# Lifecycle scripts
./scripts/startup.sh     # Start Ollama + dev server
./scripts/shutdown.sh    # Stop both gracefully
```

## Documentation

- **CLAUDE.md** - Development guide for AI assistants
- **documentation/executive-overview-design.md** - Executive Dashboard specs
- **documentation/operations-command-design.md** - Operations Command specs
- **documentation/alert-system-implementation.md** - Alert system architecture
- **documentation/glossary.md** - Port operations terminology
- **documentation/service-dependency-tree-design.md** - Service analyzer design

## Project Structure

```
├── App.tsx                 # Main app with state orchestration
├── components/             # React components
├── services/mockData.ts    # Simulated port metrics
├── ollamaService.ts        # Ollama API integration
├── types.ts                # TypeScript interfaces
├── constants.tsx           # Colors and icons
├── hooks/                  # Custom React hooks
├── scripts/                # Startup/shutdown automation
├── test/                   # Vitest tests
└── documentation/          # Design docs
```

## Port Operations Context

This dashboard models **PSA Tuas Port Phase 1**:
- **Fingers 2 & 3**: Operational (live data)
- **Fingers 1 & 4**: Future placement (shown as dashed outlines)
- **32 STS Cranes**: Ship-to-Shore quay cranes
- **16 ARMG Cranes**: Automated yard cranes
- **150 AGVs**: Automated guided vehicles with 18 charging stations

## Development

Data refreshes every 30 seconds. All metrics are simulated via `services/mockData.ts`.

The AI intelligence panel calls local Ollama API at `http://localhost:11434/api/generate` to generate shift briefings based on current metrics.

## License

Proprietary - PSA Singapore Proof of Value
