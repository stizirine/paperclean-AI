"""
Service de détection de plagiat via API externe (Copyleaks, Plagscan, etc.).

Si PLAGIARISM_API_URL et optionnellement PLAGIARISM_API_KEY sont configurés,
envoie le texte à l'API et récupère un score de similarité (0-100).
En cas d'erreur ou d'absence de config, retourne None (le caller utilisera une valeur par défaut).
"""
import logging
from typing import Optional

import requests

from app.utils.settings import settings

logger = logging.getLogger(__name__)

# Valeur par défaut utilisée quand l'API n'est pas configurée ou en erreur
DEFAULT_PLAGIARISM_SCORE = 12


def get_plagiarism_score(text: str) -> Optional[int]:
    """
    Envoie le texte à l'API de plagiat configurée et retourne le score (0-100).
    Retourne None en cas d'erreur ou si l'API n'est pas configurée (le caller utilisera DEFAULT_PLAGIARISM_SCORE).
    """
    api_url = getattr(settings, "plagiarism_api_url", None) or ""
    api_key = getattr(settings, "plagiarism_api_key", None) or ""
    if not api_url or not text.strip():
        return None

    try:
        headers = {"Content-Type": "application/json"}
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"
            headers["X-API-Key"] = api_key  # Certaines APIs (Copyleaks, etc.) utilisent X-API-Key

        payload = {"text": text[:50000]}  # Limiter la taille pour éviter les timeouts

        resp = requests.post(
            api_url,
            json=payload,
            headers=headers,
            timeout=30,
        )
        resp.raise_for_status()
        data = resp.json()

        # Extraire le score (champs courants: score, similarity, plagiarism_score, percent)
        score = None
        for key in ("score", "similarity", "plagiarism_score", "percent", "similarity_score"):
            if key in data and data[key] is not None:
                try:
                    score = int(float(data[key]))
                    break
                except (TypeError, ValueError):
                    pass
        if score is not None:
            return max(0, min(100, score))
        return None
    except requests.RequestException as e:
        logger.warning("Plagiarism API request failed: %s", e)
        return None
    except Exception as e:
        logger.warning("Plagiarism check error: %s", e)
        return None
