from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, Field
from typing import Optional


class DocumentUploadResponse(BaseModel):
    document_id: UUID
    status: str


class BatchUploadItemResponse(BaseModel):
    document_id: Optional[UUID] = None
    status: str  # "created" | "error"
    error: Optional[str] = None
    filename: Optional[str] = None


class BatchUploadResponse(BaseModel):
    items: list[BatchUploadItemResponse]


class DocumentStatusResponse(BaseModel):
    status: str
    progress: int = Field(..., ge=0, le=100)


class Issue(BaseModel):
    type: str  # "grammar", "style", "plagiarism", etc.
    offset: int
    length: int
    suggestion: Optional[str] = None
    message: Optional[str] = None


class Scores(BaseModel):
    grammar: Optional[int] = Field(None, ge=0, le=100)
    plagiarism: Optional[int] = Field(None, ge=0, le=100)
    style: Optional[int] = Field(None, ge=0, le=100)


class Readability(BaseModel):
    flesch_reading_ease: Optional[float] = Field(None, description="Indice Flesch (0-100, plus haut = plus lisible)")
    grade_level: Optional[float] = Field(None, description="Niveau scolaire Flesch-Kincaid")


class ToneStyle(BaseModel):
    tone: Optional[str] = None  # formel | informel | neutre
    style_notes: Optional[str] = None


class Citation(BaseModel):
    raw: str
    normalized: Optional[str] = None


class DocumentReportResponse(BaseModel):
    content: str
    scores: Scores
    issues: list[Issue]
    readability: Optional[Readability] = None
    tone_style: Optional[ToneStyle] = None
    citations: Optional[list[Citation]] = None


class DocumentVersionResponse(BaseModel):
    id: UUID
    document_id: UUID
    label: Optional[str] = None
    content: Optional[str] = None
    scores: Optional[Scores] = None
    issues: Optional[list[Issue]] = None
    created_at: datetime


class DocumentVersionListResponse(BaseModel):
    versions: list[DocumentVersionResponse]


class DocumentImprovementResponse(BaseModel):
    """Réponse pour les suggestions IA d'amélioration d'un document."""

    suggestions: str
    model_used: str
    processing_time_ms: int
