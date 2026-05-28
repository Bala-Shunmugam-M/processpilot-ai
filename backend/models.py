"""Pydantic models used by FastAPI endpoints."""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, ConfigDict


class AnomalyInjectRequest(BaseModel):
    kind: str = Field(..., description="One of airflow_drop|temp_spike|moisture_surge|rpm_fluctuation|feed_imbalance")
    magnitude: float = Field(1.0, ge=0.1, le=2.5)
    duration_min: int = Field(50, ge=5, le=240)


class HealthResponse(BaseModel):
    status: str
    version: str


class ProcessSnapshot(BaseModel):
    model_config = ConfigDict(extra="ignore")
    ts: str
    t_min: int
    shift: str
    kiln_temp_preheat_c: float
    kiln_temp_reduction_c: float
    airflow_primary_nm3h: float
    airflow_secondary_nm3h: float
    oxygen_pct: float
    feed_rate_tph: float
    coal_feed_tph: float
    kiln_rpm: float
    moisture_pct: float
    retention_time_min: float
    metallisation_pct: float


class AnalysisResponse(BaseModel):
    status: str
    instability_index: float
    signals: List[Dict[str, Any]]
    forecast: Optional[Dict[str, Any]]
    variables: Dict[str, Any]
    metallisation_now: float
