import stripe
from fastapi import APIRouter, Depends, HTTPException, status, Request, Header
from sqlalchemy.orm import Session
from datetime import datetime

from app.database.session import get_db
from app.models.subscription import Subscription
from app.models.user import User
from app.utils.settings import settings

router = APIRouter(prefix="/api/v1/webhooks", tags=["webhooks"])

if settings.stripe_secret_key:
    stripe.api_key = settings.stripe_secret_key
else:
    # Mode dev sans Stripe
    stripe.api_key = "sk_test_placeholder"


@router.post("/stripe")
async def stripe_webhook(
    request: Request,
    stripe_signature: str = Header(..., alias="stripe-signature"),
    db: Session = Depends(get_db),
):
    """
    Webhook Stripe pour gérer les événements d'abonnement.

    Événements gérés:
    - customer.subscription.created
    - customer.subscription.updated
    - customer.subscription.deleted
    - invoice.payment_succeeded
    """
    if not settings.stripe_webhook_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Webhook Stripe non configuré",
        )

    payload = await request.body()

    try:
        event = stripe.Webhook.construct_event(
            payload, stripe_signature, settings.stripe_webhook_secret
        )
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payload invalide",
        )
    except stripe.error.SignatureVerificationError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Signature Stripe invalide",
        )

    event_type = event["type"]
    data = event["data"]["object"]

    if event_type == "customer.subscription.created":
        # Nouvel abonnement créé
        customer_id = data.get("customer")
        subscription_id = data.get("id")
        # Trouver l'utilisateur par email ou customer_id (à adapter selon ton setup)
        # Pour l'instant, on suppose que customer_id contient l'email ou un identifiant
        # Tu devras adapter selon comment tu stockes le customer_id Stripe
        subscription_obj = (
            db.query(Subscription)
            .filter(Subscription.stripe_subscription_id == subscription_id)
            .first()
        )
        if subscription_obj:
            subscription_obj.stripe_subscription_id = subscription_id
            subscription_obj.current_period_start = datetime.fromtimestamp(
                data.get("current_period_start", 0)
            )
            subscription_obj.current_period_end = datetime.fromtimestamp(
                data.get("current_period_end", 0)
            )
            if customer_id and subscription_obj.user:
                subscription_obj.user.stripe_customer_id = customer_id
            db.commit()

    elif event_type == "customer.subscription.updated":
        # Abonnement mis à jour (changement de plan, etc.)
        subscription_id = data.get("id")
        subscription_obj = (
            db.query(Subscription)
            .filter(Subscription.stripe_subscription_id == subscription_id)
            .first()
        )
        if subscription_obj:
            # Mettre à jour le plan selon le price_id Stripe
            price_id = (
                data.get("items", {}).get("data", [{}])[0].get("price", {}).get("id", "")
            )
            if price_id and price_id == settings.stripe_price_pro:
                subscription_obj.plan_type = "pro"
                subscription_obj.monthly_word_quota = 100000
            elif price_id and price_id == settings.stripe_price_premium:
                subscription_obj.plan_type = "premium"
                subscription_obj.monthly_word_quota = 500000
            else:
                subscription_obj.plan_type = "free"
                subscription_obj.monthly_word_quota = 10000

            subscription_obj.current_period_start = datetime.fromtimestamp(
                data.get("current_period_start", 0)
            )
            subscription_obj.current_period_end = datetime.fromtimestamp(
                data.get("current_period_end", 0)
            )
            customer_id = data.get("customer")
            if customer_id and subscription_obj.user:
                subscription_obj.user.stripe_customer_id = customer_id
            db.commit()

    elif event_type == "customer.subscription.deleted":
        # Abonnement annulé
        subscription_id = data.get("id")
        subscription_obj = (
            db.query(Subscription)
            .filter(Subscription.stripe_subscription_id == subscription_id)
            .first()
        )
        if subscription_obj:
            # Rétrograder vers free
            subscription_obj.plan_type = "free"
            subscription_obj.monthly_word_quota = 10000
            subscription_obj.stripe_subscription_id = None
            db.commit()

    return {"status": "success"}
