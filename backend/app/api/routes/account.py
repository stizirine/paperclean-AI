from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import stripe

from app.api.schemas.account import (
    UserProfileUpdate,
    UserProfileResponse,
    UsageResponse,
    SubscriptionResponse,
    ChangePasswordRequest,
    DictionaryTermCreate,
    DictionaryTermResponse,
)
from app.api.schemas.billing import (
    BillingPortalResponse,
    BillingSubscriptionUpdateRequest,
    BillingSubscriptionUpdateResponse,
)
from app.api.dependencies.auth import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.models.subscription import Subscription
from app.models.user_dictionary import UserDictionary
from app.utils.security import verify_password, hash_password
from app.utils.settings import settings

router = APIRouter(prefix="/api/v1/account", tags=["account"])

if settings.stripe_secret_key:
    stripe.api_key = settings.stripe_secret_key
else:
    stripe.api_key = "sk_test_placeholder"


@router.get("/profile", response_model=UserProfileResponse)
def get_profile(
    current_user: User = Depends(get_current_user),
):
    """
    Récupère le profil de l'utilisateur connecté.
    """
    return current_user


@router.put("/profile", response_model=UserProfileResponse)
def update_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Met à jour le profil de l'utilisateur connecté.
    """
    if payload.name is not None:
        current_user.name = payload.name
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/usage", response_model=UsageResponse)
def get_usage(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Récupère les statistiques d'utilisation (mots utilisés, quota, pourcentage).
    """
    subscription = (
        db.query(Subscription)
        .filter(Subscription.user_id == current_user.id)
        .first()
    )
    if not subscription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Abonnement introuvable",
        )
    return UsageResponse.from_subscription(subscription)


@router.get("/subscription", response_model=SubscriptionResponse)
def get_subscription(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Récupère les détails de l'abonnement de l'utilisateur connecté.
    """
    subscription = (
        db.query(Subscription)
        .filter(Subscription.user_id == current_user.id)
        .first()
    )
    if not subscription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Abonnement introuvable",
        )
    return subscription


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Change le mot de passe de l'utilisateur connecté.
    """
    if not verify_password(payload.old_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ancien mot de passe incorrect",
        )

    current_user.password_hash = hash_password(payload.new_password)
    db.commit()

    return {"message": "Mot de passe modifié avec succès"}


@router.post("/billing/portal", response_model=BillingPortalResponse)
def create_billing_portal(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Crée une session Stripe Customer Portal.
    """
    if not settings.stripe_secret_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Stripe non configuré",
        )

    if not current_user.stripe_customer_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Client Stripe introuvable",
        )

    session = stripe.billing_portal.Session.create(
        customer=current_user.stripe_customer_id,
        return_url=f"{settings.frontend_base_url}/account/billing",
    )
    return BillingPortalResponse(url=session.url)


def get_price_id(plan_type: str) -> str | None:
    if plan_type == "pro":
        return settings.stripe_price_pro
    if plan_type == "premium":
        return settings.stripe_price_premium
    return None


@router.post("/billing/subscription", response_model=BillingSubscriptionUpdateResponse)
def update_subscription(
    payload: BillingSubscriptionUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Upgrade/Downgrade un abonnement Stripe.
    """
    if not settings.stripe_secret_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Stripe non configuré",
        )

    subscription_obj = (
        db.query(Subscription)
        .filter(Subscription.user_id == current_user.id)
        .first()
    )
    if not subscription_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Abonnement introuvable",
        )

    # Ensure customer exists for paid plans
    if payload.plan_type in ("pro", "premium") and not current_user.stripe_customer_id:
        customer = stripe.Customer.create(
            email=current_user.email,
            metadata={"user_id": str(current_user.id)},
        )
        current_user.stripe_customer_id = customer.id
        db.commit()
        db.refresh(current_user)

    if payload.plan_type == "free":
        if subscription_obj.stripe_subscription_id:
            stripe.Subscription.delete(subscription_obj.stripe_subscription_id)
        subscription_obj.plan_type = "free"
        subscription_obj.monthly_word_quota = 10000
        subscription_obj.stripe_subscription_id = None
        db.commit()
        return BillingSubscriptionUpdateResponse(status="cancelled")

    price_id = get_price_id(payload.plan_type)
    if not price_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Plan Stripe non configuré",
        )

    if not subscription_obj.stripe_subscription_id:
        session = stripe.checkout.Session.create(
            mode="subscription",
            customer=current_user.stripe_customer_id,
            line_items=[{"price": price_id, "quantity": 1}],
            success_url=f"{settings.frontend_base_url}/account/billing?status=success",
            cancel_url=f"{settings.frontend_base_url}/account/billing?status=cancel",
        )
        return BillingSubscriptionUpdateResponse(
            status="checkout_created", url=session.url
        )

    stripe_subscription = stripe.Subscription.retrieve(
        subscription_obj.stripe_subscription_id
    )
    stripe.Subscription.modify(
        subscription_obj.stripe_subscription_id,
        cancel_at_period_end=False,
        items=[{"id": stripe_subscription["items"]["data"][0]["id"], "price": price_id}],
    )

    if payload.plan_type == "pro":
        subscription_obj.plan_type = "pro"
        subscription_obj.monthly_word_quota = 100000
    else:
        subscription_obj.plan_type = "premium"
        subscription_obj.monthly_word_quota = 500000
    db.commit()

    return BillingSubscriptionUpdateResponse(status="updated")


@router.get("/dictionary", response_model=list[DictionaryTermResponse])
def list_dictionary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Liste les termes du dictionnaire personnalisé."""
    terms = (
        db.query(UserDictionary)
        .filter(UserDictionary.user_id == current_user.id)
        .order_by(UserDictionary.term)
        .all()
    )
    return terms


@router.post("/dictionary", response_model=DictionaryTermResponse)
def add_dictionary_term(
    payload: DictionaryTermCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Ajoute un terme (ignore ou replace)."""
    if payload.type not in ("ignore", "replace"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="type doit être 'ignore' ou 'replace'",
        )
    if payload.type == "replace" and not payload.replacement:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="replacement requis pour type 'replace'",
        )
    term = UserDictionary(
        user_id=current_user.id,
        term=payload.term.strip(),
        replacement=payload.replacement.strip() if payload.replacement else None,
        type=payload.type,
    )
    db.add(term)
    db.commit()
    db.refresh(term)
    return term


@router.delete("/dictionary/{term_id}")
def delete_dictionary_term(
    term_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Supprime un terme du dictionnaire."""
    term = (
        db.query(UserDictionary)
        .filter(
            UserDictionary.id == term_id,
            UserDictionary.user_id == current_user.id,
        )
        .first()
    )
    if not term:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Terme introuvable",
        )
    db.delete(term)
    db.commit()
    return {"message": "Terme supprimé"}
