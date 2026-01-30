from pathlib import Path
from dotenv import load_dotenv
from pydantic_settings import BaseSettings

# Racine du monorepo: .../PaperClean AI
ROOT_DIR = Path(__file__).resolve().parents[3]

# Charge les variables du .env racine dans os.environ
load_dotenv(ROOT_DIR / ".env")


class Settings(BaseSettings):
    app_name: str = "PaperClean AI Backend"

    database_url: str
    jwt_secret_key: str
    jwt_refresh_secret_key: str
    jwt_algorithm: str = "HS256"
    access_token_expires_minutes: int = 30
    refresh_token_expires_days: int = 7

    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2"  # Modèle Ollama par défaut

    stripe_secret_key: str | None = None
    stripe_webhook_secret: str | None = None
    stripe_price_pro: str | None = None
    stripe_price_premium: str | None = None
    frontend_base_url: str = "http://localhost:4200"

    # Celery / Redis (par défaut: localhost, peut être surchargé pour Docker)
    celery_broker_url: str = "redis://localhost:6379/0"
    celery_result_backend: str = "redis://localhost:6379/0"
    
    # LanguageTool
    language_tool_lang: str = "fr"  # 'fr', 'en-US', 'en-GB', etc.

    # Plagiarism API (optionnel: Copyleaks, Plagscan, etc.)
    plagiarism_api_url: str | None = None
    plagiarism_api_key: str | None = None

    # IA réécriture (optionnel: OpenAI, Anthropic; sinon Ollama)
    openai_api_key: str | None = None
    anthropic_api_key: str | None = None


settings = Settings()