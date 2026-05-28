"""Centralized constants for ProcessPilot AI backend."""

BASELINE = {
    "kiln_temp_preheat_c":      950.0,
    "kiln_temp_reduction_c":   1050.0,
    "airflow_primary_nm3h":   18000.0,
    "airflow_secondary_nm3h":  9000.0,
    "oxygen_pct":                 3.5,
    "feed_rate_tph":             42.0,
    "coal_feed_tph":             14.0,
    "kiln_rpm":                   0.55,
    "moisture_pct":               2.2,
    "retention_time_min":       480.0,
    "metallisation_pct":         92.0,
}

NOISE_STD = {
    "kiln_temp_preheat_c":       4.0,
    "kiln_temp_reduction_c":     5.0,
    "airflow_primary_nm3h":    150.0,
    "airflow_secondary_nm3h":   80.0,
    "oxygen_pct":                0.10,
    "feed_rate_tph":             0.30,
    "coal_feed_tph":             0.15,
    "kiln_rpm":                  0.008,
    "moisture_pct":              0.10,
    "retention_time_min":        4.0,
}

# Variables shown in UI cards + SPC charts (order matters)
DISPLAY_VARS = [
    {"key": "kiln_temp_reduction_c",   "label": "Reduction Zone Temp",  "unit": "°C",     "group": "thermal"},
    {"key": "kiln_temp_preheat_c",     "label": "Pre-Heat Zone Temp",   "unit": "°C",     "group": "thermal"},
    {"key": "airflow_primary_nm3h",    "label": "Primary Airflow",      "unit": "Nm³/h",  "group": "air"},
    {"key": "airflow_secondary_nm3h",  "label": "Secondary Airflow",    "unit": "Nm³/h",  "group": "air"},
    {"key": "oxygen_pct",              "label": "Excess Oxygen",        "unit": "%",      "group": "air"},
    {"key": "feed_rate_tph",           "label": "Iron Ore Feed",        "unit": "t/h",    "group": "feed"},
    {"key": "coal_feed_tph",           "label": "Coal Feed",            "unit": "t/h",    "group": "feed"},
    {"key": "kiln_rpm",                "label": "Kiln Rotation",        "unit": "rpm",    "group": "mech"},
    {"key": "moisture_pct",            "label": "Inlet Moisture",       "unit": "%",      "group": "feed"},
    {"key": "retention_time_min",      "label": "Retention Time",       "unit": "min",    "group": "mech"},
]

DISPLAY_KEY_TO_LABEL = {v["key"]: v["label"] for v in DISPLAY_VARS}
SPC_VARS = [v["key"] for v in DISPLAY_VARS]

METALLISATION_TARGET = 90.0
METALLISATION_MIN_OK = 88.0

# Simulator ticks each 3 seconds (1 sim minute per tick)
SIM_TICK_SECONDS = 3.0

# How many recent ticks to keep "warm" in MongoDB for analysis
MAX_KEEP_TICKS = 2000

# Anomaly catalogue (UI displays this)
ANOMALY_CATALOGUE = [
    {"kind": "airflow_drop",     "label": "Airflow Drop",       "description": "Primary + Secondary airflow collapse; O2 falls"},
    {"kind": "temp_spike",       "label": "Temperature Spike",  "description": "Reduction + Preheat zones overshoot"},
    {"kind": "moisture_surge",   "label": "Moisture Surge",     "description": "Feed moisture spikes; reduction temp dips"},
    {"kind": "rpm_fluctuation",  "label": "RPM Fluctuation",    "description": "Kiln rotation oscillation; retention time drops"},
    {"kind": "feed_imbalance",   "label": "Feed/Coal Imbalance","description": "Iron ore feed up while coal drops"},
]
