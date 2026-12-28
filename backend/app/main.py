from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import CORS_ORIGINS, UPLOAD_DIR
from app.database import Base, SessionLocal, engine, get_db_dialect
from app.routers import (
    ai_routes,
    analytics,
    auth,
    challenges,
    industry,
    notifications,
    projects,
    teams,
)
from app.seed import run_seed


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        run_seed(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Societal Innovation Collaboration Portal API",
    description="Unified FastAPI backend powering Student, Public/Society, Industry, University, and Government portals with shared RBAC, PostgreSQL-compatible SQLAlchemy ORM, and real NLP/TF-IDF challenge analysis.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

app.include_router(auth.router)
app.include_router(challenges.router)
app.include_router(projects.router)
app.include_router(teams.router)
app.include_router(industry.router)
app.include_router(analytics.router)
app.include_router(notifications.router)
app.include_router(ai_routes.router)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "Societal Innovation Collaboration Portal API",
        "database_dialect": get_db_dialect(),
    }
