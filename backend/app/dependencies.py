"""
Shared dependencies for FastAPI routes
"""
from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db


async def get_database_session() -> AsyncSession:
    """
    Dependency for database session.
    """
    async for session in get_db():
        yield session

