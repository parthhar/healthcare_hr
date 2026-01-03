# FastAPI Backend - Appointment Manager

This is the FastAPI backend starter for the Appointment Manager system.

## Features

- ✅ FastAPI with async/await support
- ✅ SQLAlchemy ORM with async support
- ✅ Alembic database migrations
- ✅ Pydantic validation
- ✅ Redis integration (for distributed locking)
- ✅ Auto-generated API documentation (Swagger/ReDoc)
- ✅ Testing setup with pytest
- ✅ Type hints throughout

## Quick Start

### 1. Create Virtual Environment

```bash
cd backend
python -m venv venv

# Activate on macOS/Linux
source venv/bin/activate

# Activate on Windows
venv\Scripts\activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Set Up Environment Variables

```bash
cp .env.example .env
# Edit .env with your database credentials
```

### 4. Initialize Database Migrations

```bash
alembic init alembic
# Or if already initialized:
alembic upgrade head
```

### 5. Run Development Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- **API**: http://localhost:8000
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## Project Structure
```
backend/
├── app/
│   ├── main.py              # FastAPI app entry point
│   ├── config.py            # Configuration management
│   ├── database.py          # Database connection
│   ├── dependencies.py      # Shared dependencies
│   ├── models/              # SQLAlchemy ORM models
│   ├── schemas/             # Pydantic validation schemas
│   ├── routers/             # API route handlers
│   └── services/            # Business logic layer
├── alembic/                 # Database migrations
├── tests/                   # Test files
├── requirements.txt         # Python dependencies
└── .env                     # Environment variables (not committed)
```

## Database Migrations
Create a new migration:
`alembic revision --autogenerate -m "description of changes"`

Apply migrations:
`alembic upgrade head`

Rollback migration:
`alembic downgrade -1`

## API Documentation
Once the server is running, visit:
- Interactive API docs: http://localhost:8000/docs
- Alternative docs: http://localhost:8000/redoc

## Testing
Run all tests:
`pytest`

Run with coverage:
`pytest --cov=app --cov-report=html`

## Available Scripts
Command	Description
uvicorn app.main:app --reload	Start development server with hot reload
alembic upgrade head	Apply database migrations
pytest	Run tests
pytest --cov=app	Run tests with coverage

## Environment Variables
See `.env.example` for all available configuration options.

## Connecting to Frontend
The frontend (Next.js) should call this API at `http://localhost:8000/api/*`

Configure CORS origins in `app/main/py` to allow your frontend URL.
