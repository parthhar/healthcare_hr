from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan context manager for startup and shutdown events.
    Runs when the application starts and stops.
    """
    # Startup
    print("Starting up FastAPI application...")
    # Initialize database (creates tables if they don't exist)
    from app.database import init_db
    await init_db()
    yield
    # Shutdown
    print("Shutting down FastAPI application...")
    from app.database import close_db
    await close_db()


# Create FastAPI application
app = FastAPI(
    title="Appointment Manager API",
    description="Multi-provider appointment management system",
    version="1.0.0",
    docs_url="/docs",           # Swagger UI at /docs
    redoc_url="/redoc",         # ReDoc at /redoc
    lifespan=lifespan,
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Health check endpoint
@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "Appointment Manager API - FastAPI Backend",
        "version": "1.0.0",
        "status": "healthy",
        "docs": "/docs",
    }


@app.get("/health")
async def health_check():
    """Health check endpoint for monitoring"""
    return {
        "status": "healthy",
        "environment": settings.environment,
    }


# Import and include routers
from app.routers import providers, appointments, blocked_times

app.include_router(providers.router, prefix=f"{settings.api_prefix}/providers", tags=["providers"])
app.include_router(appointments.router, prefix=f"{settings.api_prefix}/appointments", tags=["appointments"])
app.include_router(blocked_times.router, prefix=f"{settings.api_prefix}/blocked-times", tags=["blocked-times"])