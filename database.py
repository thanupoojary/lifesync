"""SQLite persistence and sample data seeding for LifeSync."""

from contextlib import closing
import os
import sqlite3
from datetime import date, timedelta
from typing import Any, Dict, List, Optional

from analyzer import compute_harmony_score

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lifesync.db")


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create tables if missing and seed realistic sample data on first run."""
    with closing(get_connection()) as conn:
        with conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS profiles (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    name TEXT NOT NULL,
                    age INTEGER NOT NULL,
                    routine_type TEXT NOT NULL,
                    wellness_focus TEXT NOT NULL,
                    sleep_target REAL NOT NULL DEFAULT 8.0,
                    water_target REAL NOT NULL DEFAULT 2.5,
                    lifestyle_notes TEXT DEFAULT '',
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS daily_entries (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    entry_date TEXT UNIQUE NOT NULL,
                    sleep_hours REAL NOT NULL,
                    sleep_quality TEXT NOT NULL,
                    food_quality TEXT NOT NULL,
                    nutrition_score INTEGER NOT NULL,
                    water_liters REAL NOT NULL,
                    activity_minutes INTEGER NOT NULL,
                    activity_intensity TEXT NOT NULL,
                    screen_hours REAL NOT NULL,
                    late_screen INTEGER NOT NULL DEFAULT 0,
                    stress_level INTEGER NOT NULL,
                    focus_level INTEGER NOT NULL,
                    notes TEXT DEFAULT '',
                    harmony_score INTEGER NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """
            )

            existing_profile = conn.execute("SELECT id FROM profiles WHERE id = 1").fetchone()
            if not existing_profile:
                conn.execute(
                    """
                    INSERT INTO profiles (id, name, age, routine_type, wellness_focus, sleep_target, water_target, lifestyle_notes)
                    VALUES (1, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        "Aarav Sharma",
                        21,
                        "Student",
                        "Better Sleep & Recovery",
                        8.0,
                        2.5,
                        "Engineering student balancing classes, coding practice, and evening walks."
                    ),
                )

            count = conn.execute("SELECT COUNT(*) AS cnt FROM daily_entries").fetchone()["cnt"]
            if count == 0:
                seed_demo_entries(conn)


def seed_demo_entries(conn: Optional[sqlite3.Connection] = None) -> None:
    """Populate 7 realistic days of lifestyle data ending today."""
    owns_conn = conn is None
    if owns_conn:
        conn = get_connection()

    assert conn is not None
    profile = dict(conn.execute("SELECT * FROM profiles WHERE id = 1").fetchone())

    today = date.today()
    # Realistic 7-day arc showing contrast between stressed late-night days and balanced recovery days
    demo_days = [
        (-6, 6.0, "Fragmented", "Irregular / Rushed", 5, 1.5, 15, "Light", 8.5, 1, 7, 5, "Late lab submission; skipped afternoon water."),
        (-5, 6.5, "Moderate", "Mostly Balanced", 6, 1.9, 25, "Moderate", 7.0, 1, 6, 6, "Slightly tired morning, walked between classes."),
        (-4, 7.5, "Restful", "Whole & Balanced", 8, 2.4, 40, "Moderate", 5.0, 0, 4, 8, "Good home meals and no screens before bed."),
        (-3, 5.5, "Fragmented", "Heavy Sugar / Ultra-Processed", 4, 1.3, 10, "Light", 9.0, 1, 8, 4, "Exam prep stress, sugary snacks, late scrolling."),
        (-2, 7.5, "Restful", "Mostly Balanced", 7, 2.3, 35, "Moderate", 5.5, 0, 5, 7, "Recovered well with early dinner and walk."),
        (-1, 8.0, "Restful", "Whole & Balanced", 9, 2.6, 50, "Vigorous", 4.0, 0, 3, 9, "Great sports session and steady hydration."),
        (0, 7.5, "Restful", "Whole & Balanced", 8, 2.5, 40, "Moderate", 4.5, 0, 4, 8, "Steady energy throughout lectures and project work."),
    ]

    conn.execute("DELETE FROM daily_entries")
    for offset, slp, slp_q, food_q, nut_s, wat, act_m, act_i, scr, late_s, str_l, foc_l, notes in demo_days:
        d_str = (today + timedelta(days=offset)).isoformat()
        row = {
            "entry_date": d_str,
            "sleep_hours": slp,
            "sleep_quality": slp_q,
            "food_quality": food_q,
            "nutrition_score": nut_s,
            "water_liters": wat,
            "activity_minutes": act_m,
            "activity_intensity": act_i,
            "screen_hours": scr,
            "late_screen": bool(late_s),
            "stress_level": str_l,
            "focus_level": foc_l,
            "notes": notes,
        }
        harmony = compute_harmony_score(row, profile)
        conn.execute(
            """
            INSERT INTO daily_entries (
                entry_date, sleep_hours, sleep_quality, food_quality, nutrition_score,
                water_liters, activity_minutes, activity_intensity, screen_hours,
                late_screen, stress_level, focus_level, notes, harmony_score
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                d_str, slp, slp_q, food_q, nut_s, wat, act_m, act_i, scr,
                late_s, str_l, foc_l, notes, harmony
            ),
        )

    if owns_conn:
        conn.commit()
        conn.close()


