"""
Slot service - Generate available time slots
"""
from uuid import UUID
from datetime import date, time, datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_
from typing import List

from app.models.availability import Availability
from app.models.appointment import Appointment, AppointmentStatus
from app.models.blocked_time import BlockedTime
from app.schemas.appointment import AvailableSlot


class SlotService:
    DEFAULT_SLOT_DURATION = 30  # minutes

    @staticmethod
    async def get_available_slots(
        db: AsyncSession,
        provider_id: UUID,
        target_date: date,
        slot_duration: int = DEFAULT_SLOT_DURATION,
    ) -> List[AvailableSlot]:
        """
        Get available time slots for a provider on a specific date.
        Considers:
        - Provider's recurring weekly availability
        - Existing appointments
        - Blocked time periods
        """
        # Get day of week (0=Monday, 6=Sunday)
        day_of_week = target_date.weekday()
        
        # Get provider's availability for this day of week
        availability_result = await db.execute(
            select(Availability).where(
                and_(
                    Availability.provider_id == provider_id,
                    Availability.day_of_week == day_of_week,
                    Availability.is_active == True,
                )
            )
        )
        availabilities = list(availability_result.scalars().all())
        
        if not availabilities:
            return []
        
        # Get existing appointments for this date
        appointments_result = await db.execute(
            select(Appointment).where(
                and_(
                    Appointment.provider_id == provider_id,
                    Appointment.appointment_date == target_date,
                    Appointment.status.in_([AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED]),
                )
            )
        )
        appointments = list(appointments_result.scalars().all())
        
        # Get blocked times for this date
        start_of_day = datetime.combine(target_date, time.min)
        end_of_day = datetime.combine(target_date, time.max)
        
        blocked_result = await db.execute(
            select(BlockedTime).where(
                and_(
                    BlockedTime.provider_id == provider_id,
                    or_(
                        and_(
                            BlockedTime.start_datetime <= end_of_day,
                            BlockedTime.end_datetime >= start_of_day,
                        )
                    )
                )
            )
        )
        blocked_times = list(blocked_result.scalars().all())
        
        # Generate all possible slots from availability windows
        all_slots = []
        for avail in availabilities:
            current_time = avail.start_time
            while current_time < avail.end_time:
                slot_end = (datetime.combine(date.today(), current_time) + timedelta(minutes=slot_duration)).time()
                if slot_end <= avail.end_time:
                    all_slots.append(current_time)
                current_time = slot_end
        
        # Filter out slots that conflict with appointments
        available_slots = []
        for slot_time in all_slots:
            slot_start = datetime.combine(target_date, slot_time)
            slot_end = slot_start + timedelta(minutes=slot_duration)
            
            # Check if slot conflicts with any appointment
            conflicts_appointment = False
            for appointment in appointments:
                appt_start = datetime.combine(target_date, appointment.appointment_time)
                appt_end = appt_start + timedelta(minutes=appointment.duration_minutes)
                
                if not (slot_end <= appt_start or slot_start >= appt_end):
                    conflicts_appointment = True
                    break
            
            if conflicts_appointment:
                continue
            
            # Check if slot conflicts with any blocked time
            conflicts_blocked = False
            for blocked in blocked_times:
                if not (slot_end <= blocked.start_datetime or slot_start >= blocked.end_datetime):
                    conflicts_blocked = True
                    break
            
            if not conflicts_blocked:
                available_slots.append(AvailableSlot(time=slot_time, available=True))
        
        return available_slots

