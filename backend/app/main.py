
import time

from fastapi import FastAPI, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.core.config import settings
from app.database.connection import Base, SessionLocal, engine
from app import models  # Enregistre tous les modèles
from app.models.request_log import RequestLog

from app.routes.admin import router as admin_router
from app.routes.auth import router as auth_router
from app.routes.chat import router as chat_router
from app.routes.documents import router as documents_router


# =====================================================
# 1. INITIALISATION DATABASE ET PGVECTOR
# =====================================================

with engine.begin() as connection:
    connection.execute(
        text("CREATE EXTENSION IF NOT EXISTS vector")
    )

Base.metadata.create_all(bind=engine)


# =====================================================
# 2. CREATION DE L'APPLICATION FASTAPI
# =====================================================

api = FastAPI(
    title="MediDoc AI",
    description="Application intelligente de recherche dans les documents médicaux",
    version="1.0.0"
)


# =====================================================
# 3. ENREGISTREMENT DES ROUTES
# =====================================================

api.include_router(auth_router)
api.include_router(documents_router)
api.include_router(chat_router)
api.include_router(admin_router)


# =====================================================
# 4. JOURNALISATION DES REQUETES
# =====================================================

IGNORED_PREFIXES = (
    "/docs",
    "/redoc",
    "/openapi.json",
    "/health"
)


def _save_log(
    method: str,
    path: str,
    status_code: int,
    duration_ms: int,
    error: str | None
):
    db = SessionLocal()

    try:
        db.add(
            RequestLog(
                method=method,
                path=path,
                status_code=status_code,
                duration_ms=duration_ms,
                error=error
            )
        )

        db.commit()

    except Exception:
        db.rollback()

    finally:
        db.close()


@api.middleware("http")
async def log_requests(request: Request, call_next):

    started = time.perf_counter()

    status_code = 500
    error = None

    try:
        response = await call_next(request)

        status_code = response.status_code

        return response

    except Exception as exc:

        error = f"{type(exc).__name__}: {exc}"

        raise

    finally:

        path = request.url.path

        if (
            request.method != "OPTIONS"
            and not path.startswith(IGNORED_PREFIXES)
        ):

            duration_ms = int(
                (time.perf_counter() - started) * 1000
            )

            await run_in_threadpool(
                _save_log,
                request.method,
                path,
                status_code,
                duration_ms,
                error
            )


# =====================================================
# 5. ROUTE ACCUEIL
# =====================================================

@api.get("/")
def accueil():

    return {
        "message": "Bienvenue dans MediDoc AI !"
    }


# =====================================================
# 6. ROUTE HEALTH
# =====================================================

@api.get("/health")
def health():

    return {
        "status": "OK",
        "application": "MediDoc AI"
    }


# =====================================================
# 7. CONFIGURATION CORS
# =====================================================

configured_origins = getattr(
    settings,
    "CORS_ORIGINS",
    ""
)

if isinstance(configured_origins, str):

    cors_origins = [
        origin.strip()
        for origin in configured_origins.split(",")
        if origin.strip()
    ]

else:

    cors_origins = list(configured_origins or [])


# Ajouter les origines du frontend local

for origin in [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]:

    if origin not in cors_origins:
        cors_origins.append(origin)


# IMPORTANT :
# CORS enveloppe toute l'application pour que
# les réponses HTTP 500 possèdent aussi les en-têtes CORS.

app = CORSMiddleware(
    app=api,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)