def get_profile() -> Dict[str, Any]:
    with closing(get_connection()) as conn:
        row = conn.execute("SELECT * FROM profiles WHERE id = 1").fetchone()
        return dict(row) if row else {}


def save_profile(data: Dict[str, Any]) -> Dict[str, Any]:
    with closing(get_connection()) as conn:
        with conn:
            conn.execute(
                """
                UPDATE profiles
                SET name = ?, age = ?, routine_type = ?, wellness_focus = ?,
                    sleep_target = ?, water_target = ?, lifestyle_notes = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = 1
                """,
                (
                    data["name"],
                    int(data["age"]),
                    data["routine_type"],
                    data["wellness_focus"],
                    float(data["sleep_target"]),
                    float(data["water_target"]),
                    data.get("lifestyle_notes", ""),
                ),
            )
            # Recompute harmony scores using updated targets
            profile = dict(conn.execute("SELECT * FROM profiles WHERE id = 1").fetchone())
            entries = conn.execute("SELECT * FROM daily_entries").fetchall()
            for e in entries:
                e_dict = dict(e)
                new_score = compute_harmony_score(e_dict, profile)
                conn.execute(
                    "UPDATE daily_entries SET harmony_score = ? WHERE id = ?",
                    (new_score, e_dict["id"]),
                )
        return profile


def get_all_entries() -> List[Dict[str, Any]]:
    with closing(get_connection()) as conn:
        rows = conn.execute("SELECT * FROM daily_entries ORDER BY entry_date ASC").fetchall()
        result = []
        for r in rows:
            d = dict(r)
            d["late_screen"] = bool(d["late_screen"])
            result.append(d)
        return result


def get_entry_by_date(entry_date: str) -> Optional[Dict[str, Any]]:
    with closing(get_connection()) as conn:
        row = conn.execute("SELECT * FROM daily_entries WHERE entry_date = ?", (entry_date,)).fetchone()
        if not row:
            return None
        d = dict(row)
        d["late_screen"] = bool(d["late_screen"])
        return d


def upsert_entry(data: Dict[str, Any]) -> Dict[str, Any]:
    profile = get_profile()
    harmony = compute_harmony_score(data, profile)
    with closing(get_connection()) as conn:
        with conn:
            conn.execute(
                """
                INSERT INTO daily_entries (
                    entry_date, sleep_hours, sleep_quality, food_quality, nutrition_score,
                    water_liters, activity_minutes, activity_intensity, screen_hours,
                    late_screen, stress_level, focus_level, notes, harmony_score
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(entry_date) DO UPDATE SET
                    sleep_hours = excluded.sleep_hours,
                    sleep_quality = excluded.sleep_quality,
                    food_quality = excluded.food_quality,
                    nutrition_score = excluded.nutrition_score,
                    water_liters = excluded.water_liters,
                    activity_minutes = excluded.activity_minutes,
                    activity_intensity = excluded.activity_intensity,
                    screen_hours = excluded.screen_hours,
                    late_screen = excluded.late_screen,
                    stress_level = excluded.stress_level,
                    focus_level = excluded.focus_level,
                    notes = excluded.notes,
                    harmony_score = excluded.harmony_score
                """,
                (
                    data["entry_date"],
                    float(data["sleep_hours"]),
                    data["sleep_quality"],
                    data["food_quality"],
                    int(data["nutrition_score"]),
                    float(data["water_liters"]),
                    int(data["activity_minutes"]),
                    data["activity_intensity"],
                    float(data["screen_hours"]),
                    1 if data["late_screen"] else 0,
                    int(data["stress_level"]),
                    int(data["focus_level"]),
                    data.get("notes", ""),
                    harmony,
                ),
            )
    return get_entry_by_date(data["entry_date"]) or {}
