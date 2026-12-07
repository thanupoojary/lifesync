"""Automated verification tests for LifeSync Flask API, validation, and SQLite storage."""

import unittest

from app import app
from database import init_db, seed_demo_entries


class LifeSyncTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        init_db()
        seed_demo_entries()
        cls.client = app.test_client()

    def test_home_page_loads(self):
        res = self.client.get("/")
        self.assertEqual(res.status_code, 200)
        html = res.get_data(as_text=True)
        self.assertIn("LifeSync", html)
        self.assertIn("Every Action Writes a Story.", html)

    def test_initial_state_has_demo_data(self):
        res = self.client.get("/api/state")
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(len(data["entries"]), 7)
        self.assertEqual(data["weekly_report"]["days_count"], 7)
        self.assertEqual(len(data["latest_analysis"]["domain_cards"]), 6)

    def test_profile_validation_and_update(self):
        bad = self.client.post("/api/profile", json={"name": "A", "age": 10})
        self.assertEqual(bad.status_code, 400)

        good = self.client.post(
            "/api/profile",
            json={
                "name": "Diya Nair",
                "age": 20,
                "routine_type": "Student",
                "wellness_focus": "Mental Focus & Calm",
                "sleep_target": 8.0,
                "water_target": 2.6,
                "lifestyle_notes": "BETATHON participant",
            },
        )
        self.assertEqual(good.status_code, 200)
        self.assertEqual(good.get_json()["profile"]["name"], "Diya Nair")

    def test_entry_validation_and_upsert(self):
        bad = self.client.post(
            "/api/entries",
            json={
                "entry_date": "2026-12-07",
                "sleep_hours": 25,
                "nutrition_score": 8,
                "water_liters": 2.0,
                "activity_minutes": 30,
                "screen_hours": 4.0,
                "stress_level": 4,
                "focus_level": 8,
            },
        )
        self.assertEqual(bad.status_code, 400)

        good = self.client.post(
            "/api/entries",
            json={
                "entry_date": "2026-12-07",
                "sleep_hours": 8.0,
                "sleep_quality": "Restful",
                "food_quality": "Whole & Balanced",
                "nutrition_score": 9,
                "water_liters": 2.8,
                "activity_minutes": 45,
                "activity_intensity": "Moderate",
                "screen_hours": 3.5,
                "late_screen": False,
                "stress_level": 3,
                "focus_level": 9,
                "notes": "Test balanced entry",
            },
        )
        self.assertEqual(good.status_code, 200)
        entry = good.get_json()["entry"]
        self.assertGreaterEqual(entry["harmony_score"], 85)

        analysis_res = self.client.get("/api/analysis/2026-12-07")
        self.assertEqual(analysis_res.status_code, 200)
        self.assertEqual(len(analysis_res.get_json()["domain_cards"]), 6)

    @classmethod
    def tearDownClass(cls):
        # Restore clean default demo profile & entries after tests
        cls.client.post(
            "/api/profile",
            json={
                "name": "Aarav Sharma",
                "age": 21,
                "routine_type": "Student",
                "wellness_focus": "Better Sleep & Recovery",
                "sleep_target": 8.0,
                "water_target": 2.5,
                "lifestyle_notes": "Engineering student balancing classes, coding practice, and evening walks.",
            },
        )
        cls.client.post("/api/seed-demo")


if __name__ == "__main__":
    unittest.main()
