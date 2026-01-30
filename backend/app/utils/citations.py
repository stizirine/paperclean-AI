"""
Détection des citations (APA, Chicago, etc.) par regex.
"""
import re
from typing import Optional


# Patterns courants : Auteur (Année), Auteur, A. (Année), (Auteur, Année), etc.
CITATION_PATTERNS = [
    re.compile(
        r"\([A-ZÀ-Ÿ][a-zà-ÿ\-]+\s*,\s*\d{4}(?:\s*,\s*p\.\s*\d+)?\)",
        re.UNICODE,
    ),
    re.compile(
        r"[A-ZÀ-Ÿ][a-zà-ÿ\-]+\s*\(\d{4}\)",
        re.UNICODE,
    ),
    re.compile(
        r"[A-ZÀ-Ÿ]\.\s*[A-ZÀ-Ÿ][a-zà-ÿ\-]*\s*\(\d{4}\)",
        re.UNICODE,
    ),
]


def extract_citations(text: str) -> list[dict]:
    """
    Extrait les citations trouvées dans le texte.
    Retourne une liste de { "raw": "...", "normalized": "..." }.
    """
    if not text or not text.strip():
        return []
    seen = set()
    out = []
    for pattern in CITATION_PATTERNS:
        for m in pattern.finditer(text):
            raw = m.group(0)
            if raw not in seen:
                seen.add(raw)
                out.append({"raw": raw, "normalized": raw})
    return out
