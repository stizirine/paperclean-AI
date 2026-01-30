from uuid import UUID
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session

from app.api.schemas.document import (
    DocumentUploadResponse,
    BatchUploadItemResponse,
    BatchUploadResponse,
    DocumentStatusResponse,
    DocumentReportResponse,
    DocumentVersionResponse,
    DocumentVersionListResponse,
    DocumentImprovementResponse,
    Scores,
    Issue,
    Readability,
    ToneStyle,
    Citation,
)
from app.api.dependencies.auth import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.models.document import Document, DocumentStatus
from app.services import document_service
from app.services.improvement_service import suggest_improvements
from app.tasks.document_tasks import process_document_task
from app.models.document_version import DocumentVersion

router = APIRouter(prefix="/api/v1/documents", tags=["documents"])

ALLOWED_MIMES = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
    "text/plain",
    "text/markdown",
]
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB


@router.post("/upload", response_model=DocumentUploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Upload un document (PDF, DOCX, TXT, MD) et lance le traitement asynchrone.
    
    Formats supportés:
    - PDF (application/pdf)
    - Word (application/vnd.openxmlformats-officedocument.wordprocessingml.document)
    - Texte (text/plain)
    - Markdown (text/markdown)
    """
    if file.content_type not in ALLOWED_MIMES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Type de fichier non supporté: {file.content_type}. Types autorisés: {', '.join(ALLOWED_MIMES)}",
        )
    file_content = await file.read()
    if len(file_content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Fichier trop volumineux (max {MAX_FILE_SIZE // (1024*1024)}MB)",
        )
    
    # Sauvegarder le fichier
    try:
        file_path, file_size = document_service.save_uploaded_file(
            file_content, file.filename, str(current_user.id)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la sauvegarde: {str(e)}",
        )
    
    # Créer l'enregistrement Document
    document = document_service.create_document(
        db=db,
        user_id=str(current_user.id),
        filename=file.filename,
        file_path=file_path,
        file_size=file_size,
        mime_type=file.content_type or "application/octet-stream",
    )
    
    # Lancer la tâche Celery
    try:
        task = process_document_task.delay(str(document.id))
        document.celery_task_id = task.id
        db.commit()
    except Exception as e:
        # Si Celery n'est pas disponible, on peut quand même créer le document
        # mais il restera en "processing"
        pass
    
    return DocumentUploadResponse(document_id=document.id, status=document.status)


@router.post("/upload-batch", response_model=BatchUploadResponse)
async def upload_batch(
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Upload plusieurs documents en une fois. Chaque fichier est sauvegardé,
    un Document est créé et la tâche Celery est enqueue. Retourne la liste
    des document_id et statuts (créés ou erreur).
    """
    items: list[BatchUploadItemResponse] = []
    for file in files:
        try:
            if file.content_type not in ALLOWED_MIMES:
                items.append(
                    BatchUploadItemResponse(
                        status="error",
                        error=f"Type non supporté: {file.content_type}",
                        filename=file.filename,
                    )
                )
                continue
            file_content = await file.read()
            if len(file_content) > MAX_FILE_SIZE:
                items.append(
                    BatchUploadItemResponse(
                        status="error",
                        error="Fichier trop volumineux (max 10MB)",
                        filename=file.filename,
                    )
                )
                continue
            file_path, file_size = document_service.save_uploaded_file(
                file_content, file.filename or "document", str(current_user.id)
            )
            document = document_service.create_document(
                db=db,
                user_id=str(current_user.id),
                filename=file.filename or "document",
                file_path=file_path,
                file_size=file_size,
                mime_type=file.content_type or "application/octet-stream",
            )
            try:
                task = process_document_task.delay(str(document.id))
                document.celery_task_id = task.id
                db.commit()
            except Exception:
                db.commit()
            items.append(
                BatchUploadItemResponse(
                    document_id=document.id,
                    status="created",
                    filename=file.filename,
                )
            )
        except Exception as e:
            items.append(
                BatchUploadItemResponse(
                    status="error",
                    error=str(e)[:200],
                    filename=file.filename,
                )
            )
    return BatchUploadResponse(items=items)


@router.get("/{document_id}/status", response_model=DocumentStatusResponse)
def get_document_status(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Récupère le statut et le progrès du traitement d'un document.
    À appeler toutes les 3 secondes par le frontend (polling).
    """
    document = document_service.get_document_by_id(
        db, str(document_id), str(current_user.id)
    )
    
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document introuvable",
        )
    
    return DocumentStatusResponse(status=document.status, progress=document.progress)


@router.get("/{document_id}/report", response_model=DocumentReportResponse)
def get_document_report(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Récupère le rapport complet d'un document (contenu, scores, issues).
    Disponible uniquement si le statut est "completed".
    """
    document = document_service.get_document_by_id(
        db, str(document_id), str(current_user.id)
    )
    
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document introuvable",
        )
    
    if document.status != DocumentStatus.COMPLETED.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Document pas encore traité. Statut actuel: {document.status}",
        )
    
    if not document.content or not document.scores or not document.issues:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Données du rapport incomplètes",
        )
    
    # Convertir les données en schémas Pydantic
    scores_dict = {
        k: v
        for k, v in document.scores.items()
        if k not in ("readability", "tone_style", "citations")
    }
    scores = Scores(**scores_dict)
    issues = [Issue(**issue) for issue in document.issues]
    readability = None
    if isinstance(document.scores.get("readability"), dict):
        try:
            readability = Readability(**document.scores["readability"])
        except Exception:
            pass
    tone_style = None
    if isinstance(document.scores.get("tone_style"), dict):
        try:
            tone_style = ToneStyle(**document.scores["tone_style"])
        except Exception:
            pass
    citations = None
    if isinstance(document.scores.get("citations"), list):
        try:
            citations = [Citation(**c) for c in document.scores["citations"]]
        except Exception:
            pass

    return DocumentReportResponse(
        content=document.content,
        scores=scores,
        issues=issues,
        readability=readability,
        tone_style=tone_style,
        citations=citations,
    )


