# Database Architecture Documentation

## Overview

This project uses **SQLAlchemy with async support** for database operations. It supports both PostgreSQL (production) and SQLite (development), with automatic table creation on startup.

## Architecture Flow

### 1. Configuration Layer

- **File**: `backend/app/config.py`
- Uses Pydantic Settings to load database URL from environment variables
- Default: SQLite (`sqlite+aiosqlite:///./appointments.db`)
- Can be overridden via `.env` file for PostgreSQL
- Settings are cached using `@lru_cache()` for performance

### 2. Connection Layer

- **File**: `backend/app/database.py`
- Creates async engine using `create_async_engine()`
- Auto-converts PostgreSQL URLs to use `asyncpg` driver
- Creates `AsyncSessionLocal` session factory with proper configuration
- Provides `get_db()` dependency function for FastAPI routes
- Defines `Base` declarative base class for all models

**Key Components**:
- `engine`: Async database engine
- `AsyncSessionLocal`: Session factory for creating database sessions
- `Base`: Base class for all SQLAlchemy models
- `get_db()`: FastAPI dependency that yields database sessions
- `init_db()`: Creates all database tables on startup
- `close_db()`: Closes database connections on shutdown

### 3. Initialization

- **File**: `backend/app/main.py`
- Uses FastAPI lifespan events (`@asynccontextmanager`)
- Calls `init_db()` on startup → creates all tables via `Base.metadata.create_all`
- Calls `close_db()` on shutdown → disposes engine connections
- Tables are automatically created if they don't exist

### 4. Models Layer

- **Directory**: `backend/app/models/`
- Four main models: Provider, Availability, Appointment, BlockedTime
- All models use UUID primary keys (UUID v4)
- Relationships configured with cascade deletes
- Indexes on frequently queried fields for performance
- Timezone-aware timestamps with automatic `created_at`/`updated_at`

**Model Details**:

#### Provider
- Healthcare providers/doctors
- Fields: id, name, email, phone, specialty, license_number, bio, is_active
- Relationships: availabilities, appointments, blocked_times
- Cascade: delete-orphan on all relationships

#### Availability
- Recurring weekly schedule for providers
- Fields: id, provider_id, day_of_week (0=Monday, 6=Sunday), start_time, end_time, is_active
- Relationship: provider (many-to-one)

#### Appointment
- Patient appointments with providers
- Fields: id, provider_id, patient_name, patient_email, patient_phone, appointment_date, appointment_time, duration_minutes, status (enum), reason, notes
- Status enum: SCHEDULED, CONFIRMED, COMPLETED, CANCELLED, NO_SHOW
- Relationship: provider (many-to-one)

#### BlockedTime
- Provider unavailability periods (one-time blocks)
- Fields: id, provider_id, start_datetime, end_datetime, reason
- Relationship: provider (many-to-one)

### 5. Usage Pattern

- **Routes** (`backend/app/routers/`): Use `Depends(get_database_session)` to inject database session
- **Services** (`backend/app/services/`): Receive session as parameter, perform queries using SQLAlchemy async API
- **Operations**: All async, using SQLAlchemy's async API (`select()`, `execute()`, `scalars()`, etc.)
- Sessions are automatically managed - created per request and closed after response

## Database Models Relationships

```
Provider (1) ────< (many) Availability
    │
    │ (1)
    │
    └───< (many) Appointment
    │
    │ (1)
    │
    └───< (many) BlockedTime
```

**Key Relationships**:
- Provider has many Availabilities (recurring schedule)
- Provider has many Appointments (patient bookings)
- Provider has many BlockedTimes (one-time unavailability)
- Foreign keys have `ondelete="CASCADE"` - deleting provider deletes related records
- Relationships use `cascade="all, delete-orphan"` for automatic cleanup

## Data Flow Example

**Request → Database Query Flow**:

1. HTTP request comes to FastAPI route
2. Route dependency `get_database_session()` creates async session
3. Route calls service method, passing session as parameter
4. Service builds SQLAlchemy query using `select()` statements
5. Service executes query: `await db.execute(query)`
6. Service extracts results: `result.scalars().all()` or `result.scalar_one_or_none()`
7. Service returns results to route
8. Route returns response to client
9. Session automatically closed when request completes (via `finally` block)

## Features

✅ **Async/Await**: All database operations are asynchronous for better performance

✅ **Connection Pooling**: SQLAlchemy manages connection pool automatically

✅ **Auto Table Creation**: Tables created on first startup via `init_db()`

✅ **Soft Deletes**: Provider model has `is_active` flag (soft delete support)

✅ **Timestamps**: All models have `created_at`/`updated_at` with auto-update via `server_default` and `onupdate`

✅ **Indexes**: Strategic indexes on foreign keys and commonly filtered fields (email, dates, status, specialty, etc.)

✅ **Type Safety**: Full type hints throughout using SQLAlchemy and Python types

✅ **Dual Database Support**: Works with both SQLite (dev) and PostgreSQL (prod)

## Database Features Used

- **UUID Primary Keys**: All models use UUID v4 for IDs (`UUID(as_uuid=True)`)
- **Timezone-aware Timestamps**: All DateTime columns use `timezone=True`
- **Server Defaults**: `func.now()` for automatic timestamp generation
- **Cascade Deletes**: Related records deleted when parent is deleted (`ondelete="CASCADE"`)
- **Enum Types**: AppointmentStatus uses Python enum mapped to database enum
- **Indexes**: On foreign keys, email, dates, status, and other filtered fields
- **Nullable Fields**: Proper nullable configuration for optional fields
- **Unique Constraints**: Email and license_number have unique constraints

## Session Management

Sessions are managed using FastAPI's dependency injection system:

1. **Creation**: Session created per request via `get_db()` dependency
2. **Usage**: Session passed to service methods
3. **Cleanup**: Session automatically closed after request completes
4. **Transaction**: Each request gets its own transaction context
5. **Commit**: Changes committed explicitly using `await db.commit()` in services

## Configuration

Database URL can be configured via:

1. **Environment Variable**: `DATABASE_URL` in `.env` file
2. **Default**: Falls back to SQLite if not specified
3. **Format**: 
   - SQLite: `sqlite+aiosqlite:///./appointments.db`
   - PostgreSQL: `postgresql://user:password@host:port/database` (auto-converted to `postgresql+asyncpg://`)

## Migration Strategy

Currently, the project uses `Base.metadata.create_all()` for automatic table creation on startup. For production, consider:

- Using Alembic for version-controlled migrations (already in requirements.txt)
- Creating migration scripts for schema changes
- Using `alembic upgrade head` instead of `create_all()` for production deployments

