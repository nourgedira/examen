from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]

UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", extra="ignore")

    DATABASE_URL: str

    # Sécurité
    SECRET_KEY: str = "change-me-dans-le-fichier-.env"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 12
    ADMIN_EMAIL: str | None = None  # ce compte reçoit le rôle admin à l'inscription
    CORS_ORIGINS: str = "http://localhost:5173"
    MAX_UPLOAD_MB: int = 20

    # Indexation / recherche (384 dimensions = taille de la colonne Vector(384))
    EMBEDDING_MODEL: str = "paraphrase-multilingual-MiniLM-L12-v2"
    CHUNK_SIZE: int = 100
    CHUNK_OVERLAP: int = 20
    TOP_K: int = 6
    MIN_SIMILARITY: float = 0.25

    # LLM
    LLM_PROVIDER: str = "anthropic"  # anthropic | ollama | none
    LLM_MODEL: str = "claude-sonnet-5-5"
    ANTHROPIC_API_KEY: str | None = None
    OLLAMA_URL: str = "http://localhost:11434"

    # Vérification agentique
    MAX_CORRECTION_ROUNDS: int = 1


settings = Settings()
