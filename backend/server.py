"""
ProcessPilot AI - FastAPI backend
Endpoints:
  GET  /api/health
  GET  /api/process/current
  GET  /api/process/history?minutes=60
  GET  /api/process/analysis
  GET  /api/process/forecast
  GET  /api/alerts/active
  GET  /api/alerts/history
  POST /api/intelligence/analyze        (Claude RCA + recommendations)
  GET  /api/intelligence/latest         (cached last LLM result)
  GET  /api/shifts/comparison
  GET  /api/simulator/state
  GET  /api/simulator/anomalies
  POST /api/simulator/inject
  POST /api/simulator/reset
  POST /api/csv/upload                  (multipart)
  GET  /api/csv/analysis/{id}
"""
from __future__ import annotations

import asyncio
import logging
import os
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import pandas as pd
from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from motor.motor_asyncio import AsyncIOMotorClient
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# Local imports
from config import (
    ANOMALY_CATALOGUE,
    DISPLAY_VARS,
    MAX_KEEP_TICKS,
    METALLISATION_TARGET,
    SPC_VARS,
)
from csv_processor import analyze_csv
from llm_intelligence import analyze_with_llm
from models import AnomalyInjectRequest
from simulator import KilnSimulator
from stability_engine import analyze, detect_alerts_from_analysis

# -----------------------------------------------------------------------------
# Database
# -----------------------------------------------------------------------------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# In-memory simulator (single instance)
sim = KilnSimulator(seed=7)
# In-memory caches
_latest_snapshot: Dict[str, Any] = {}
_latest_alerts: List[Dict[str, Any]] = []
_latest_llm: Optional[Dict[str, Any]] = None
_sim_task: Optional[asyncio.Task] = None


# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------
def _serialize(doc: Dict[str, Any]) -> Dict[str, Any]:
    """Strip Mongo _id and ensure JSON-safe types."""
    if not doc:
        return doc
    d = {k: v for k, v in doc.items() if k != "_id"}
    for k, v in list(d.items()):
        if isinstance(v, datetime):
            d[k] = v.isoformat()
    return d


async def _store_tick(snap: Dict[str, Any]) -> None:
    """Persist tick + run stability analysis + emit alerts."""
    global _latest_snapshot, _latest_alerts

    _latest_snapshot = snap

    try:
        await db.process_data.insert_one(dict(snap))
    except Exception as e:  # pragma: no cover
        logging.error(f"insert tick failed: {e}")

    # Bound size of process_data collection
    try:
        count = await db.process_data.count_documents({})
        if count > MAX_KEEP_TICKS + 200:
            cursor = db.process_data.find({}, {"_id": 1, "t_min": 1}).sort("t_min", 1).limit(count - MAX_KEEP_TICKS)
            old_ids = [d["_id"] async for d in cursor]
            if old_ids:
                await db.process_data.delete_many({"_id": {"$in": old_ids}})
    except Exception:
        pass

    # Periodic analysis (every 5 ticks to save CPU)
    if snap["t_min"] % 5 == 0:
        try:
            history = await _load_history_df(minutes=60)
            if len(history) >= 30:
                a = analyze(history)
                alerts = detect_alerts_from_analysis(a)
                _latest_alerts = alerts
                # Persist new alert objects
                if alerts:
                    docs = [
                        {
                            "id": str(uuid.uuid4()),
                            "ts": snap["ts"],
                            "t_min": snap["t_min"],
                            **al,
                        }
                        for al in alerts
                    ]
                    try:
                        await db.alerts.insert_many(docs)
                    except Exception:
                        pass
                # Persist analysis snapshot for current status
                try:
                    await db.analysis_cache.update_one(
                        {"key": "latest"},
                        {"$set": {"value": a, "ts": snap["ts"]}},
                        upsert=True,
                    )
                except Exception:
                    pass
        except Exception as e:  # pragma: no cover
            logging.error(f"analysis error: {e}")


