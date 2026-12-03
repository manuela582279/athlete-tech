import hashlib
import hmac
import json
import secrets
import sqlite3
from contextlib import closing

from fastapi import APIRouter, HTTPException, status

from app.database import get_connection
from app.schemas.auth import UserLoginRequest, UserRegistrationRequest

router = APIRouter(prefix="/auth", tags=["auth"])
PASSWORD_HASH_ITERATIONS = 310_000


def hash_password(password: str, salt: bytes) -> str:
    return hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PASSWORD_HASH_ITERATIONS,
    ).hex()


def serialize_user(row: sqlite3.Row) -> dict:
    user = json.loads(row["profile_json"])
    user.update(
        {
            "id": row["id"],
            "email": row["email"],
            "createdAt": row["created_at"],
            "athleteId": (
                sum(ord(char) for char in row["email"]) % 8
            )
            + 1,
        }
    )
    return user


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(payload: UserRegistrationRequest) -> dict:
    salt = secrets.token_bytes(16)
    password_hash = hash_password(payload.password, salt)
    profile = payload.profile.model_dump(mode="json")

    try:
        with closing(get_connection()) as connection:
            with connection:
                cursor = connection.execute(
                    """
                    INSERT INTO users (
                        email, password_salt, password_hash, name, role,
                        profile_json
                    )
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        payload.email,
                        salt.hex(),
                        password_hash,
                        profile["name"],
                        profile["role"],
                        json.dumps(profile, ensure_ascii=False),
                    ),
                )
                row = connection.execute(
                    "SELECT * FROM users WHERE id = ?",
                    (cursor.lastrowid,),
                ).fetchone()
    except sqlite3.IntegrityError as error:
        if "users.email" in str(error).lower():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Este email já está cadastrado.",
            ) from error
        raise

    return {"user": serialize_user(row)}


@router.post("/login")
def login_user(payload: UserLoginRequest) -> dict:
    with closing(get_connection()) as connection:
        row = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (payload.email,),
        ).fetchone()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou senha inválidos.",
        )

    expected_hash = hash_password(payload.password, bytes.fromhex(row["password_salt"]))
    if not hmac.compare_digest(expected_hash, row["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou senha inválidos.",
        )

    return {"user": serialize_user(row)}
