"""LifeSync Flask Application — Understand Your Body Through Your Lifestyle."""

import os
from datetime import datetime
from flask import Flask, jsonify, render_template, request

from analyzer import analyze_entry, build_weekly_report
from database import (
    get_all_entries,
    get_entry_by_date,
    get_profile,
    init_db,
    save_profile,
    seed_demo_entries,
    upsert_entry,
)

app = Flask(__name__)
init_db()


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/state", methods=["GET"])
def api_state():
    profile = get_profile()
    entries = get_all_entries()
    latest_analysis = analyze_entry(entries[-1], profile) if entries else None
    weekly_report = build_weekly_report(entries, profile)
    return jsonify({
        "profile": profile,
        "entries": entries,
        "latest_analysis": latest_analysis,
        "weekly_report": weekly_report,
    })


@app.route("/api/profile", methods=["POST"])
def api_save_profile():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    if len(name) < 2 or len(name) > 60:
        return jsonify({"error": "Name must be between 2 and 60 characters."}), 400

    try:
        age = int(data.get("age", 0))
        sleep_target = float(data.get("sleep_target", 8.0))
        water_target = float(data.get("water_target", 2.5))
    except (TypeError, ValueError):
        return jsonify({"error": "Age and target fields must be numeric."}), 400

    if not (13 <= age <= 110):
        return jsonify({"error": "Age must be between 13 and 110."}), 400
    if not (5.0 <= sleep_target <= 12.0):
        return jsonify({"error": "Sleep target must be between 5 and 12 hours."}), 400
    if not (1.0 <= water_target <= 6.0):
        return jsonify({"error": "Water target must be between 1 and 6 liters."}), 400

    saved = save_profile({
        "name": name,
        "age": age,
        "routine_type": str(data.get("routine_type") or "Student")[:50],
        "wellness_focus": str(data.get("wellness_focus") or "Better Sleep & Recovery")[:60],
        "sleep_target": sleep_target,
        "water_target": water_target,
        "lifestyle_notes": str(data.get("lifestyle_notes", "")).strip()[:300],
    })
    return jsonify({"profile": saved})


@app.route("/api/entries", methods=["POST"])
def api_upsert_entry():
    data = request.get_json(silent=True) or {}
    entry_date = str(data.get("entry_date", "")).strip()
    try:
        datetime.strptime(entry_date, "%Y-%m-%d")
    except ValueError:
        return jsonify({"error": "Invalid date format. Expected YYYY-MM-DD."}), 400

    try:
        sleep_hours = float(data.get("sleep_hours"))
        nutrition_score = int(data.get("nutrition_score"))
        water_liters = float(data.get("water_liters"))
        activity_minutes = int(data.get("activity_minutes"))
        screen_hours = float(data.get("screen_hours"))
        stress_level = int(data.get("stress_level"))
        focus_level = int(data.get("focus_level"))
    except (TypeError, ValueError):
        return jsonify({"error": "All lifestyle numeric fields must be valid numbers."}), 400

    if not (0 <= sleep_hours <= 16):
        return jsonify({"error": "Sleep hours must be between 0 and 16."}), 400
    if not (1 <= nutrition_score <= 10):
        return jsonify({"error": "Nutrition score must be between 1 and 10."}), 400
    if not (0 <= water_liters <= 8):
        return jsonify({"error": "Water intake must be between 0 and 8 liters."}), 400
    if not (0 <= activity_minutes <= 360):
        return jsonify({"error": "Activity minutes must be between 0 and 360."}), 400
    if not (0 <= screen_hours <= 18):
        return jsonify({"error": "Screen time must be between 0 and 18 hours."}), 400
    if not (1 <= stress_level <= 10):
        return jsonify({"error": "Stress level must be between 1 and 10."}), 400
    if not (1 <= focus_level <= 10):
        return jsonify({"error": "Mental focus must be between 1 and 10."}), 400

    saved = upsert_entry({
        "entry_date": entry_date,
        "sleep_hours": sleep_hours,
        "sleep_quality": str(data.get("sleep_quality") or "Moderate")[:30],
        "food_quality": str(data.get("food_quality") or "Mostly Balanced")[:50],
        "nutrition_score": nutrition_score,
        "water_liters": water_liters,
        "activity_minutes": activity_minutes,
        "activity_intensity": str(data.get("activity_intensity") or "Moderate")[:30],
        "screen_hours": screen_hours,
        "late_screen": bool(data.get("late_screen", False)),
        "stress_level": stress_level,
        "focus_level": focus_level,
        "notes": str(data.get("notes", "")).strip()[:300],
    })
    return jsonify({"entry": saved})


@app.route("/api/analysis/<entry_date>", methods=["GET"])
def api_analysis_by_date(entry_date: str):
    entry = get_entry_by_date(entry_date)
    if not entry:
        return jsonify({"error": "No entry found for that date."}), 404
    profile = get_profile()
    return jsonify(analyze_entry(entry, profile))


@app.route("/api/seed-demo", methods=["POST"])
def api_seed_demo():
    seed_demo_entries()
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    host = "0.0.0.0" if os.environ.get("PORT") else "127.0.0.1"
    app.run(host=host, port=port, debug=False)
