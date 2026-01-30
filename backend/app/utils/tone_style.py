"""
Analyse simplifiée du ton et du style (formel/informel, longueur des phrases).
"""
import re
from typing import Optional


def analyze_tone_style(text: str) -> dict:
    """
    Retourne un dict optionnel avec tone (formel | informel | neutre) et style_notes.
    Heuristique basée sur longueur des phrases et ponctuation.
    """
    if not text or not text.strip():
        return {}
    sentences = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
    if not sentences:
        return {}
    avg_len = sum(len(s.split()) for s in sentences) / len(sentences)
    # Phrases longues + ponctuation formelle → formel
    if avg_len >= 18:
        tone = "formel"
        style_notes = "Phrases longues, style soutenu."
    elif avg_len <= 10:
        tone = "informel"
        style_notes = "Phrases courtes, style direct."
    else:
        tone = "neutre"
        style_notes = "Style équilibré."
    return {"tone": tone, "style_notes": style_notes}
