"""
Provider API routes
"""
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from typing import List, Optional

from app.dependencies import get_database_session
from app.schemas.provider import Provider, ProviderCreate, ProviderUpdate
from app.schemas.availability import Availability, AvailabilityCreate, AvailabilityUpdate
from app.schemas.appointment import Appointment
from app.services.provider_service import ProviderService
from app.models.availability import Availability as AvailabilityModel

router = APIRouter()


@router.get("", response_model=List[Provider])
async def list_providers(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    specialty: Optional[str] = None,
    is_active: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_database_session),
):
    """List all providers with optional filtering"""
    providers = await ProviderService.get_providers(
        db, skip=skip, limit=limit, specialty=specialty, is_active=is_active
    )
    return providers


@router.get("/{provider_id}", response_model=Provider)
async def get_provider(
    provider_id: UUID,
    db: AsyncSession = Depends(get_database_session),
):
    """Get provider details by ID"""
    provider = await ProviderService.get_provider(db, provider_id)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    return provider


@router.post("", response_model=Provider, status_code=201)
async def create_provider(
    provider: ProviderCreate,
    db: AsyncSession = Depends(get_database_session),
):
    """Create a new provider"""
    try:
        return await ProviderService.create_provider(db, provider)
    except Exception as e:
        if "unique constraint" in str(e).lower() or "duplicate" in str(e).lower():
            raise HTTPException(status_code=400, detail="Provider with this email or license number already exists")
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{provider_id}", response_model=Provider)
async def update_provider(
    provider_id: UUID,
    provider_update: ProviderUpdate,
    db: AsyncSession = Depends(get_database_session),
):
    """Update a provider"""
    provider = await ProviderService.update_provider(db, provider_id, provider_update)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    return provider


@router.delete("/{provider_id}", status_code=204)
async def delete_provider(
    provider_id: UUID,
    db: AsyncSession = Depends(get_database_session),
):
    """Delete a provider (soft delete)"""
    success = await ProviderService.delete_provider(db, provider_id)
    if not success:
        raise HTTPException(status_code=404, detail="Provider not found")


@router.get("/{provider_id}/availability", response_model=List[Availability])
async def get_provider_availability(
    provider_id: UUID,
    db: AsyncSession = Depends(get_database_session),
):
    """Get provider's weekly availability schedule"""
    # Verify provider exists
    provider = await ProviderService.get_provider(db, provider_id)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    
    availabilities = await ProviderService.get_provider_availability(db, provider_id)
    return availabilities


@router.post("/{provider_id}/availability", response_model=Availability, status_code=201)
async def create_provider_availability(
    provider_id: UUID,
    availability: AvailabilityCreate,
    db: AsyncSession = Depends(get_database_session),
):
    """Add availability slot for a provider"""
    # Verify provider exists
    provider = await ProviderService.get_provider(db, provider_id)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    
    # Verify provider_id matches
    if availability.provider_id != provider_id:
        raise HTTPException(status_code=400, detail="Provider ID mismatch")
    
    # Validate time range
    if availability.start_time >= availability.end_time:
        raise HTTPException(status_code=400, detail="Start time must be before end time")
    
    db_availability = AvailabilityModel(**availability.model_dump())
    db.add(db_availability)
    await db.commit()
    await db.refresh(db_availability)
    return db_availability


@router.put("/{provider_id}/availability/{availability_id}", response_model=Availability)
async def update_provider_availability(
    provider_id: UUID,
    availability_id: UUID,
    availability_update: AvailabilityUpdate,
    db: AsyncSession = Depends(get_database_session),
):
    """Update an availability slot for a provider"""
    # Verify provider exists
    provider = await ProviderService.get_provider(db, provider_id)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    
    # Verify availability exists and belongs to provider
    availability_result = await db.execute(
        select(AvailabilityModel).where(
            and_(
                AvailabilityModel.id == availability_id,
                AvailabilityModel.provider_id == provider_id
            )
        )
    )
    db_availability = availability_result.scalar_one_or_none()
    if not db_availability:
        raise HTTPException(status_code=404, detail="Availability not found")
    
    # Validate time range if times are being updated
    update_data = availability_update.model_dump(exclude_unset=True)
    if update_data:
        start_time = update_data.get("start_time", db_availability.start_time)
        end_time = update_data.get("end_time", db_availability.end_time)
        if start_time >= end_time:
            raise HTTPException(status_code=400, detail="Start time must be before end time")
        
        # Update fields
        for key, value in update_data.items():
            setattr(db_availability, key, value)
        
        await db.commit()
        await db.refresh(db_availability)
    
    return db_availability


@router.delete("/{provider_id}/availability/{availability_id}", status_code=204)
async def delete_provider_availability(
    provider_id: UUID,
    availability_id: UUID,
    db: AsyncSession = Depends(get_database_session),
):
    """Delete an availability slot for a provider"""
    from sqlalchemy import delete
    
    # Verify provider exists
    provider = await ProviderService.get_provider(db, provider_id)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    
    # Verify availability exists and belongs to provider, then delete
    result = await db.execute(
        delete(AvailabilityModel).where(
            and_(
                AvailabilityModel.id == availability_id,
                AvailabilityModel.provider_id == provider_id
            )
        )
    )
    await db.commit()
    
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Availability not found")


@router.get("/{provider_id}/appointments", response_model=List[Appointment])
async def get_provider_appointments(
    provider_id: UUID,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: AsyncSession = Depends(get_database_session),
):
    """Get all appointments for a provider"""
    from app.services.appointment_service import AppointmentService
    
    # Verify provider exists
    provider = await ProviderService.get_provider(db, provider_id)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    
    appointments = await AppointmentService.get_appointments(
        db, skip=skip, limit=limit, provider_id=provider_id
    )
    return appointments

