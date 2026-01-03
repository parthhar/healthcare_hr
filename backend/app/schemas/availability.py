"""
Availability Pydantic schemas
"""
from pydantic import BaseModel, Field
from uuid import UUID
from datetime import datetime, time
from typing import Optional


class AvailabilityBase(BaseModel):
    day_of_week: int = Field(..., ge=0, le=6, description="0=Monday, 6=Sunday")
    start_time: time
    end_time: time
    is_active: bool = True


class AvailabilityCreate(AvailabilityBase):
    provider_id: UUID


class AvailabilityUpdate(BaseModel):
    day_of_week: Optional[int] = Field(None, ge=0, le=6)
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    is_active: Optional[bool] = None


class Availability(AvailabilityBase):
    id: UUID
    provider_id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

