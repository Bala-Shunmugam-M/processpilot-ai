"""Historical CSV stability analyzer.
Accepts CSVs with columns matching BASELINE keys (subset OK; missing cols are estimated).
Returns a comprehensive report: drift periods, variable rankings, summary, recommendations.
"""
import io
from typing import Any, Dict, List

import numpy as np
import pandas as pd

from config import SPC_VARS, METALLISATION_TARGET, DISPLAY_KEY_TO_LABEL, BASELINE
from stability_engine import analyze


def _coerce_columns(df: pd.DataFrame) -> pd.DataFrame:
    # Be permissive: match case-insensitive and common synonyms
    rename = {}
    cols_lc = {c.lower().strip(): c for c in df.columns}
    aliases = {
        "kiln_temp_reduction_c": ["kiln_temp_reduction_c", "reduction_temp", "reduction_zone_temp", "t_red"],
        "kiln_temp_preheat_c":   ["kiln_temp_preheat_c",   "preheat_temp",   "preheat_zone_temp",   "t_pre"],
        "airflow_primary_nm3h":  ["airflow_primary_nm3h",  "primary_airflow", "air_primary"],
        "airflow_secondary_nm3h":["airflow_secondary_nm3h","secondary_airflow","air_secondary"],
        "oxygen_pct":            ["oxygen_pct", "o2", "oxygen", "o2_pct"],
        "feed_rate_tph":         ["feed_rate_tph", "feed_rate", "feed", "ore_feed"],
        "coal_feed_tph":         ["coal_feed_tph", "coal_feed", "coal"],
        "kiln_rpm":              ["kiln_rpm", "rpm", "rotation"],
        "moisture_pct":          ["moisture_pct", "moisture"],
        "retention_time_min":    ["retention_time_min", "retention_time", "retention"],
        "metallisation_pct":     ["metallisation_pct", "metallisation", "met"],
    }
    for canonical, alts in aliases.items():
        for a in alts:
            if a.lower() in cols_lc:
                rename[cols_lc[a.lower()]] = canonical
                break
    df = df.rename(columns=rename)
    # Fill missing required columns with baseline + small noise
    for v in list(BASELINE.keys()):
        if v not in df.columns:
            df[v] = BASELINE[v]
    # Drop non-numeric junk for the SPC columns
    for v in list(BASELINE.keys()):
        df[v] = pd.to_numeric(df[v], errors="coerce")
    df = df.dropna(subset=["metallisation_pct"], how="any")
    if len(df) < 30:
        raise ValueError("CSV must contain at least 30 valid rows to compute SPC limits.")
    return df.reset_index(drop=True)


def analyze_csv(content_bytes: bytes) -> Dict[str, Any]:
    df = pd.read_csv(io.BytesIO(content_bytes))
    df = _coerce_columns(df)

    # Walk through history minute-by-minute computing analysis
    final = analyze(df)

    # Drift periods: contiguous spans of status in (DRIFT, HIGH_RISK)
    window = 50  # analyze rolling windows for status
    drift_periods: List[Dict[str, Any]] = []
    span_start = None
    statuses_timeline: List[Dict[str, Any]] = []

    step = max(1, len(df) // 200)  # ~200 evaluations across the file
    for i in range(window, len(df), step):
        a = analyze(df.iloc[:i + 1])
        statuses_timeline.append({"i": int(i), "status": a["status"], "instability": a["instability_index"]})
        if a["status"] in ("DRIFT", "HIGH_RISK"):
            if span_start is None:
                span_start = i
        else:
            if span_start is not None:
                drift_periods.append({"start": int(span_start), "end": int(i), "len": int(i - span_start)})
                span_start = None
    if span_start is not None:
        drift_periods.append({"start": int(span_start), "end": int(len(df) - 1), "len": int(len(df) - 1 - span_start)})

    # Variable ranking by overall std/baseline std ratio
    ranking = []
    for var in SPC_VARS:
        base = df[var].iloc[:30]
        base_std = float(base.std(ddof=0))
        full_std = float(df[var].std(ddof=0))
        ratio = full_std / base_std if base_std > 1e-9 else 1.0
        ranking.append({
            "variable": var,
            "label": DISPLAY_KEY_TO_LABEL.get(var, var),
            "baseline_std": round(base_std, 4),
            "full_std": round(full_std, 4),
            "variability_ratio": round(ratio, 2),
        })
    ranking.sort(key=lambda x: -x["variability_ratio"])

    # Summary
    met = df["metallisation_pct"]
    summary = {
        "rows": int(len(df)),
        "metallisation": {
            "min": round(float(met.min()), 2),
            "max": round(float(met.max()), 2),
            "mean": round(float(met.mean()), 2),
            "below_target_pct": round(float((met < METALLISATION_TARGET).mean() * 100), 1),
        },
        "final_status": final["status"],
        "final_instability": final["instability_index"],
        "drift_periods": drift_periods,
        "variable_ranking": ranking[:8],
        "timeline": statuses_timeline,
    }
    # Sample series for charting (downsample)
    sample_idx = np.linspace(0, len(df) - 1, num=min(200, len(df))).astype(int)
    sample = df.iloc[sample_idx][SPC_VARS + ["metallisation_pct"]].copy()
    sample.insert(0, "i", sample_idx)
    summary["series"] = sample.round(3).to_dict(orient="records")
    return summary