async def _load_history_df(minutes: int = 60) -> pd.DataFrame:
    """Fetch last `minutes` ticks ordered ascending by t_min."""
    if not _latest_snapshot:
        return pd.DataFrame()
    last_t = _latest_snapshot["t_min"]
    cursor = (
        db.process_data.find({"t_min": {"$gt": last_t - minutes * 2}}, {"_id": 0})
        .sort("t_min", 1)
    )
    rows = await cursor.to_list(length=minutes * 4)
    if not rows:
        return pd.DataFrame()
    return pd.DataFrame(rows).sort_values("t_min").reset_index(drop=True)


# -----------------------------------------------------------------------------
# Lifespan
# -----------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    global _sim_task
    logging.info("Starting ProcessPilot simulator ...")

    # Clean ephemeral collections at start so we always begin fresh
    try:
        await db.process_data.delete_many({})
        await db.alerts.delete_many({})
        await db.analysis_cache.delete_many({})
    except Exception:
        pass

    _sim_task = asyncio.create_task(sim.run(_store_tick))
    yield
    sim.stop()
    if _sim_task:
        _sim_task.cancel()
        try:
            await _sim_task
        except asyncio.CancelledError:
            pass
    client.close()


# -----------------------------------------------------------------------------
# App
# -----------------------------------------------------------------------------
app = FastAPI(title="ProcessPilot AI", version="1.0.0", lifespan=lifespan)
api = APIRouter(prefix="/api")


# ----------------------- Health ----------------------------------------------
@api.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0", "sim_t_min": sim.t}


# ----------------------- Process snapshots -----------------------------------
@api.get("/process/current")
async def process_current():
    if not _latest_snapshot:
        return {"snapshot": None, "analysis": None, "ready": False}
    history = await _load_history_df(minutes=60)
    if len(history) < 5:
        return {"snapshot": _latest_snapshot, "analysis": None, "ready": False}
    a = analyze(history)
    return {
        "snapshot": _latest_snapshot,
        "analysis": a,
        "alerts": detect_alerts_from_analysis(a),
        "ready": len(history) >= 30,
        "display_vars": DISPLAY_VARS,
        "metallisation_target": METALLISATION_TARGET,
    }


@api.get("/process/history")
async def process_history(minutes: int = 60):
    minutes = max(10, min(int(minutes), 240))
    df = await _load_history_df(minutes=minutes)
    if df.empty:
        return {"rows": [], "control_limits": {}}
    # control limits computed from first 30 rows
    limits: Dict[str, Dict[str, float]] = {}
    if len(df) >= 30:
        a = analyze(df)
        for k, v in a["variables"].items():
            limits[k] = {"ucl": v["ucl"], "lcl": v["lcl"], "cl": v["mean"]}
    keep_cols = ["ts", "t_min", "shift"] + SPC_VARS + ["metallisation_pct"]
    df = df[[c for c in keep_cols if c in df.columns]]
    rows = df.tail(minutes).to_dict(orient="records")
    return {"rows": rows, "control_limits": limits, "metallisation_target": METALLISATION_TARGET}


@api.get("/process/forecast")
async def process_forecast():
    df = await _load_history_df(minutes=60)
    if df.empty:
        return {"forecast": None}
    a = analyze(df)
    return {"forecast": a["forecast"], "metallisation_now": a["metallisation_now"], "target": METALLISATION_TARGET}


# ----------------------- Alerts ----------------------------------------------
@api.get("/alerts/active")
async def alerts_active():
    return {"alerts": _latest_alerts}


@api.get("/alerts/history")
async def alerts_history(limit: int = 50):
    limit = max(5, min(int(limit), 200))
    cursor = db.alerts.find({}, {"_id": 0}).sort("t_min", -1).limit(limit)
    rows = await cursor.to_list(length=limit)
    return {"alerts": rows}


# ----------------------- Intelligence (LLM) ----------------------------------
@api.post("/intelligence/analyze")
async def intelligence_analyze():
    global _latest_llm
    df = await _load_history_df(minutes=60)
    if len(df) < 30:
        raise HTTPException(status_code=425, detail="Not enough samples yet. Please wait a few seconds.")
    a = analyze(df)
    try:
        llm = await analyze_with_llm(a)
    except Exception as e:
        logging.exception("LLM analyze failed")
        raise HTTPException(status_code=502, detail=f"LLM analysis failed: {e}")

    doc = {
        "id": str(uuid.uuid4()),
        "ts": datetime.now(timezone.utc).isoformat(),
        "t_min": int(df["t_min"].iloc[-1]),
        "analysis": a,
        "llm": llm,
    }
    try:
        await db.intelligence_runs.insert_one(dict(doc))
    except Exception:
        pass
    _latest_llm = doc
    return _serialize(doc)


