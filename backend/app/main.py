from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy.exc import SQLAlchemyError
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import logging
import time

from app.api.routes import (
    auth as auth_routes,
    humanize as humanize_routes,
    account as account_routes,
    analytics as analytics_routes,
    api_keys as api_keys_routes,
    billing as billing_routes,
    stripe as stripe_routes,
    documents as documents_routes,
)
from app.database.base import Base
from app.database.session import engine
from app.tasks.scheduler import start_scheduler, shutdown_scheduler

# Configuration du logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# Rate limiting
limiter = Limiter(key_func=get_remote_address)

tags_metadata = [
    {
        "name": "auth",
        "description": "Inscription, connexion et gestion des tokens JWT.",
    },
    {
        "name": "account",
        "description": "Profil utilisateur et informations de compte.",
    },
    {
        "name": "humanize",
        "description": "Humanisation de texte IA et historique associé.",
    },
    {
        "name": "analytics",
        "description": "Statistiques d’utilisation et métriques produit.",
    },
    {
        "name": "webhooks",
        "description": "Webhooks externes (Stripe, etc.).",
    },
    {
        "name": "documents",
        "description": "Upload et analyse de documents (PDF, DOCX, etc.).",
    },
    {
        "name": "billing",
        "description": "Gestion des paiements et abonnements.",
    },
]

# Migrations Alembic - Ne plus utiliser create_all en production
# Base.metadata.create_all(bind=engine)  # Désactivé pour utiliser Alembic

app = FastAPI(
    title="PaperClean AI API",
    description="API backend pour la plateforme SaaS d'humanisation de textes IA.",
    version="0.1.0",
    openapi_tags=tags_metadata,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)



# Gestion d'erreurs globale
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    logger.warning(f"Validation error: {exc.errors()}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": exc.errors()},
    )


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(request: Request, exc: SQLAlchemyError):
    logger.error(f"Database error: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Erreur de base de données"},
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Erreur interne du serveur"},
    )


# Middleware de logging
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    logger.info(
        f"{request.method} {request.url.path} - {response.status_code} - {process_time:.3f}s"
    )
    return response


# CORS pour le frontend Angular (dev : localhost:4200)
# Ajouté en dernier pour être exécuté en premier (middleware wrap order)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4200",
        "http://127.0.0.1:4200",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["*"],
)


app.include_router(auth_routes.router)
app.include_router(humanize_routes.router)
app.include_router(account_routes.router)
app.include_router(analytics_routes.router)
app.include_router(api_keys_routes.router)
app.include_router(billing_routes.router)
app.include_router(stripe_routes.router)
app.include_router(documents_routes.router)


@app.on_event("startup")
async def startup_event():
    """Démarre le scheduler au démarrage de l'application."""
    start_scheduler()
    logger.info("Application démarrée")


@app.on_event("shutdown")
async def shutdown_event():
    """Arrête le scheduler à l'arrêt de l'application."""
    shutdown_scheduler()
    logger.info("Application arrêtée")


@app.get("/health")
async def health():
    """
    Health check amélioré qui vérifie la connexion DB et Ollama.
    """
    health_status = {
        "status": "ok",
        "database": "unknown",
        "ollama": "unknown",
    }

    # Vérifier la DB
    try:
        from sqlalchemy import text
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        health_status["database"] = "connected"
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        health_status["database"] = "disconnected"
        health_status["status"] = "degraded"

    # Vérifier Ollama
    try:
        import httpx
        from app.utils.settings import settings
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(f"{settings.ollama_base_url}/api/tags")
            if response.status_code == 200:
                health_status["ollama"] = "connected"
            else:
                health_status["ollama"] = "unavailable"
                health_status["status"] = "degraded"
    except Exception as e:
        logger.warning(f"Ollama health check failed: {e}")
        health_status["ollama"] = "disconnected"
        health_status["status"] = "degraded"

    status_code = 200 if health_status["status"] == "ok" else 503
    return JSONResponse(content=health_status, status_code=status_code)