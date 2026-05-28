# ProcessPilot AI

> Industrial process stability intelligence platform for sponge iron / DRI rotary kiln operations.

A web-based decision-support system that monitors process variables, detects statistical drift, predicts metallisation deterioration, and surfaces probable root causes — before quality issues hit the floor.

---

## What it does

A Production Manager opens the dashboard and immediately sees:

- **Current process status** — Stable / Warning / Drift / High Risk
- **Composite Instability Index** (0–100) computed from Western Electric SPC rules, CUSUM, and rolling variance
- **Metallisation forecast** with ETA below target
- **AI-driven root cause analysis** with confidence-scored causes and ranked recommendations
- **Live process feed** (simulated, with anomaly injection for testing)
- **Shift-level consistency comparison** (A / B / C)
- **Historical CSV analysis** with drift period detection

---

## Architecture

```
┌──────────────────┐       ┌──────────────────┐       ┌──────────────────┐
│  React Frontend  │ ────▶ │  FastAPI Backend │ ────▶ │   MongoDB        │
│  (Recharts, UI)  │       │  Stability +     │       │   (history,      │
│  Port 3000       │       │  LLM + Sim       │       │    alerts)       │
└──────────────────┘       │  Port 8000       │       └──────────────────┘
                           └────────┬─────────┘
                                    │
                                    ▼
                           ┌──────────────────┐
                           │  Anthropic API   │
                           │  (Claude Sonnet) │
                           └──────────────────┘
```

### Statistical engine

- **SPC control limits**: 3σ baseline from first 30 ticks
- **Western Electric Rules R1–R4**: classical industrial detection
- **CUSUM**: small persistent shifts
- **Rolling-std inflation ratio**: variance growth
- **Composite Instability Index**: weighted score → STABLE / WARNING / DRIFT / HIGH_RISK
- **Linear metallisation forecast**: 30-tick window, ETA below target

### LLM intelligence

- **Model**: Claude Sonnet 4.6 (Anthropic API)
- **Strict JSON schema**: `root_causes`, `recommendations`, `narrative`, `predicted_impact`, `next_checks`
- **Server-side validation**: rejects malformed responses
- **Schema-validated industrial reasoning** based on the statistical snapshot

### Process physics

The simulator models a sponge iron DRI rotary kiln with:
- Realistic baseline values for 11 process variables (kiln temp, airflow, O₂, feed rate, RPM, moisture, retention time, metallisation %)
- Physics-aware metallisation formula: `metallisation = 92 × t_score − o2_pen − moisture_pen − coal/feed_pen`
- Anomaly catalogue (airflow drop, temp spike, moisture surge, RPM fluctuation, feed imbalance) with realistic cross-variable propagation

---

## Tech stack

**Backend**: Python 3.11 · FastAPI · Motor (async MongoDB) · NumPy · Pandas · Anthropic SDK
**Frontend**: React · Recharts · shadcn/ui · Tailwind CSS · Framer Motion · Axios
**Database**: MongoDB Community
**LLM**: Claude Sonnet 4.6 via Anthropic API

---

## Quick start (local Windows)

See [`SETUP.md`](SETUP.md) for the full beginner-friendly guide.

```bash
# After installing Python 3.11, Node.js 20, MongoDB, and getting an Anthropic API key:

# 1. Configure
copy backend\.env.example backend\.env
# Edit backend\.env: paste your ANTHROPIC_API_KEY
copy frontend\.env.example frontend\.env

# 2. One-time install
setup.bat

# 3. Run (every time)
start.bat

# Opens http://localhost:3000
```

---

## API endpoints (16 total)

```
GET    /api/health
GET    /api/process/current        # latest snapshot + analysis + alerts
GET    /api/process/history        # last N minutes of ticks
GET    /api/process/forecast       # metallisation forecast + ETA
GET    /api/alerts/active
GET    /api/alerts/history
POST   /api/intelligence/analyze   # trigger LLM RCA (30-60s)
GET    /api/intelligence/latest
GET    /api/shifts/comparison      # A / B / C consistency stats
GET    /api/simulator/state
GET    /api/simulator/anomalies    # available anomaly types
POST   /api/simulator/inject       # inject anomaly (testing)
POST   /api/simulator/reset
POST   /api/csv/upload             # historical CSV analysis
GET    /api/csv/analysis/{id}
```

---

## Project structure

```
processpilot/
├── backend/
│   ├── config.py              # baselines, noise, display vars
│   ├── simulator.py           # async kiln data generator
│   ├── stability_engine.py    # SPC, WE rules, CUSUM, forecast
│   ├── llm_intelligence.py    # Anthropic SDK wrapper
│   ├── csv_processor.py       # historical CSV analysis
│   ├── models.py              # Pydantic request/response
│   ├── server.py              # FastAPI app, 16 endpoints
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.js
│   │   ├── components/        # 7 reusable widgets + shadcn/ui
│   │   ├── pages/             # 6 page-level components
│   │   └── lib/api.js         # axios client
│   ├── public/
│   ├── package.json
│   └── .env.example
├── sample_kiln.csv            # 300-row demo dataset with built-in anomaly
├── setup.bat
├── start.bat
├── SETUP.md
└── README.md
```

---

## Cost

| Item | Cost |
|---|---|
| Local hosting (your PC) | ₹0 |
| MongoDB Community | ₹0 |
| Anthropic API key (one-time prepaid) | $5 (~₹420) |
| Per AI analysis | ~₹4–12 |

Realistic monthly cost for portfolio demos: **₹0–₹200**.

---

## License

MIT (see LICENSE file).

---

*Built as an MBA Operations portfolio piece. Industrial process intelligence applied to real sponge iron production challenges.*
