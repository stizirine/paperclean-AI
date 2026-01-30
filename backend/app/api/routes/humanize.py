from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.orm import Session
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.api.schemas.humanization import (
    HumanizeRequest,
    HumanizeResponse,
    HumanizationListItem,
    HumanizationDetail,
    RewriteRequest,
    RewriteResponse,
)
from app.api.dependencies.auth import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.models.humanization import Humanization
from app.services import humanizer_service
from app.services.rewrite_service import rewrite_text

router = APIRouter(prefix="/api/v1", tags=["humanize"])

# Rate limiter
limiter = Limiter(key_func=get_remote_address)


@router.post("/humanize", response_model=HumanizeResponse)
@limiter.limit("60/minute")  # Max 60 humanisations par minute par IP
def humanize_text(
    request: Request,
    payload: HumanizeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Humanise un texte généré par IA selon le niveau de correction choisi.

    - **grammaire**: Corrections grammaticales et orthographiques, maintient le ton original
    - **style**: Améliore la fluidité et la clarté, rend le texte plus conversationnel
    - **academique**: Réécriture complète avec structure logique et vocabulaire raffiné
    """
    try:
        humanization = humanizer_service.humanize_text(
            db=db,
            user_id=str(current_user.id),
            text=payload.text,
            level=payload.level,
        )
        return humanization
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.post("/humanize/rewrite", response_model=RewriteResponse)
@limiter.limit("30/minute")
def rewrite(
    request: Request,
    payload: RewriteRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Réécriture IA : OpenAI, Anthropic ou Ollama (fallback).
    model: openai | anthropic | ollama | auto
    """
    try:
        rewritten, model_used, elapsed_ms = rewrite_text(
            payload.text, model=payload.model, level=payload.level
        )
        return RewriteResponse(
            rewritten_text=rewritten,
            model_used=model_used,
            processing_time_ms=elapsed_ms,
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI rewrite service unavailable. Configure OpenAI or Anthropic API keys, or run Ollama locally.",
        )


@router.get("/humanizations", response_model=list[HumanizationListItem])
def list_humanizations(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Liste les humanisations de l'utilisateur connecté (paginé).
    """
    humanizations = (
        db.query(Humanization)
        .filter(
            Humanization.user_id == current_user.id,
            Humanization.is_deleted == False,
        )
        .order_by(Humanization.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    # Truncate les textes pour la liste
    result = []
    for h in humanizations:
        item = HumanizationListItem.model_validate(h)
        if len(item.original_text) > 200:
            item.original_text = item.original_text[:200] + "..."
        if len(item.humanized_text) > 200:
            item.humanized_text = item.humanized_text[:200] + "..."
        result.append(item)

    return result


@router.get("/humanizations/{humanization_id}", response_model=HumanizationDetail)
def get_humanization(
    humanization_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Récupère les détails d'une humanisation spécifique.
    """
    humanization = (
        db.query(Humanization)
        .filter(
            Humanization.id == humanization_id,
            Humanization.user_id == current_user.id,
            Humanization.is_deleted == False,
        )
        .first()
    )

    if not humanization:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Humanisation introuvable",
        )

    return humanization


@router.post("/humanizations/{humanization_id}/favorite")
def toggle_favorite(
    humanization_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Bascule le statut favori d'une humanisation.
    """
    humanization = (
        db.query(Humanization)
        .filter(
            Humanization.id == humanization_id,
            Humanization.user_id == current_user.id,
            Humanization.is_deleted == False,
        )
        .first()
    )

    if not humanization:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Humanisation introuvable",
        )

    humanization.is_favorite = not humanization.is_favorite
    db.commit()
    db.refresh(humanization)

    return {"is_favorite": humanization.is_favorite}


@router.delete("/humanizations/{humanization_id}")
def delete_humanization(
    humanization_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Supprime logiquement une humanisation (soft delete).
    """
    humanization = (
        db.query(Humanization)
        .filter(
            Humanization.id == humanization_id,
            Humanization.user_id == current_user.id,
            Humanization.is_deleted == False,
        )
        .first()
    )

    if not humanization:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Humanisation introuvable",
        )

    humanization.is_deleted = True
    db.commit()

    return {"message": "Humanisation supprimée avec succès"}
