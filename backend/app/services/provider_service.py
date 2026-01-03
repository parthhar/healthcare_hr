"""
Provider service - Business logic for providers
"""
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete
from sqlalchemy.orm import selectinload
from typing import List, Optional

from app.models.provider import Provider
from app.models.availability import Availability
from app.schemas.provider import ProviderCreate, ProviderUpdate


class ProviderService:
    @staticmethod
    async def get_provider(db: AsyncSession, provider_id: UUID) -> Optional[Provider]:
        """Get a provider by ID"""
        result = await db.execute(
            select(Provider)
            .options(selectinload(Provider.availabilities))
            .where(Provider.id == provider_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_providers(
        db: AsyncSession,
        skip: int = 0,
        limit: int = 100,
        specialty: Optional[str] = None,
        is_active: Optional[bool] = True,
    ) -> List[Provider]:
        """Get list of providers with optional filtering"""
        query = select(Provider)
        
        if specialty:
            query = query.where(Provider.specialty.ilike(f"%{specialty}%"))
        if is_active is not None:
            query = query.where(Provider.is_active == is_active)
        
        query = query.offset(skip).limit(limit)
        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def create_provider(db: AsyncSession, provider: ProviderCreate) -> Provider:
        """Create a new provider"""
        db_provider = Provider(**provider.model_dump())
        db.add(db_provider)
        await db.commit()
        await db.refresh(db_provider)
        return db_provider

    @staticmethod
    async def update_provider(
        db: AsyncSession, provider_id: UUID, provider_update: ProviderUpdate
    ) -> Optional[Provider]:
        """Update a provider"""
        update_data = provider_update.model_dump(exclude_unset=True)
        if not update_data:
            return await ProviderService.get_provider(db, provider_id)
        
        await db.execute(
            update(Provider)
            .where(Provider.id == provider_id)
            .values(**update_data)
        )
        await db.commit()
        return await ProviderService.get_provider(db, provider_id)

    @staticmethod
    async def delete_provider(db: AsyncSession, provider_id: UUID) -> bool:
        """Delete a provider (soft delete by setting is_active=False)"""
        result = await db.execute(
            update(Provider)
            .where(Provider.id == provider_id)
            .values(is_active=False)
        )
        await db.commit()
        return result.rowcount > 0

    @staticmethod
    async def get_provider_availability(
        db: AsyncSession, provider_id: UUID
    ) -> List[Availability]:
        """Get all availability records for a provider"""
        result = await db.execute(
            select(Availability)
            .where(Availability.provider_id == provider_id)
            .where(Availability.is_active == True)
        )
        return list(result.scalars().all())

