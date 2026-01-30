import secrets
from datetime import datetime, timedelta
from sqlalchemy.orm import Session

from app.models.api_key import ApiKey
from app.utils.security import hash_password, verify_password


def generate_api_key() -> tuple[str, str]:
    """
    Génère une nouvelle clé API.

    Returns:
        (plain_key, hashed_key)
    """
    # Format: pk_live_xxxxx (32 caractères aléatoires)
    plain_key = f"pk_live_{secrets.token_urlsafe(32)}"
    hashed_key = hash_password(plain_key)  # Réutilise bcrypt pour le hash
    return plain_key, hashed_key


def verify_api_key(plain_key: str, hashed_key: str) -> bool:
    """Vérifie si une clé API correspond au hash."""
    return verify_password(plain_key, hashed_key)


def create_api_key(
    db: Session,
    user_id: str,
    name: str | None = None,
    expires_days: int | None = None,
) -> tuple[ApiKey, str]:
    """
    Crée une nouvelle clé API pour un utilisateur.

    Returns:
        (ApiKey object, plain_key)
    """
    plain_key, hashed_key = generate_api_key()

    expires_at = None
    if expires_days:
        expires_at = datetime.utcnow() + timedelta(days=expires_days)

    api_key = ApiKey(
        user_id=user_id,
        key_hash=hashed_key,
        name=name,
        expires_at=expires_at,
        is_active=True,
    )
    db.add(api_key)
    db.commit()
    db.refresh(api_key)

    return api_key, plain_key


def get_user_from_api_key(db: Session, plain_key: str) -> ApiKey | None:
    """
    Trouve l'utilisateur associé à une clé API.

    Returns:
        ApiKey object si trouvé et valide, None sinon
    """
    # On doit chercher dans toutes les clés et vérifier le hash
    # (pas d'index direct sur le hash pour des raisons de sécurité)
    api_keys = db.query(ApiKey).filter(ApiKey.is_active == True).all()

    for api_key in api_keys:
        if verify_api_key(plain_key, api_key.key_hash):
            # Vérifier expiration
            if api_key.expires_at and api_key.expires_at < datetime.utcnow():
                continue
            # Mettre à jour last_used_at
            api_key.last_used_at = datetime.utcnow()
            db.commit()
            return api_key

    return None
