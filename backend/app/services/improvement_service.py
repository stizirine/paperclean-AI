"""
Service de suggestions d'amélioration IA pour un document analysé.
Utilise OpenAI, Anthropic ou Ollama (fallback), comme pour la réécriture.
"""
from __future__ import annotations

import logging
import time
from typing import Any, Mapping, Sequence

import httpx

from app.utils.settings import settings

logger = logging.getLogger(__name__)


SUGGEST_SYSTEM = (
    "Tu es un expert en rédaction et en amélioration de documents (académiques, "
    "professionnels ou généraux). Ton rôle est d'analyser un texte et de proposer "
    "des recommandations concrètes pour l'améliorer (clarté, style, structure, ton, "
    "cohérence, lisibilité, crédibilité, etc.). "
    "Réponds toujours dans la même langue que le texte fourni (ne change pas de langue)."
)


def _build_improvement_prompt(
    text: str,
    scores: Mapping[str, Any] | None = None,
    issues: Sequence[Mapping[str, Any]] | None = None,
) -> str:
    """
    Construit un prompt qui résume le contexte (scores + issues) et le texte brut.
    """
    header = (
        "On t'a déjà fourni une analyse automatique de ce document (scores, erreurs, style).\n"
        "En te basant sur ces éléments ET sur le texte lui‑même, propose une liste "
        "de recommandations pour améliorer le document.\n\n"
    )

    parts: list[str] = [header]

    if scores:
        grammar = scores.get("grammar")
        plagiarism = scores.get("plagiarism")
        style = scores.get("style")
        parts.append("Scores:\n")
        if grammar is not None:
            parts.append(f"- Grammaire: {grammar}/100\n")
        if style is not None:
            parts.append(f"- Style: {style}/100\n")
        if plagiarism is not None:
            parts.append(f"- Plagiat (proportion détectée): {plagiarism}%\n")
        parts.append("\n")

    if issues:
        parts.append("Exemples d'erreurs détectées (liste tronquée si très longue):\n")
        for idx, issue in enumerate(issues[:20], start=1):
            itype = issue.get("type") or "inconnue"
            msg = (issue.get("message") or "").strip()
            sugg = (issue.get("suggestion") or "").strip()
            line = f"{idx}. type={itype}"
            if msg:
                line += f" | message={msg}"
            if sugg:
                line += f" | suggestion={sugg}"
            parts.append(line + "\n")
        parts.append("\n")

    parts.append(
        "Texte du document (entre délimiteurs):\n"
        "<<<\n"
        f"{text}\n"
        ">>>\n\n"
        "Ta tâche:\n"
        "- Donne une liste numérotée de 5 à 10 recommandations maximum.\n"
        "- Sois concret et actionnable (par ex. \"Raccourcir les phrases trop longues\", "
        "\"Clarifier la thèse en introduction\", etc.).\n"
        "- Regroupe les remarques par grands axes (structure, style, ton, crédibilité, citations...).\n"
        "- N'inclus pas le texte réécrit complet, uniquement des recommandations et exemples courts si utile.\n"
    )

    return "".join(parts)


def _suggest_with_openai(
    text: str,
    scores: Mapping[str, Any] | None,
    issues: Sequence[Mapping[str, Any]] | None,
) -> str:
    key = getattr(settings, "openai_api_key", None) or ""
    if not key:
        raise ValueError("OpenAI API key not configured")
    prompt = _build_improvement_prompt(text, scores=scores, issues=issues)
    with httpx.Client(timeout=60.0) as client:
        resp = client.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            json={
                "model": "gpt-4o-mini",
                "messages": [
                    {"role": "system", "content": SUGGEST_SYSTEM},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.5,
            },
        )
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"].strip()


def _suggest_with_anthropic(
    text: str,
    scores: Mapping[str, Any] | None,
    issues: Sequence[Mapping[str, Any]] | None,
) -> str:
    key = getattr(settings, "anthropic_api_key", None) or ""
    if not key:
        raise ValueError("Anthropic API key not configured")
    prompt = _build_improvement_prompt(text, scores=scores, issues=issues)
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
                "max_tokens": 2048,
                "system": SUGGEST_SYSTEM,
                "messages": [{"role": "user", "content": prompt}],
            },
        )
        resp.raise_for_status()
        data = resp.json()
        return data["content"][0]["text"].strip()


def _suggest_with_ollama(
    text: str,
    scores: Mapping[str, Any] | None,
    issues: Sequence[Mapping[str, Any]] | None,
) -> str:
    prompt = _build_improvement_prompt(text, scores=scores, issues=issues)
    with httpx.Client(timeout=120.0) as client:
        resp = client.post(
            f"{settings.ollama_base_url}/api/chat",
            json={
                "model": settings.ollama_model,
                "messages": [
                    {"role": "system", "content": SUGGEST_SYSTEM},
                    {"role": "user", "content": prompt},
                ],
                "stream": False,
                "options": {"temperature": 0.5},
            },
        )
        resp.raise_for_status()
        result = resp.json()
        return result["message"]["content"].strip()


def suggest_improvements(
    text: str,
    scores: Mapping[str, Any] | None = None,
    issues: Sequence[Mapping[str, Any]] | None = None,
) -> tuple[str, str, int]:
    """
    Propose une liste de recommandations d'amélioration pour un document.

    Retourne (suggestions, modèle_utilisé, temps_ms).
    """
    start = time.time()
    used = "unknown"
    try:
        try:
            out = _suggest_with_openai(text, scores=scores, issues=issues)
            used = "openai"
        except Exception:
            try:
                out = _suggest_with_anthropic(text, scores=scores, issues=issues)
                used = "anthropic"
            except Exception:
                out = _suggest_with_ollama(text, scores=scores, issues=issues)
                used = "ollama"
    except Exception as e:
        logger.exception("AI suggestions failed: %s", e)
        raise

    elapsed_ms = int((time.time() - start) * 1000)
    return out, used, elapsed_ms

