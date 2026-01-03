"""
Appointment API routes
"""
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from datetime import date as date_type
import enum

from app.dependencies import get_database_session
from app.schemas.appointment import (
    Appointment,
    AppointmentCreate,
    AppointmentUpdate,
    AppointmentStatusUpdate,
    AvailableSlot,
)
from app.models.appointment import AppointmentStatus
from app.services.appointment_service import AppointmentService
from app.services.slot_service import SlotService

router = APIRouter()


class AppointmentFilterStatus(str, enum.Enum):
    """Filter status options for appointment queries"""
    UPCOMING = "upcoming"
    OCCURRED = "occurred"
    CANCELLED = "cancelled"


@router.get("", response_model=List[Appointment])
async def list_appointments(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    provider_id: Optional[UUID] = None,
    start_date: Optional[date_type] = None,
    end_date: Optional[date_type] = None,
    status: Optional[AppointmentFilterStatus] = None,
    db: AsyncSession = Depends(get_database_session),
):
    """List appointments with optional filtering"""
    appointments = await AppointmentService.get_appointments(
        db,
        skip=skip,
        limit=limit,
        provider_id=provider_id,
        start_date=start_date,
        end_date=end_date,
        status_filter=status.value if status else None,
    )
    return appointments


@router.get("/available-slots", response_model=List[AvailableSlot])
async def get_available_slots(
    provider_id: UUID = Query(..., description="Provider ID"),
    date: date_type = Query(..., description="Date to check availability (YYYY-MM-DD)"),
    slot_duration: int = Query(30, ge=15, le=240, description="Slot duration in minutes"),
    db: AsyncSession = Depends(get_database_session),
):
    """Get available time slots for a provider on a specific date"""
    try:
        slots = await SlotService.get_available_slots(
            db, provider_id, date, slot_duration
        )
        return slots
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid date format: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching available slots: {str(e)}")


@router.get("/{appointment_id}", response_model=Appointment)
async def get_appointment(
    appointment_id: UUID,
    db: AsyncSession = Depends(get_database_session),
):
    """Get appointment details by ID"""
    appointment = await AppointmentService.get_appointment(db, appointment_id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment


@router.post("", response_model=Appointment, status_code=201)
async def create_appointment(
    appointment: AppointmentCreate,
    db: AsyncSession = Depends(get_database_session),
):
    """Create a new appointment"""
    try:
        return await AppointmentService.create_appointment(db, appointment)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating appointment: {str(e)}")


@router.put("/{appointment_id}", response_model=Appointment)
async def update_appointment(
    appointment_id: UUID,
    appointment_update: AppointmentUpdate,
    db: AsyncSession = Depends(get_database_session),
):
    """Update an appointment"""
    try:
        appointment = await AppointmentService.update_appointment(
            db, appointment_id, appointment_update
        )
        if not appointment:
            raise HTTPException(status_code=404, detail="Appointment not found")
        return appointment
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.patch("/{appointment_id}/status", response_model=Appointment)
async def update_appointment_status(
    appointment_id: UUID,
    status_update: AppointmentStatusUpdate,
    db: AsyncSession = Depends(get_database_session),
):
    """Update appointment status"""
    appointment = await AppointmentService.update_appointment_status(
        db, appointment_id, status_update.status
    )
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment


@router.delete("/{appointment_id}", status_code=204)
async def cancel_appointment(
    appointment_id: UUID,
    db: AsyncSession = Depends(get_database_session),
):
    """Cancel an appointment"""
    appointment = await AppointmentService.cancel_appointment(db, appointment_id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

