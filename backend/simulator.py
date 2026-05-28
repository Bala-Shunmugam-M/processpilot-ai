"""
Sponge iron / DRI kiln data simulator.
Produces realistic, physics-aware process variables every tick (~3s real time = 1 sim minute).
Supports anomaly injection from the Simulation Control Panel.
"""
import asyncio
import math
import random
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import numpy as np

from config import BASELINE, NOISE_STD, METALLISATION_TARGET, SIM_TICK_SECONDS


def _metallisation_from_state(state: Dict[str, float]) -> float:
    t_red = state["kiln_temp_reduction_c"]
    o2 = state["oxygen_pct"]
    moist = state["moisture_pct"]
    feed = state["feed_rate_tph"]
    coal = state["coal_feed_tph"]

    t_score = 1.0 - ((t_red - 1050.0) ** 2) / 20000.0
    o2_pen = max(0.0, (o2 - 3.0)) * 1.6
    m_pen = max(0.0, (moist - 2.0)) * 1.8
    cf_ratio = coal / max(feed, 1e-6)
    cf_pen = abs(cf_ratio - 0.333) * 25.0

    metallisation = 92.0 * t_score - o2_pen - m_pen - cf_pen
    return float(np.clip(metallisation, 60.0, 96.0))


def _shift_for_now(now: datetime) -> str:
    """Map current hour to a Shift (A: 06-14, B: 14-22, C: 22-06)."""
    h = now.hour
    if 6 <= h < 14:
        return "A"
    if 14 <= h < 22:
        return "B"
    return "C"


class KilnSimulator:
    """Long-running simulator. Owns its in-memory state; persistence via callbacks."""

    def __init__(self, seed: int = 7):
        self.rng = np.random.default_rng(seed)
        self.state = dict(BASELINE)
        self.t = 0  # sim minutes since start
        self.injections: List[Dict[str, Any]] = []
        self._running = False
        self._lock = asyncio.Lock()

    # --------- Injection API ---------
    async def inject(self, kind: str, magnitude: float = 1.0, duration_min: int = 50) -> Dict[str, Any]:
        async with self._lock:
            inj = {
                "id": f"inj-{int(datetime.now(timezone.utc).timestamp())}-{kind}",
                "kind": kind,
                "start": self.t,
                "duration": int(duration_min),
                "magnitude": float(magnitude),
                "injected_at": datetime.now(timezone.utc).isoformat(),
            }
            self.injections.append(inj)
            return inj

    async def reset(self) -> None:
        async with self._lock:
            self.injections = []

    def active_injections(self) -> List[Dict[str, Any]]:
        return [i for i in self.injections if i["start"] <= self.t < i["start"] + i["duration"]]

    # --------- Tick ---------
    def _injection_deltas(self) -> Dict[str, float]:
        delta = {k: 0.0 for k in BASELINE.keys()}
        for inj in self.injections:
            if inj["start"] <= self.t < inj["start"] + inj["duration"]:
                frac = (self.t - inj["start"]) / max(inj["duration"], 1)
                ramp = 1.0 - abs(2 * frac - 1)
                m = inj["magnitude"] * ramp
                k = inj["kind"]
                if k == "airflow_drop":
                    delta["airflow_primary_nm3h"] -= 2800.0 * m
                    delta["airflow_secondary_nm3h"] -= 1200.0 * m
                    delta["oxygen_pct"] -= 1.2 * m
                    delta["kiln_temp_reduction_c"] -= 35.0 * m
                elif k == "temp_spike":
                    delta["kiln_temp_reduction_c"] += 70.0 * m
                    delta["kiln_temp_preheat_c"] += 40.0 * m
                    delta["oxygen_pct"] += 0.6 * m
                elif k == "moisture_surge":
                    delta["moisture_pct"] += 2.5 * m
                    delta["kiln_temp_reduction_c"] -= 25.0 * m
                elif k == "rpm_fluctuation":
                    delta["kiln_rpm"] += 0.12 * m * math.sin(self.t * 0.6)
                    delta["retention_time_min"] -= 35.0 * m
                elif k == "feed_imbalance":
                    delta["feed_rate_tph"] += 5.0 * m
                    delta["coal_feed_tph"] -= 1.4 * m
        return delta

    def step(self) -> Dict[str, Any]:
        delta = self._injection_deltas()
        snap: Dict[str, Any] = {}
        for k, base in BASELINE.items():
            if k == "metallisation_pct":
                continue
            noise = float(self.rng.normal(0.0, NOISE_STD.get(k, 0.0)))
            snap[k] = float(base + delta.get(k, 0.0) + noise)
        snap["metallisation_pct"] = _metallisation_from_state(snap)
        snap["t_min"] = self.t
        now = datetime.now(timezone.utc)
        snap["ts"] = now.isoformat()
        snap["shift"] = _shift_for_now(now)
        self.t += 1
        return snap

    # --------- Background loop ---------
    async def run(self, on_tick) -> None:
        """Background runner. on_tick(snapshot_dict) is awaited every tick."""
        self._running = True
        # Warm-up burst (seed initial history quickly so analysis is meaningful)
        for _ in range(60):
            snap = self.step()
            await on_tick(snap)
        while self._running:
            snap = self.step()
            await on_tick(snap)
            await asyncio.sleep(SIM_TICK_SECONDS)

    def stop(self) -> None:
        self._running = False
