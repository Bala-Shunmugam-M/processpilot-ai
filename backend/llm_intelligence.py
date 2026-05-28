"""LLM Root Cause Intelligence - via NVIDIA build.nvidia.com (OpenAI-compatible, free).

Uses your own nvapi- key from build.nvidia.com.
Stateless; returns structured JSON (root_causes, recommendations, narrative, next_checks).

NVIDIA's endpoint is OpenAI-compatible, so we use the standard `openai` library
pointed at https://integrate.api.nvidia.com/v1.
"""
import json
import os
from typing import Any, Dict

from openai import AsyncOpenAI

from config import METALLISATION_TARGET


LLM_SYSTEM_PROMPT = """You are ProcessPilot AI - a senior industrial process engineer specialized in
sponge iron / DRI (Direct Reduced Iron) rotary kiln operations. You diagnose process instability
using SPC signals and operational context, and produce ACTIONABLE recommendations.

You MUST respond in VALID JSON ONLY (no markdown, no prose, no code fences) with this exact schema:
{
  "root_causes": [
    {"cause": "<concise cause>", "confidence": <int 0-100>,
     "signals": ["<variable+rule referenced>"], "explanation": "<1-2 sentences>"}
  ],
  "recommendations": [
    {"action": "<imperative action>", "expected_effect": "<measurable outcome>",
     "risk": "low|medium|high", "priority": <int 1-5>}
  ],
  "narrative": "<2-3 sentence holistic interpretation>",
  "predicted_impact": "<expected operational impact if untreated>",
  "next_checks": ["<thing to inspect>", "<thing to inspect>"]
}

Return AT LEAST 2 root_causes (max 4) and AT LEAST 2 recommendations (max 5). Use confidence
values that reflect signal strength (number of WE rules triggered, CUSUM, z-score magnitude,
rolling std ratio, metallisation forecast trend). Be specific and DRI-relevant. NEVER use markdown."""


# NVIDIA build.nvidia.com - OpenAI-compatible endpoint
NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1"

# Default model. Good free options on build.nvidia.com:
#   meta/llama-3.1-70b-instruct       (solid all-rounder, reliable JSON)
#   meta/llama-3.3-70b-instruct       (newer, if available on your account)
#   nvidia/llama-3.1-nemotron-70b-instruct  (NVIDIA-tuned, strong reasoning)
#   qwen/qwen2.5-72b-instruct         (strong at structured output)
DEFAULT_MODEL = "meta/llama-3.1-70b-instruct"


def _strip_json(text: str) -> str:
    """Strip code fences if the model accidentally wraps JSON in markdown."""
    t = text.strip()
    if t.startswith("```"):
        t = t.strip("`")
        if t.lower().startswith("json"):
            t = t[4:].strip()
    start = t.find("{")
    end = t.rfind("}")
    if start == -1 or end == -1:
        return t
    return t[start:end + 1]


async def analyze_with_llm(analysis: Dict[str, Any]) -> Dict[str, Any]:
    api_key = os.environ.get("NVIDIA_API_KEY") or os.environ.get("ANTHROPIC_API_KEY")
    if not api_key or "PASTE-YOUR-KEY" in api_key:
        raise RuntimeError(
            "AI feature not configured yet. To enable AI Root Cause analysis, "
            "get a free key at https://build.nvidia.com and paste it into "
            "backend/.env (the NVIDIA_API_KEY line), then restart the app."
        )

    model = os.environ.get("NVIDIA_MODEL", DEFAULT_MODEL)
    client = AsyncOpenAI(api_key=api_key, base_url=NVIDIA_BASE_URL)

    payload = {
        "status": analysis["status"],
        "instability_index": analysis["instability_index"],
        "metallisation_now": round(analysis["metallisation_now"], 2),
        "metallisation_target": METALLISATION_TARGET,
        "forecast": analysis["forecast"],
        "triggered_signals": analysis["signals"][:10],
        "current_variables": {k: v["last"] for k, v in analysis["variables"].items()},
        "variable_baselines": {
            k: {"mean": v["mean"], "ucl": v["ucl"], "lcl": v["lcl"]}
            for k, v in analysis["variables"].items()
        },
    }
    user_prompt = (
        "Analyze the following sponge iron / DRI rotary kiln snapshot and produce the diagnostic JSON.\n"
        "Process snapshot (JSON):\n" + json.dumps(payload, indent=2)
    )

    completion = await client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": LLM_SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.3,
        max_tokens=2000,
    )

    response_text = completion.choices[0].message.content or ""

    cleaned = _strip_json(response_text)
    try:
        parsed = json.loads(cleaned)
    except Exception as e:
        raise ValueError(f"LLM returned invalid JSON: {e}\nRaw: {response_text[:500]}")

    if not isinstance(parsed.get("root_causes"), list) or not isinstance(parsed.get("recommendations"), list):
        raise ValueError("LLM response missing root_causes/recommendations arrays")

    return parsed
