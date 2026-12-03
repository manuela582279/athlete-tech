import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app


class AuthRoutesTests(unittest.TestCase):
    def setUp(self):
        self.temp_directory = tempfile.TemporaryDirectory()
        self.database_path = Path(self.temp_directory.name) / "users.sqlite3"
        self.database_patch = patch("app.database.DATABASE_PATH", self.database_path)
        self.database_patch.start()
        self.client_context = TestClient(app)
        self.client = self.client_context.__enter__()

    def tearDown(self):
        self.client_context.__exit__(None, None, None)
        self.database_patch.stop()
        self.temp_directory.cleanup()

    @staticmethod
    def registration_payload(email="Athlete@example.com"):
        return {
            "email": email,
            "password": "valid-password",
            "profile": {
                "name": "Atleta Teste",
                "role": "professional-athlete",
                "age": 20,
                "gender": "Feminino",
                "sport": "Vôlei",
                "team": "Clube Teste",
                "position": "Ponteira",
                "number": "10",
            },
        }

    def test_registration_persists_unique_email_and_password_hash(self):
        response = self.client.post(
            "/api/v1/auth/register",
            json=self.registration_payload(),
        )

        self.assertEqual(response.status_code, 201)
        user = response.json()["user"]
        self.assertEqual(user["email"], "athlete@example.com")
        self.assertNotIn("password", user)

        with sqlite3.connect(self.database_path) as connection:
            row = connection.execute(
                "SELECT email, password_salt, password_hash FROM users"
            ).fetchone()

        self.assertEqual(row[0], "athlete@example.com")
        self.assertNotEqual(row[1], "valid-password")
        self.assertNotEqual(row[2], "valid-password")

    def test_registration_rejects_duplicate_email_case_insensitively(self):
        first_response = self.client.post(
            "/api/v1/auth/register",
            json=self.registration_payload(),
        )
        duplicate_response = self.client.post(
            "/api/v1/auth/register",
            json=self.registration_payload("ATHLETE@example.com"),
        )

        self.assertEqual(first_response.status_code, 201)
        self.assertEqual(duplicate_response.status_code, 409)

    def test_login_validates_saved_password(self):
        self.client.post(
            "/api/v1/auth/register",
            json=self.registration_payload(),
        )

        valid_response = self.client.post(
            "/api/v1/auth/login",
            json={"email": "ATHLETE@example.com", "password": "valid-password"},
        )
        invalid_response = self.client.post(
            "/api/v1/auth/login",
            json={"email": "athlete@example.com", "password": "wrong-password"},
        )

        self.assertEqual(valid_response.status_code, 200)
        self.assertEqual(valid_response.json()["user"]["role"], "professional-athlete")
        self.assertEqual(invalid_response.status_code, 401)

    def test_registration_rejects_invalid_email_and_incomplete_profile(self):
        invalid_email = self.client.post(
            "/api/v1/auth/register",
            json=self.registration_payload("not-an-email"),
        )
        incomplete_profile = self.registration_payload()
        incomplete_profile["profile"].pop("team")
        missing_team = self.client.post(
            "/api/v1/auth/register",
            json=incomplete_profile,
        )

        self.assertEqual(invalid_email.status_code, 422)
        self.assertEqual(missing_team.status_code, 422)


if __name__ == "__main__":
    unittest.main()
