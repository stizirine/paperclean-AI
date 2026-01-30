from pydantic import BaseModel, Field
from typing import Literal, Optional


class BillingCheckoutRequest(BaseModel):
    plan_type: Literal["pro", "premium"] = Field(..., description="Plan cible")


class BillingCheckoutResponse(BaseModel):
    url: str


class BillingPortalResponse(BaseModel):
    url: str


class BillingSubscriptionUpdateRequest(BaseModel):
    plan_type: Literal["free", "pro", "premium"] = Field(..., description="Plan cible")


class BillingSubscriptionUpdateResponse(BaseModel):
    status: str
    url: Optional[str] = None