@api.get("/intelligence/latest")
async def intelligence_latest():
    if _latest_llm:
        return _serialize(_latest_llm)
    doc = await db.intelligence_runs.find_one({}, {"_id": 0}, sort=[("t_min", -1)])
    return doc or {"empty": True}


# ----------------------- Shifts ----------------------------------------------
@api.get("/shifts/comparison")
async def shifts_comparison():
    df = await _load_history_df(minutes=240)
    if df.empty or "shift" not in df.columns:
        return {"shifts": []}
    out = []
    for sh in ("A", "B", "C"):
        sdf = df[df["shift"] == sh]
        if sdf.empty:
            out.append({"shift": sh, "samples": 0})
            continue
        stats = {}
        # Variance ratio per variable vs first 30 rows of whole dataset (baseline window)
        for var in SPC_VARS:
            base_std = float(df[var].iloc[:30].std(ddof=0)) if len(df) >= 30 else 1.0
            s_std = float(sdf[var].std(ddof=0))
            stats[var] = {
                "mean": round(float(sdf[var].mean()), 3),
                "std": round(s_std, 4),
                "ratio": round(s_std / base_std if base_std > 1e-9 else 1.0, 2),
            }
        met = sdf["metallisation_pct"]
        # consistency: 100 - mean ratio over SPC_VARS scaled
        avg_ratio = sum(stats[v]["ratio"] for v in SPC_VARS) / len(SPC_VARS)
        consistency = max(0.0, min(100.0, 100.0 - (avg_ratio - 1.0) * 60.0))
        out.append({
            "shift": sh,
            "samples": int(len(sdf)),
            "metallisation_mean": round(float(met.mean()), 2),
            "metallisation_min": round(float(met.min()), 2),
            "metallisation_max": round(float(met.max()), 2),
            "below_target_pct": round(float((met < METALLISATION_TARGET).mean() * 100), 1),
            "avg_variance_ratio": round(avg_ratio, 2),
            "consistency_score": round(consistency, 1),
            "variables": stats,
        })
    return {"shifts": out}


# ----------------------- Simulator -------------------------------------------
@api.get("/simulator/state")
async def simulator_state():
    return {
        "t_min": sim.t,
        "running": True,
        "active_injections": sim.active_injections(),
        "all_injections": sim.injections[-20:],
    }


@api.get("/simulator/anomalies")
async def simulator_anomalies():
    return {"anomalies": ANOMALY_CATALOGUE}


@api.post("/simulator/inject")
async def simulator_inject(req: AnomalyInjectRequest):
    valid = {a["kind"] for a in ANOMALY_CATALOGUE}
    if req.kind not in valid:
        raise HTTPException(status_code=400, detail=f"Unknown anomaly '{req.kind}'. Valid: {sorted(valid)}")
    inj = await sim.inject(kind=req.kind, magnitude=req.magnitude, duration_min=req.duration_min)
    return {"injected": inj}


@api.post("/simulator/reset")
async def simulator_reset():
    await sim.reset()
    return {"ok": True, "cleared": True}


# ----------------------- CSV upload ------------------------------------------
@api.post("/csv/upload")
async def csv_upload(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a .csv file.")
    content = await file.read()
    try:
        report = analyze_csv(content)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logging.exception("CSV analyze failed")
        raise HTTPException(status_code=500, detail=f"CSV processing failed: {e}")

    rec_id = str(uuid.uuid4())
    doc = {
        "id": rec_id,
        "ts": datetime.now(timezone.utc).isoformat(),
        "filename": file.filename,
        "report": report,
    }
    try:
        await db.csv_runs.insert_one(dict(doc))
    except Exception:
        pass
    return _serialize(doc)


@api.get("/csv/analysis/{rec_id}")
async def csv_analysis(rec_id: str):
    doc = await db.csv_runs.find_one({"id": rec_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    return doc


# ----------------------- Register & CORS --------------------------------------
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
