from pathlib import Path
from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict

# Always resolve .env from the backend/ folder (same place as this package), not the shell cwd.
_BACKEND_ROOT = Path(__file__).resolve().parent.parent
_ENV_PATH = _BACKEND_ROOT / ".env"


class Settings(BaseSettings):
    UPLOAD_DIR: str = "app/storage/uploads"
    PROCESSED_DIR: str = "app/storage/processed"
    REPORTS_DIR: str = "app/storage/reports"

    MODEL_DIR: str = "app/models/local_llm/"
    VECTOR_DB_PATH: str = "app/storage/index/faiss_index"

    SECRET_KEY: str = "supersecret"
    ALGORITHM: str = "HS256"

    # Google AI — used only from POST /api/dashboard/generate (cached per file)
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-2.0-flash"

    model_config = SettingsConfigDict(
        env_file=str(_ENV_PATH),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
