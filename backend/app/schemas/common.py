"""
Common Pydantic schemas
"""
from pydantic import BaseModel
from uuid import UUID
from datetime import datetime


class BaseSchema(BaseModel):
    """Base schema with common configuration"""
    class Config:
        from_attributes = True
        json_encoders = {
            datetime: lambda v: v.isoformat(),
        }


class MessageResponse(BaseSchema):
    """Standard message response"""
    message: str


class HealthResponse(BaseSchema):
    """Health check response"""
    status: str
    environment: str

