import re
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

EMAIL_PATTERN = re.compile(
    r"^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*"
    r"@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,}$",
    re.IGNORECASE,
)


class UserProfile(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=120)
    role: Literal[
        "professional",
        "amateur",
        "professional-athlete",
        "medical-committee",
    ]
    age: Optional[int] = Field(default=None, ge=13, le=120)
    gender: Optional[str] = Field(default=None, max_length=40)
    organization: Optional[str] = Field(default=None, max_length=120)
    position: Optional[str] = Field(default=None, max_length=80)
    sport: Optional[str] = Field(default=None, max_length=80)
    team: Optional[str] = Field(default=None, max_length=120)
    number: Optional[str] = Field(default=None, max_length=10)
    specialty: Optional[str] = Field(default=None, max_length=120)

    @field_validator(
        "name",
        "gender",
        "organization",
        "position",
        "sport",
        "team",
        "number",
        "specialty",
    )
    @classmethod
    def strip_text(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return value.strip()

    @model_validator(mode="after")
    def validate_role_fields(self):
        required_fields = {
            "professional": ("gender", "organization", "position", "sport"),
            "amateur": ("age", "gender", "sport"),
            "professional-athlete": ("age", "gender", "sport", "team"),
            "medical-committee": ("gender", "organization", "specialty"),
        }[self.role]
        missing_fields = [
            field
            for field in ("name",) + required_fields
            if getattr(self, field) is None or getattr(self, field) == ""
        ]
        if missing_fields:
            raise ValueError(
                f"Campos obrigatórios ausentes para este perfil: "
                f"{', '.join(missing_fields)}"
            )
        return self


class UserRegistrationRequest(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(min_length=6, max_length=128)
    profile: UserProfile

    @field_validator("email")
    @classmethod
    def normalize_and_validate_email(cls, value: str) -> str:
        email = value.strip().lower()
        if not email or len(email) > 254 or not EMAIL_PATTERN.fullmatch(email):
            raise ValueError("Email inválido")
        local_part, domain = email.split("@", maxsplit=1)
        if len(local_part) > 64 or len(domain) > 253:
            raise ValueError("Email inválido")
        return email


class UserLoginRequest(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_and_validate_email(cls, value: str) -> str:
        email = value.strip().lower()
        if not email or len(email) > 254 or not EMAIL_PATTERN.fullmatch(email):
            raise ValueError("Email inválido")
        return email
