"""
AetherHire AI — Configuration
=============================
Centralised settings loaded from environment variables.
"""

import os
from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # ── Application ────────────────────────────────────────
    APP_NAME: str = "AetherHire AI"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # ── Database ───────────────────────────────────────────
    DATABASE_URL: str = "postgresql+asyncpg://aetherhire:aetherhire@localhost:5432/aetherhire"
    DATABASE_URL_SYNC: str = "postgresql://aetherhire:aetherhire@localhost:5432/aetherhire"

    # ── Redis ──────────────────────────────────────────────
    REDIS_URL: str = "redis://localhost:6379/0"

    # ── JWT / Auth ─────────────────────────────────────────
    JWT_SECRET: str = "aetherhire-super-secret-change-in-production-2024"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # ── Google OAuth ───────────────────────────────────────
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""

    # ── AI / ML ────────────────────────────────────────────
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    EMBEDDING_DIM: int = 384
    OPENAI_API_KEY: str = ""
    GEMINI_API_KEY: str = ""

    # ── File Upload ────────────────────────────────────────
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE_MB: int = 20

    # ── Rate Limiting ──────────────────────────────────────
    RATE_LIMIT_PER_MINUTE: int = 120

    # ── CORS ───────────────────────────────────────────────
    CORS_ORIGINS: list[str] = ["*"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
