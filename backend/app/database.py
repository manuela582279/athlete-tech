import sqlite3
from pathlib import Path

from app.config import get_settings

configured_path = Path(get_settings().auth_database_path)
DATABASE_PATH = (
    configured_path
    if configured_path.is_absolute()
    else Path(__file__).resolve().parents[1] / configured_path
)


def get_connection() -> sqlite3.Connection:
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DATABASE_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL COLLATE NOCASE UNIQUE,
            password_salt TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            name TEXT NOT NULL,
            role TEXT NOT NULL CHECK (
                role IN (
                    'professional',
                    'amateur',
                    'professional-athlete',
                    'medical-committee'
                )
            ),
            profile_json TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    return connection
