from sqlalchemy.orm import Session

from app.api.schemas.user import UserRegister
from app.models.user import User
from app.models.subscription import Subscription
from app.utils.security import hash_password, verify_password


def register_user(db: Session, payload: UserRegister) -> User:
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise ValueError("Email already registered")

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        name=payload.name,
    )
    db.add(user)
    db.flush()  # pour avoir user.id

    # abonnement free par défaut
    sub = Subscription(
        user_id=user.id,
        plan_type="free",
        monthly_word_quota=10000,
        words_used_current_month=0,
    )
    db.add(sub)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return None
    if not verify_password(password, user.password_hash):
        return None
    return user