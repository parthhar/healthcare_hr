from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import List


class Settings(BaseSettings):
    """
    Application settings loaded from environment variables.
    Pydantic automatically reads from .env file.
    """
    # Application Settings
    debug: bool = False
    environment: str = "development"
    secret_key: str = "change-me-in-production"
    
    # Database Configuration
    database_url: str = "sqlite+aiosqlite:///./appointments.db"  # Default to SQLite
    
    # CORS Configuration
    allowed_origins: str = "http://localhost:3000"  # Comma-separated list
    
    # API Configuration
    api_prefix: str = "/api"
    
    @property
    def allowed_origins_list(self) -> List[str]:
        """Convert comma-separated origins to list"""
        return [origin.strip() for origin in self.allowed_origins.split(",")]
    
    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    """
    Create cached settings instance.
    Using lru_cache ensures we only create one instance.
    """
    return Settings()


# Global settings instance
settings = get_settings()