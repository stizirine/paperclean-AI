from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.schemas.api_key import ApiKeyCreate, ApiKeyResponse, ApiKeyListItem
from app.api.dependencies.auth import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.models.api_key import ApiKey
from app.services import api_key_service

router = APIRouter(prefix="/api/v1/account/api-keys", tags=["account"])


@router.post("", response_model=ApiKeyResponse)
def create_api_key(
    payload: ApiKeyCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Crée une nouvelle clé API pour l'utilisateur connecté.

    **Important**: La clé API complète n'est affichée qu'une seule fois à la création.
    """
    api_key_obj, plain_key = api_key_service.create_api_key(
        db=db,
        user_id=str(current_user.id),
        name=payload.name,
    )

    # Retourner la réponse avec la clé en clair (seule fois)
    response = ApiKeyResponse.model_validate(api_key_obj)
    response.key = plain_key
    return response


@router.get("", response_model=list[ApiKeyListItem])
def list_api_keys(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Liste toutes les clés API de l'utilisateur connecté.
    """
    api_keys = (
        db.query(ApiKey)
        .filter(ApiKey.user_id == current_user.id)
        .order_by(ApiKey.created_at.desc())
        .all()
    )
    return api_keys


@router.delete("/{api_key_id}")
def delete_api_key(
    api_key_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Supprime une clé API (désactivation).
    """
    api_key = (
        db.query(ApiKey)
        .filter(
            ApiKey.id == api_key_id,
            ApiKey.user_id == current_user.id,
        )
        .first()
    )

    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Clé API introuvable",
        )

    api_key.is_active = False
    db.commit()

    return {"message": "Clé API supprimée avec succès"}
