from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, Field


class ApiKeyCreate(BaseModel):
    name: str | None = Field(None, max_length=255, description="Nom optionnel pour identifier cette clé API")


class ApiKeyResponse(BaseModel):
    id: UUID
    name: str | None
    key: str  # Seulement à la création
    last_used_at: datetime | None
    expires_at: datetime | None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class ApiKeyListItem(BaseModel):
    id: UUID
    name: str | None
    last_used_at: datetime | None
    expires_at: datetime | None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
