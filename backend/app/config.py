from functools import lru_cache
from typing import List

from pydantic import AliasChoices, Field, field_validator
from pydantic_settings import (
    BaseSettings,
    DotEnvSettingsSource,
    EnvSettingsSource,
    SettingsConfigDict,
)


class CommaSeparatedEnvSettingsSource(EnvSettingsSource):
    def prepare_field_value(self, field_name, field, value, value_is_complex):
        if field_name == "frontend_origins" and isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]

        return super().prepare_field_value(field_name, field, value, value_is_complex)


class CommaSeparatedDotEnvSettingsSource(DotEnvSettingsSource):
    def prepare_field_value(self, field_name, field, value, value_is_complex):
        if field_name == "frontend_origins" and isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]

        return super().prepare_field_value(field_name, field, value, value_is_complex)


class Settings(BaseSettings):
    app_name: str = "ATHLETE-TECH API"
    app_env: str = "development"
    app_port: int = 8000
    # Accept a comma-separated list via env var `FRONTEND_ORIGINS` or `FRONTEND_ORIGIN`.
    frontend_origins: List[str] = Field(
        default_factory=lambda: ["http://localhost:5173"],
        validation_alias=AliasChoices("FRONTEND_ORIGINS", "FRONTEND_ORIGIN"),
    )

    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    groq_base_url: str = "https://api.groq.com/openai/v1"

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False, extra="ignore")

    @classmethod
    def settings_customise_sources(
        cls,
        settings_cls,
        init_settings,
        env_settings,
        dotenv_settings,
        file_secret_settings,
    ):
        return (
            init_settings,
            CommaSeparatedEnvSettingsSource(settings_cls),
            CommaSeparatedDotEnvSettingsSource(settings_cls),
            file_secret_settings,
        )

    @field_validator("frontend_origins", mode="before")
    @classmethod
    def parse_frontend_origins(cls, value):
        if value is None:
            return value

        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]

        if isinstance(value, (list, tuple, set)):
            return [str(origin).strip() for origin in value if str(origin).strip()]

        return value


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
