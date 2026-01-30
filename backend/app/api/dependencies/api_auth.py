from fastapi import Depends, HTTPException, status, Header
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.user import User
from app.models.api_key import ApiKey
from app.services import api_key_service

"""
Dépendance pour l'authentification via API Key (alternative au JWT).
"""


def get_user_from_api_key(
    x_api_key: str = Header(..., alias="X-API-Key"),
    db: Session = Depends(get_db),
) -> User:
    """
    Dépendance FastAPI qui extrait l'utilisateur depuis une clé API dans le header X-API-Key.
    """
    if not x_api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Clé API manquante",
        )

    api_key_obj = api_key_service.get_user_from_api_key(db, x_api_key)
    if not api_key_obj:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Clé API invalide ou expirée",
        )

    user = db.query(User).filter(User.id == api_key_obj.user_id).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Utilisateur introuvable ou inactif",
        )

    return user
