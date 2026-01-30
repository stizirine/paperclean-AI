"""
Service de réécriture IA : OpenAI, Anthropic ou Ollama (fallback).
"""
import time
import httpx
import logging

from app.utils.settings import settings
from app.services.humanizer_service import get_humanization_prompt

logger = logging.getLogger(__name__)


REWRITE_SYSTEM = (
    "Tu es un expert en rédaction qui réécrit des textes pour les rendre plus clairs, "
    "naturels et professionnels. Préserve le sens et les informations importantes. "
    "Réponds toujours dans la même langue que le texte fourni (ne change pas de langue)."
)


def rewrite_with_openai(text: str, level: str = "style") -> str:
    """Réécriture via OpenAI API (si clé configurée)."""
    key = getattr(settings, "openai_api_key", None) or ""
    if not key:
        raise ValueError("OpenAI API key not configured")
    prompt = get_humanization_prompt(text, level)
    with httpx.Client(timeout=60.0) as client:
        resp = client.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            json={
                "model": "gpt-4o-mini",
                "messages": [
                    {"role": "system", "content": REWRITE_SYSTEM},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.7,
            },
        )
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"].strip()


def rewrite_with_anthropic(text: str, level: str = "style") -> str:
    """Réécriture via Anthropic API (si clé configurée)."""
    key = getattr(settings, "anthropic_api_key", None) or ""
    if not key:
        raise ValueError("Anthropic API key not configured")
    prompt = get_humanization_prompt(text, level)
    with httpx.Client(timeout=60.0) as client:
        resp = client.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": key,
                "anthropic-version": "2023-06-01",
                "Content-Type": "application/json",
            },
            json={
                "model": "claude-3-haiku-20240307",
                "max_tokens": 4096,
                "system": REWRITE_SYSTEM,
                "messages": [{"role": "user", "content": prompt}],
            },
        )
        resp.raise_for_status()
        data = resp.json()
        return data["content"][0]["text"].strip()


def rewrite_with_ollama(text: str, level: str = "style") -> str:
    """Réécriture via Ollama (fallback local)."""
    prompt = get_humanization_prompt(text, level)
    with httpx.Client(timeout=120.0) as client:
        resp = client.post(
            f"{settings.ollama_base_url}/api/chat",
            json={
                "model": settings.ollama_model,
                "messages": [
                    {"role": "system", "content": REWRITE_SYSTEM},
                    {"role": "user", "content": prompt},
                ],
                "stream": False,
                "options": {"temperature": 0.7},
            },
        )
        resp.raise_for_status()
        result = resp.json()
        return result["message"]["content"].strip()


def rewrite_text(text: str, model: str = "auto", level: str = "style") -> tuple[str, str, int]:
    """
    Réécrit le texte avec le modèle demandé (openai, anthropic, ollama, auto).
    Retourne (texte_réécrit, modèle_utilisé, temps_ms).
    """
    start = time.time()
    if model == "openai":
        out = rewrite_with_openai(text, level)
        used = "openai"
    elif model == "anthropic":
        out = rewrite_with_anthropic(text, level)
        used = "anthropic"
    elif model == "ollama":
        out = rewrite_with_ollama(text, level)
        used = "ollama"
    else:
        try:
            out = rewrite_with_openai(text, level)
            used = "openai"
        except Exception:
            try:
                out = rewrite_with_anthropic(text, level)
                used = "anthropic"
            except Exception:
                out = rewrite_with_ollama(text, level)
                used = "ollama"
    elapsed_ms = int((time.time() - start) * 1000)
    return out, used, elapsed_ms
