import os
import uuid
from pathlib import Path
from typing import Optional
from sqlalchemy.orm import Session

from app.models.document import Document, DocumentStatus
from app.models.document_version import DocumentVersion

# Dossier pour stocker les fichiers uploadés
UPLOAD_DIR = Path(__file__).resolve().parents[3] / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)


def save_uploaded_file(file_content: bytes, filename: str, user_id: str) -> tuple[str, int]:
    """
    Sauvegarde un fichier uploadé et retourne le chemin et la taille.

    Returns:
        (file_path, file_size)
    """
    # Créer un dossier par utilisateur
    user_dir = UPLOAD_DIR / str(user_id)
    user_dir.mkdir(exist_ok=True)

    # Générer un nom de fichier unique
    file_ext = Path(filename).suffix
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = user_dir / unique_filename

    # Sauvegarder le fichier
    with open(file_path, "wb") as f:
        f.write(file_content)

    file_size = os.path.getsize(file_path)
    return str(file_path), file_size


def create_document(
    db: Session,
    user_id: str,
    filename: str,
    file_path: str,
    file_size: int,
    mime_type: str,
    celery_task_id: Optional[str] = None,
) -> Document:
    """Crée un enregistrement Document en base."""
    document = Document(
        user_id=user_id,
        filename=filename,
        file_path=file_path,
        file_size=file_size,
        mime_type=mime_type,
        status=DocumentStatus.PROCESSING.value,
        progress=0,
        celery_task_id=celery_task_id,
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    return document


def create_document_version(
    db: Session,
    document_id: str,
    content: str | None,
    scores: dict | None,
    issues: list[dict] | None,
    label: str | None = None,
) -> DocumentVersion:
    """Enregistre une version (snapshot) du rapport pour l'historique."""
    version = DocumentVersion(
        document_id=document_id,
        content=content,
        scores=scores,
        issues=issues,
        label=label,
    )
    db.add(version)
    db.commit()
    db.refresh(version)
    return version


def get_document_versions(
    db: Session, document_id: str, user_id: str
) -> list[DocumentVersion]:
    """Liste les versions d'un document (appartenant à l'utilisateur)."""
    doc = get_document_by_id(db, document_id, user_id)
    if not doc:
        return []
    return (
        db.query(DocumentVersion)
        .filter(DocumentVersion.document_id == document_id)
        .order_by(DocumentVersion.created_at.desc())
        .all()
    )


def get_document_version_by_id(
    db: Session, document_id: str, version_id: str, user_id: str
) -> Optional[DocumentVersion]:
    """Récupère une version donnée d'un document."""
    doc = get_document_by_id(db, document_id, user_id)
    if not doc:
        return None
    return (
        db.query(DocumentVersion)
        .filter(
            DocumentVersion.document_id == document_id,
            DocumentVersion.id == version_id,
        )
        .first()
    )


def get_document_by_id(db: Session, document_id: str, user_id: str) -> Optional[Document]:
    """Récupère un document par ID pour un utilisateur."""
    return (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == user_id)
        .first()
    )


def update_document_status(
    db: Session,
    document_id: str,
    status: str,
    progress: int = 0,
    content: Optional[str] = None,
    scores: Optional[dict] = None,
    issues: Optional[list[dict]] = None,
    error_message: Optional[str] = None,
) -> Optional[Document]:
    """Met à jour le statut et les données d'un document."""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        return None

    document.status = status
    document.progress = progress
    if content is not None:
        document.content = content
    if scores is not None:
        document.scores = scores
    if issues is not None:
        document.issues = issues
    if error_message is not None:
        document.error_message = error_message

    if status == DocumentStatus.COMPLETED.value:
        from datetime import datetime
        document.processed_at = datetime.utcnow()

    db.commit()
    db.refresh(document)
    return document
