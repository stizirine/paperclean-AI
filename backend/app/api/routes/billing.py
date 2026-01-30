import stripe
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.schemas.billing import BillingCheckoutRequest, BillingCheckoutResponse
from app.api.dependencies.auth import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.utils.settings import settings

router = APIRouter(prefix="/api/v1/billing", tags=["billing"])

if settings.stripe_secret_key:
    stripe.api_key = settings.stripe_secret_key
else:
    stripe.api_key = "sk_test_placeholder"


def get_price_id(plan_type: str) -> str | None:
    if plan_type == "pro":
        return settings.stripe_price_pro
    if plan_type == "premium":
        return settings.stripe_price_premium
    return None


@router.post("/checkout", response_model=BillingCheckoutResponse)
def create_checkout_session(
    payload: BillingCheckoutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Crée une session Stripe Checkout pour un abonnement.
    """
    if not settings.stripe_secret_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Stripe non configuré",
        )

    price_id = get_price_id(payload.plan_type)
    if not price_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Plan Stripe non configuré",
        )

    success_url = f"{settings.frontend_base_url}/account/billing?status=success"
    cancel_url = f"{settings.frontend_base_url}/account/billing?status=cancel"

    try:
        session = stripe.checkout.Session.create(
            mode="subscription",
            customer_email=current_user.email,
            line_items=[{"price": price_id, "quantity": 1}],
            success_url=success_url,
            cancel_url=cancel_url,
        )
    except stripe.error.StripeError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Erreur Stripe",
        )

    return BillingCheckoutResponse(url=session.url)
