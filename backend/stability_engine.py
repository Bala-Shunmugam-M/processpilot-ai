"""Statistical Stability Engine: SPC, Western Electric rules, CUSUM, instability index, metallisation forecast."""
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd

from config import METALLISATION_TARGET, SPC_VARS, DISPLAY_KEY_TO_LABEL


def compute_control_limits(series: pd.Series, window: int = 30) -> Tuple[float, float, float, float]:
    base = series.iloc[:window]
    mean = float(base.mean())
    std = float(base.std(ddof=0))
    return mean, std, mean + 3 * std, mean - 3 * std


def western_electric_rules(values: np.ndarray, mean: float, std: float) -> List[str]:
    if std <= 1e-9:
        return []
    z = (values - mean) / std
    triggered: List[str] = []
    if np.any(np.abs(z[-1:]) > 3):
        triggered.append("R1_beyond_3sigma")
    if len(z) >= 3:
        last3 = z[-3:]
        if np.sum(last3 > 2) >= 2 or np.sum(last3 < -2) >= 2:
            triggered.append("R2_two_of_three_beyond_2sigma")
    if len(z) >= 5:
        last5 = z[-5:]
        if np.sum(last5 > 1) >= 4 or np.sum(last5 < -1) >= 4:
            triggered.append("R3_four_of_five_beyond_1sigma")
    if len(z) >= 8:
        last8 = z[-8:]
        if np.all(last8 > 0) or np.all(last8 < 0):
            triggered.append("R4_eight_on_one_side")
    return triggered


def cusum_signal(values: np.ndarray, mean: float, std: float, k: float = 0.5, h: float = 5.0) -> Optional[str]:
    if std <= 1e-9 or len(values) < 5:
        return None
    z = (values - mean) / std
    sh = 0.0
    sl = 0.0
    for x in z:
        sh = max(0.0, sh + x - k)
        sl = min(0.0, sl + x + k)
        if sh > h:
            return "high"
        if sl < -h:
            return "low"
    return None


def metallisation_forecast(history: pd.DataFrame, horizon_min: int = 90) -> Dict[str, Any]:
    series = history["metallisation_pct"].iloc[-30:].to_numpy()
    if len(series) < 5:
        return {"horizon_min": horizon_min, "predicted": float(series.mean() if len(series) else 92.0),
                "slope_per_min": 0.0, "below_target_eta_min": None}
    x = np.arange(len(series))
    slope, intercept = np.polyfit(x, series, 1)
    predicted = intercept + slope * (len(series) - 1 + horizon_min)
    eta = None
    if slope < -1e-4:
        last = float(series[-1])
        if last > METALLISATION_TARGET:
            eta = int((METALLISATION_TARGET - last) / slope)
            eta = max(0, min(eta, 600))
    return {
        "horizon_min": horizon_min,
        "predicted": float(predicted),
        "slope_per_min": float(slope),
        "below_target_eta_min": eta,
    }


