"""
BlockedTime Pydantic schemas
"""
from pydantic import BaseModel, Field
from uuid import UUID
from datetime import datetime
from typing import Optional


class BlockedTimeBase(BaseModel):
    start_datetime: datetime
    end_datetime: datetime
    reason: Optional[str] = Field(None, max_length=255)


class BlockedTimeCreate(BlockedTimeBase):
    provider_id: UUID


class BlockedTime(BlockedTimeBase):
    id: UUID
    provider_id: UUID
    created_at: datetime

    class Config:
        from_attributes = True

