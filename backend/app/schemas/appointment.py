"""
Appointment Pydantic schemas
"""
from pydantic import BaseModel, EmailStr, Field
from uuid import UUID
from datetime import datetime, date, time
from typing import Optional
from app.models.appointment import AppointmentStatus


class AppointmentBase(BaseModel):
    patient_name: str = Field(..., min_length=1, max_length=255)
    patient_email: EmailStr
    patient_phone: Optional[str] = Field(None, max_length=50)
    appointment_date: date
    appointment_time: time
    duration_minutes: int = Field(default=30, ge=15, le=240)
    reason: Optional[str] = None
    notes: Optional[str] = None


class AppointmentCreate(AppointmentBase):
    provider_id: UUID


class AppointmentUpdate(BaseModel):
    patient_name: Optional[str] = Field(None, min_length=1, max_length=255)
    patient_email: Optional[EmailStr] = None
    patient_phone: Optional[str] = Field(None, max_length=50)
    appointment_date: Optional[date] = None
    appointment_time: Optional[time] = None
    duration_minutes: Optional[int] = Field(None, ge=15, le=240)
    status: Optional[AppointmentStatus] = None
    reason: Optional[str] = None
    notes: Optional[str] = None


class AppointmentStatusUpdate(BaseModel):
    status: AppointmentStatus


class Appointment(AppointmentBase):
    id: UUID
    provider_id: UUID
    status: AppointmentStatus
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AvailableSlot(BaseModel):
    """Available time slot for booking"""
    time: time
    available: bool = True

