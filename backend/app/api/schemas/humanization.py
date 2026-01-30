from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, Field, constr, field_validator


class HumanizeRequest(BaseModel):
    text: str = Field(
        ...,
        min_length=10,
        max_length=50000,  # Limite de sécurité (environ 10k mots)
        description="Texte à humaniser (max 50 000 caractères)",
    )
    level: constr(pattern="^(grammaire|style|professionnel|academique)$") = Field(
        default="style",
        description="Niveau de correction: grammaire, style, professionnel (ton professionnel), academique (réécriture académique complète)",
    )

    @field_validator("text")
    @classmethod
    def validate_text_length(cls, v: str) -> str:
        # Vérifier aussi le nombre de mots (max 10k mots par sécurité)
        word_count = len(v.split())
        if word_count > 10000:
            raise ValueError("Le texte ne peut pas dépasser 10 000 mots")
        return v


class HumanizeResponse(BaseModel):
    id: UUID
    original_text: str
    humanized_text: str
    level: str
    word_count_original: int
    word_count_humanized: int
    processing_time_ms: int | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class HumanizationListItem(BaseModel):
    id: UUID
    original_text: str = Field(..., max_length=200)  # Truncate pour liste
    humanized_text: str = Field(..., max_length=200)
    level: str
    word_count_original: int
    word_count_humanized: int
    is_favorite: bool
    created_at: datetime

    class Config:
        from_attributes = True


class HumanizationDetail(BaseModel):
    id: UUID
    original_text: str
    humanized_text: str
    level: str
    word_count_original: int
    word_count_humanized: int
    processing_time_ms: int | None
    model_used: str | None
    is_favorite: bool
    created_at: datetime

    class Config:
        from_attributes = True


class RewriteRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=50000)
    model: str = Field(default="auto", description="openai | anthropic | ollama | auto")
    level: constr(pattern="^(grammaire|style|professionnel|academique)$") = Field(
        default="style", description="grammaire | style | professionnel | academique"
    )


class RewriteResponse(BaseModel):
    rewritten_text: str
    model_used: str
    processing_time_ms: int
