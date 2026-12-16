from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=255)
    password: str = Field(min_length=8, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    full_name: str
    role: str
    created_at: datetime | None = None


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    filename: str
    status: str
    total_pages: int
    size_bytes: int
    created_at: datetime | None = None


class AskRequest(BaseModel):
    question: str = Field(min_length=3, max_length=1000)
    document_id: int
    mode: Literal["agentic", "rag"] = "agentic"


class ChatOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    document_id: int | None
    question: str
    answer: str
    status: str
    mode: str
    sources: list[dict[str, Any]] | None = None
    verification: dict[str, Any] | None = None
    duration_ms: int
    created_at: datetime | None = None
