from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "ATHLETE-TECH API"
    app_env: str = "development"
    app_port: int = 8000
    # Accept a comma-separated list via env var `FRONTEND_ORIGINS` (e.g. https://my-app.vercel.app,http://localhost:5173)
    frontend_origins: List[str] = ["http://localhost:5173"]

    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    groq_base_url: str = "https://api.groq.com/openai/v1"

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