def _version_to_response(v: DocumentVersion) -> DocumentVersionResponse:
    scores_obj = None
    if v.scores:
        scores_dict = {k: v for k, v in v.scores.items() if k != "readability"}
        scores_obj = Scores(**scores_dict)
    issues_list = [Issue(**i) for i in (v.issues or [])]
    return DocumentVersionResponse(
        id=v.id,
        document_id=v.document_id,
        label=v.label,
        content=v.content,
        scores=scores_obj,
        issues=issues_list,
        created_at=v.created_at,
    )


@router.get("/{document_id}/versions", response_model=DocumentVersionListResponse)
def list_document_versions(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Liste les versions (historique des rapports) d'un document."""
    versions = document_service.get_document_versions(
        db, str(document_id), str(current_user.id)
    )
    return DocumentVersionListResponse(
        versions=[_version_to_response(v) for v in versions]
    )


@router.get("/{document_id}/versions/{version_id}", response_model=DocumentVersionResponse)
def get_document_version(
    document_id: UUID,
    version_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Récupère une version donnée d'un document."""
    version = document_service.get_document_version_by_id(
        db, str(document_id), str(version_id), str(current_user.id)
    )
    if not version:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Version introuvable",
        )
    return _version_to_response(version)


@router.post("/{document_id}/ai-suggestions", response_model=DocumentImprovementResponse)
def get_document_ai_suggestions(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Génère des recommandations d'amélioration pour un document analysé,
    en se basant sur le texte, les scores et les issues détectées.
    """
    document = document_service.get_document_by_id(
        db, str(document_id), str(current_user.id)
    )

    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document introuvable",
        )

    if document.status != DocumentStatus.COMPLETED.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Document pas encore traité. Statut actuel: {document.status}",
        )

    if not document.content:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Contenu du document manquant",
        )

    scores = document.scores or None
    issues = document.issues or None

    try:
        suggestions, model_used, elapsed_ms = suggest_improvements(
            document.content,
            scores=scores,
            issues=issues,
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Service de suggestions IA indisponible. "
                "Configurez une clé OpenAI ou Anthropic, ou lancez Ollama en local."
            ),
        )

    return DocumentImprovementResponse(
        suggestions=suggestions,
        model_used=model_used,
        processing_time_ms=elapsed_ms,
    )
