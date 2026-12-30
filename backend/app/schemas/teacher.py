"""Pydantic Schemas for Teacher Authentication & Accounts."""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class TeacherRegisterRequest(BaseModel):
    """Payload for registering a new teacher, proctor, or student account."""

    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=3, max_length=150)
    password: str = Field(..., min_length=6, max_length=100)
    role: str = Field(default="teacher")
    usn: Optional[str] = Field(default=None, max_length=50)


class TeacherLoginRequest(BaseModel):
    """Payload for unified teacher/student authentication (email or username/USN)."""

    email: str = Field(..., min_length=2, max_length=150)
    password: str = Field(..., min_length=1)


class TeacherResponse(BaseModel):
    """Response model for public user profile (teacher/admin/student)."""

    id: str
    name: str
    email: str
    role: str
    usn: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class TokenResponse(BaseModel):
    """Authentication token response payload."""

    access_token: str
    token_type: str = "bearer"
    id: Optional[str] = None
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = "teacher"
    usn: Optional[str] = None
