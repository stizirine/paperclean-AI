"""
Service de validation d'email (basique pour MVP).
Pour production, utiliser un service comme SendGrid, Mailgun, etc.
"""
import re
from typing import Optional

logger = None  # Sera initialisé si besoin


def is_valid_email_format(email: str) -> bool:
    """
    Valide le format d'un email avec une regex basique.
    Pour une validation plus robuste, utiliser email-validator (déjà dans requirements).
    """
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))


def validate_email_domain(email: str, allowed_domains: Optional[list[str]] = None) -> bool:
    """
    Valide que le domaine de l'email est autorisé (optionnel).
    
    Args:
        email: L'email à valider
        allowed_domains: Liste des domaines autorisés (None = tous autorisés)
    
    Returns:
        True si le domaine est autorisé ou si allowed_domains est None
    """
    if not allowed_domains:
        return True
    
    domain = email.split('@')[1] if '@' in email else ''
    return domain.lower() in [d.lower() for d in allowed_domains]
