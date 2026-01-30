from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, EmailStr, constr


class UserProfileUpdate(BaseModel):
    name: str | None = None


class UserProfileResponse(BaseModel):
    id: UUID
    email: EmailStr
    name: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class UsageResponse(BaseModel):
    words_used: int
    quota: int
    percentage: float
    period_end: datetime | None = None

    @classmethod
    def from_subscription(cls, subscription):
        percentage = (
            (subscription.words_used_current_month / subscription.monthly_word_quota * 100)
            if subscription.monthly_word_quota > 0
            else 0.0
        )
        return cls(
            words_used=subscription.words_used_current_month,
            quota=subscription.monthly_word_quota,
            percentage=round(percentage, 2),
            period_end=subscription.current_period_end,
        )


class SubscriptionResponse(BaseModel):
    plan_type: str
    monthly_word_quota: int
    words_used_current_month: int
    current_period_start: datetime | None = None
    current_period_end: datetime | None = None
    stripe_subscription_id: str | None = None

    class Config:
        from_attributes = True


class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: constr(min_length=8)


class DictionaryTermCreate(BaseModel):
    term: str
    replacement: str | None = None
    type: str = "ignore"  # "ignore" | "replace"


class DictionaryTermResponse(BaseModel):
    id: UUID
    term: str
    replacement: str | None = None
    type: str
    created_at: datetime

    class Config:
        from_attributes = True
