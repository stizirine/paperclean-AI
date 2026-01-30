from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from slowapi import Limiter
from slowapi.util import get_remote_address

from jose import jwt, JWTError

from app.api.schemas.user import (
    UserRegister,
    UserLogin,
    UserPublic,
    TokenPair,
    RefreshTokenRequest,
)
from app.database.session import get_db
from app.services import auth_service
from app.utils.security import create_access_token, create_refresh_token
from app.utils.settings import settings

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

# Rate limiter
limiter = Limiter(key_func=get_remote_address)


@router.post("/register", response_model=UserPublic)
@limiter.limit("5/minute")  # Max 5 inscriptions par minute par IP
def register(request: Request, payload: UserRegister, db: Session = Depends(get_db)):
    try:
        user = auth_service.register_user(db, payload)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email déjà utilisé",
        )
    return user


@router.post("/login", response_model=TokenPair)
@limiter.limit("10/minute")  # Max 10 tentatives de connexion par minute par IP
def login(request: Request, payload: UserLogin, db: Session = Depends(get_db)):
    user = auth_service.authenticate_user(db, payload.email, payload.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Identifiants invalides",
        )

    subject = str(user.id)
    access = create_access_token(subject)
    refresh = create_refresh_token(subject)
    return TokenPair(access_token=access, refresh_token=refresh)


@router.post("/refresh-token", response_model=TokenPair)
@limiter.limit("30/minute")  # Max 30 refresh par minute par IP
def refresh_token(request: Request, payload: RefreshTokenRequest):
    """
    Rafraîchit les tokens d'accès et de rafraîchissement à partir d'un refresh token valide.
    """
    try:
        payload_jwt = jwt.decode(
            payload.refresh_token,
            settings.jwt_refresh_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        user_id: str = payload_jwt.get("sub")
        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token invalide",
            )
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token invalide ou expiré",
        )

    # Générer de nouveaux tokens
    access = create_access_token(user_id)
    refresh = create_refresh_token(user_id)
    return TokenPair(access_token=access, refresh_token=refresh)