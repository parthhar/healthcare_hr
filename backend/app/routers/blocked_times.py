"""
BlockedTime API routes
"""
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional

from app.dependencies import get_database_session
from app.schemas.blocked_time import BlockedTime, BlockedTimeCreate
from app.models.blocked_time import BlockedTime as BlockedTimeModel
from app.services.provider_service import ProviderService
from sqlalchemy import select, and_

router = APIRouter()


@router.get("", response_model=List[BlockedTime])
async def list_blocked_times(
    provider_id: Optional[UUID] = Query(None, description="Filter by provider"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: AsyncSession = Depends(get_database_session),
):
    """List blocked time periods"""
    query = select(BlockedTimeModel)
    
    if provider_id:
        query = query.where(BlockedTimeModel.provider_id == provider_id)
    
    query = query.order_by(BlockedTimeModel.start_datetime)
    query = query.offset(skip).limit(limit)
    
    result = await db.execute(query)
    blocked_times = list(result.scalars().all())
    return blocked_times


@router.get("/{blocked_time_id}", response_model=BlockedTime)
async def get_blocked_time(
    blocked_time_id: UUID,
    db: AsyncSession = Depends(get_database_session),
):
    """Get blocked time details by ID"""
    result = await db.execute(
        select(BlockedTimeModel).where(BlockedTimeModel.id == blocked_time_id)
    )
    blocked_time = result.scalar_one_or_none()
    if not blocked_time:
        raise HTTPException(status_code=404, detail="Blocked time not found")
    return blocked_time


@router.post("", response_model=BlockedTime, status_code=201)
async def create_blocked_time(
    blocked_time: BlockedTimeCreate,
    db: AsyncSession = Depends(get_database_session),
):
    """Create a new blocked time period"""
    # Verify provider exists
    provider = await ProviderService.get_provider(db, blocked_time.provider_id)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    
    # Validate time range
    if blocked_time.start_datetime >= blocked_time.end_datetime:
        raise HTTPException(status_code=400, detail="Start datetime must be before end datetime")
    
    db_blocked_time = BlockedTimeModel(**blocked_time.model_dump())
    db.add(db_blocked_time)
    await db.commit()
    await db.refresh(db_blocked_time)
    return db_blocked_time


@router.delete("/{blocked_time_id}", status_code=204)
async def delete_blocked_time(
    blocked_time_id: UUID,
    db: AsyncSession = Depends(get_database_session),
):
    """Delete a blocked time period"""
    result = await db.execute(
        select(BlockedTimeModel).where(BlockedTimeModel.id == blocked_time_id)
    )
    blocked_time = result.scalar_one_or_none()
    if not blocked_time:
        raise HTTPException(status_code=404, detail="Blocked time not found")
    
    await db.delete(blocked_time)
    await db.commit()

