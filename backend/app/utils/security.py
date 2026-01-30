from datetime import datetime, timedelta
from typing import Any, Dict

from jose import jwt
from passlib.context import CryptContext

from app.utils.settings import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain_password: str) -> str:
    return pwd_context.hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_token(
    data: Dict[str, Any], expires_delta: timedelta, secret: str
) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + expires_delta
    to_encode["exp"] = expire
    return jwt.encode(to_encode, secret, algorithm=settings.jwt_algorithm)


def create_access_token(subject: str) -> str:
    from datetime import timedelta

    expires = timedelta(minutes=settings.access_token_expires_minutes)
    return create_token({"sub": subject}, expires, settings.jwt_secret_key)


def create_refresh_token(subject: str) -> str:
    from datetime import timedelta

    expires = timedelta(days=settings.refresh_token_expires_days)
    return create_token({"sub": subject}, expires, settings.jwt_refresh_secret_key)