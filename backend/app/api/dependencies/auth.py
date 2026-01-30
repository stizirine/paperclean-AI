from uuid import UUID
from fastapi import Depends, HTTPException, status, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from typing import Optional

from app.database.session import get_db
from app.models.user import User
from app.utils.settings import settings

jwt_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(jwt_scheme),
    x_api_key: Optional[str] = Header(None, alias="X-API-Key"),
    db: Session = Depends(get_db),
) -> User:
    """
    Dépendance FastAPI qui extrait l'utilisateur depuis JWT Bearer token ou API Key.
    
    Essaie d'abord JWT, puis API Key si JWT n'est pas fourni.
    """
    # Essayer JWT d'abord
    if credentials:
        token = credentials.credentials
        try:
            payload = jwt.decode(
                token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm]
            )
            user_id: str = payload.get("sub")
            if user_id:
                user = db.query(User).filter(User.id == UUID(user_id)).first()
                if user and user.is_active:
                    return user
        except JWTError:
            pass  # Continuer vers API Key

    # Essayer API Key si JWT n'a pas fonctionné
    if x_api_key:
        from app.services import api_key_service
        
        api_key_obj = api_key_service.get_user_from_api_key(db, x_api_key)
        if api_key_obj:
            user = db.query(User).filter(User.id == api_key_obj.user_id).first()
            if user and user.is_active:
                return user

    # Aucune authentification valide
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token JWT ou clé API requise",
        headers={"WWW-Authenticate": "Bearer"},
    )