def analyze(history: pd.DataFrame) -> Dict[str, Any]:
    if len(history) < 30:
        return {
            "status": "WARMING_UP",
            "instability_index": 0.0,
            "signals": [],
            "forecast": metallisation_forecast(history),
            "variables": {},
            "metallisation_now": float(history["metallisation_pct"].iloc[-1]) if len(history) else 92.0,
        }

    signals_all: Dict[str, Dict[str, Any]] = {}
    weighted_score = 0.0

    for var in SPC_VARS:
        mean, std, ucl, lcl = compute_control_limits(history[var], window=30)
        recent = history[var].iloc[-30:].to_numpy()
        rules = western_electric_rules(recent, mean, std)
        cs = cusum_signal(recent, mean, std)

        last = float(recent[-1])
        z = (last - mean) / std if std > 1e-9 else 0.0
        rolling_std = float(history[var].iloc[-15:].std(ddof=0))
        ratio = rolling_std / std if std > 1e-9 else 1.0

        sev = 0.0
        sev += 35.0 if "R1_beyond_3sigma" in rules else 0.0
        sev += 20.0 if "R2_two_of_three_beyond_2sigma" in rules else 0.0
        sev += 12.0 if "R3_four_of_five_beyond_1sigma" in rules else 0.0
        sev += 10.0 if "R4_eight_on_one_side" in rules else 0.0
        if cs:
            sev += 18.0
        if ratio > 1.6:
            sev += 12.0

        signals_all[var] = {
            "mean": mean, "std": std, "ucl": ucl, "lcl": lcl,
            "last": last, "z": z,
            "rolling_std": rolling_std,
            "rolling_std_ratio": ratio,
            "rules": rules, "cusum": cs, "severity": sev,
        }
        weighted_score += sev

    instability = float(min(100.0, weighted_score / 2.5))
    forecast = metallisation_forecast(history)
    if forecast["predicted"] < METALLISATION_TARGET:
        instability = min(100.0, instability + (METALLISATION_TARGET - forecast["predicted"]) * 5.0)

    if instability < 20:
        status = "STABLE"
    elif instability < 45:
        status = "WARNING"
    elif instability < 70:
        status = "DRIFT"
    else:
        status = "HIGH_RISK"

    triggered_signals = []
    for var, s in signals_all.items():
        if s["rules"] or s["cusum"] or s["rolling_std_ratio"] > 1.6:
            triggered_signals.append({
                "variable": var,
                "variable_label": DISPLAY_KEY_TO_LABEL.get(var, var),
                "z": round(s["z"], 2),
                "last": round(s["last"], 3),
                "rules": s["rules"],
                "cusum": s["cusum"],
                "rolling_std_ratio": round(s["rolling_std_ratio"], 2),
                "severity": round(s["severity"], 1),
                "ucl": round(s["ucl"], 3),
                "lcl": round(s["lcl"], 3),
            })
    triggered_signals.sort(key=lambda x: -x["severity"])

    return {
        "status": status,
        "instability_index": round(instability, 1),
        "signals": triggered_signals,
        "forecast": forecast,
        "variables": {
            v: {
                "last": round(s["last"], 3),
                "mean": round(s["mean"], 3),
                "std": round(s["std"], 3),
                "z": round(s["z"], 2),
                "ucl": round(s["ucl"], 3),
                "lcl": round(s["lcl"], 3),
                "rolling_std_ratio": round(s["rolling_std_ratio"], 2),
                "rules": s["rules"],
                "cusum": s["cusum"],
            }
            for v, s in signals_all.items()
        },
        "metallisation_now": float(history["metallisation_pct"].iloc[-1]),
    }


def detect_alerts_from_analysis(analysis: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Build human-readable alert objects from current analysis."""
    alerts: List[Dict[str, Any]] = []
    status = analysis["status"]
    if status in ("DRIFT", "HIGH_RISK"):
        alerts.append({
            "severity": status.lower(),
            "title": f"Process status: {status.replace('_',' ').title()}",
            "detail": f"Instability index {analysis['instability_index']}. {len(analysis['signals'])} variable(s) showing abnormal behavior.",
        })
    elif status == "WARNING":
        alerts.append({
            "severity": "warning",
            "title": "Process drift detected",
            "detail": f"Instability index {analysis['instability_index']}. Early signs of variation.",
        })

    # Specific signal alerts
    for s in analysis.get("signals", [])[:6]:
        sev = "warning"
        if "R1_beyond_3sigma" in s["rules"]:
            sev = "highrisk"
        elif s["rules"]:
            sev = "drift"
        elif s["cusum"]:
            sev = "warning"
        title = f"{s['variable_label']} {'beyond control limits' if 'R1_beyond_3sigma' in s['rules'] else 'drift detected'}"
        rules_text = ", ".join(s["rules"]) if s["rules"] else (f"CUSUM {s['cusum']}" if s["cusum"] else "variance inflation")
        alerts.append({
            "severity": sev,
            "title": title,
            "detail": f"z={s['z']}, {rules_text}",
            "variable": s["variable"],
        })

    # Forecast alert
    fc = analysis.get("forecast") or {}
    if fc.get("below_target_eta_min") is not None:
        alerts.append({
            "severity": "drift",
            "title": "Metallisation projected below target",
            "detail": f"Predicted to fall below {METALLISATION_TARGET}% in ~{fc['below_target_eta_min']} min.",
        })
    return alerts
