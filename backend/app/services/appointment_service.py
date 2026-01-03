"""
Appointment service - Business logic for appointments
"""
from uuid import UUID
from datetime import date, time, datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_
from typing import List, Optional

from app.models.appointment import Appointment, AppointmentStatus
from app.models.blocked_time import BlockedTime
from app.schemas.appointment import AppointmentCreate, AppointmentUpdate
from app.services.slot_service import SlotService


class AppointmentService:
    @staticmethod
    async def get_appointment(db: AsyncSession, appointment_id: UUID) -> Optional[Appointment]:
        """Get an appointment by ID"""
        result = await db.execute(
            select(Appointment)
            .where(Appointment.id == appointment_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_appointments(
        db: AsyncSession,
        skip: int = 0,
        limit: int = 100,
        provider_id: Optional[UUID] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
        status_filter: Optional[str] = None,
    ) -> List[Appointment]:
        """Get list of appointments with optional filtering
        
        status_filter can be: 'upcoming', 'occurred', or 'cancelled'
        - 'upcoming' maps to SCHEDULED or CONFIRMED
        - 'occurred' maps to COMPLETED
        - 'cancelled' maps to CANCELLED
        """
        query = select(Appointment)
        
        if provider_id:
            query = query.where(Appointment.provider_id == provider_id)
        if start_date:
            query = query.where(Appointment.appointment_date >= start_date)
        if end_date:
            query = query.where(Appointment.appointment_date <= end_date)
        if status_filter:
            if status_filter == "upcoming":
                query = query.where(
                    Appointment.status.in_([AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED])
                )
            elif status_filter == "occurred":
                query = query.where(Appointment.status == AppointmentStatus.COMPLETED)
            elif status_filter == "cancelled":
                query = query.where(Appointment.status == AppointmentStatus.CANCELLED)
        
        query = query.order_by(Appointment.appointment_date, Appointment.appointment_time)
        query = query.offset(skip).limit(limit)
        
        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def check_appointment_conflict(
        db: AsyncSession,
        provider_id: UUID,
        appointment_date: date,
        appointment_time: time,
        duration_minutes: int,
        exclude_appointment_id: Optional[UUID] = None,
    ) -> bool:
        """Check if appointment conflicts with existing appointments or blocked times"""
        # Calculate end time
        start_datetime = datetime.combine(appointment_date, appointment_time)
        end_datetime = start_datetime + timedelta(minutes=duration_minutes)
        
        # Check for overlapping appointments - fetch all appointments and check in Python
        appointment_query = select(Appointment).where(
            and_(
                Appointment.provider_id == provider_id,
                Appointment.appointment_date == appointment_date,
                Appointment.status.in_([AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED]),
            )
        )
        
        if exclude_appointment_id:
            appointment_query = appointment_query.where(Appointment.id != exclude_appointment_id)
        
        result = await db.execute(appointment_query)
        existing_appointments = list(result.scalars().all())
        
        # Check for overlaps in Python
        for existing_appt in existing_appointments:
            existing_start = datetime.combine(appointment_date, existing_appt.appointment_time)
            existing_end = existing_start + timedelta(minutes=existing_appt.duration_minutes)
            
            # Check if appointments overlap
            if not (end_datetime <= existing_start or start_datetime >= existing_end):
                return True
        
        # Check for blocked times
        blocked_query = select(BlockedTime).where(
            and_(
                BlockedTime.provider_id == provider_id,
                or_(
                    # Blocked time overlaps with appointment start
                    and_(
                        BlockedTime.start_datetime <= start_datetime,
                        BlockedTime.end_datetime > start_datetime
                    ),
                    # Blocked time overlaps with appointment end
                    and_(
                        BlockedTime.start_datetime < end_datetime,
                        BlockedTime.end_datetime >= end_datetime
                    ),
                    # Blocked time completely contains appointment
                    and_(
                        BlockedTime.start_datetime <= start_datetime,
                        BlockedTime.end_datetime >= end_datetime
                    ),
                )
            )
        )
        
        result = await db.execute(blocked_query)
        if result.scalar_one_or_none():
            return True
        
        return False

    @staticmethod
    async def create_appointment(
        db: AsyncSession, appointment: AppointmentCreate
    ) -> Appointment:
        """Create a new appointment with conflict checking"""
        # Check for conflicts
        has_conflict = await AppointmentService.check_appointment_conflict(
            db,
            appointment.provider_id,
            appointment.appointment_date,
            appointment.appointment_time,
            appointment.duration_minutes,
        )
        
        if has_conflict:
            raise ValueError("Appointment conflicts with existing appointment or blocked time")
        
        # Check if slot is available (use the appointment's duration for slot generation)
        available_slots = await SlotService.get_available_slots(
            db, appointment.provider_id, appointment.appointment_date, appointment.duration_minutes
        )
        requested_time_str = appointment.appointment_time.strftime("%H:%M")
        slot_times = [slot.time.strftime("%H:%M") for slot in available_slots]
        if not any(slot_time == requested_time_str for slot_time in slot_times):
            raise ValueError(
                f"Requested time slot ({requested_time_str}) is not available. "
                f"Available slots: {', '.join(slot_times) if slot_times else 'None'}"
            )
        
        db_appointment = Appointment(**appointment.model_dump())
        db.add(db_appointment)
        await db.commit()
        await db.refresh(db_appointment)
        return db_appointment

    @staticmethod
    async def update_appointment(
        db: AsyncSession,
        appointment_id: UUID,
        appointment_update: AppointmentUpdate,
    ) -> Optional[Appointment]:
        """Update an appointment"""
        existing = await AppointmentService.get_appointment(db, appointment_id)
        if not existing:
            return None
        
        update_data = appointment_update.model_dump(exclude_unset=True)
        
        # If date/time/duration changed, check for conflicts
        if any(key in update_data for key in ["appointment_date", "appointment_time", "duration_minutes"]):
            new_date = update_data.get("appointment_date", existing.appointment_date)
            new_time = update_data.get("appointment_time", existing.appointment_time)
            new_duration = update_data.get("duration_minutes", existing.duration_minutes)
            
            has_conflict = await AppointmentService.check_appointment_conflict(
                db,
                existing.provider_id,
                new_date,
                new_time,
                new_duration,
                exclude_appointment_id=appointment_id,
            )
            
            if has_conflict:
                raise ValueError("Updated appointment conflicts with existing appointment or blocked time")
        
        for key, value in update_data.items():
            setattr(existing, key, value)
        
        await db.commit()
        await db.refresh(existing)
        return existing

    @staticmethod
    async def update_appointment_status(
        db: AsyncSession,
        appointment_id: UUID,
        status: AppointmentStatus,
    ) -> Optional[Appointment]:
        """Update appointment status"""
        appointment = await AppointmentService.get_appointment(db, appointment_id)
        if not appointment:
            return None
        
        appointment.status = status
        await db.commit()
        await db.refresh(appointment)
        return appointment

    @staticmethod
    async def cancel_appointment(
        db: AsyncSession, appointment_id: UUID
    ) -> Optional[Appointment]:
        """Cancel an appointment"""
        return await AppointmentService.update_appointment_status(
            db, appointment_id, AppointmentStatus.CANCELLED
        )

