# LifeSync — Understand Your Body Through Your Lifestyle

> **"Every Action Writes a Story."**  
> Built for **BETATHON 2026**

LifeSync is a beginner-friendly, local-first full-stack web application that connects seven daily lifestyle habits—sleep, food & nutrition, physical activity, water intake, screen time, stress levels, and mental focus—to internal physiological processes and visible external outcomes.

## Technology Stack
- **Frontend:** HTML5, CSS3 (Light Teal/Green/Blue responsive design), Vanilla JavaScript, Zero-dependency Interactive SVG Charts & Interactive Human Body Map
- **Backend:** Python Flask
- **Database:** Local SQLite (`lifesync.db`)

## Features
- **Home Page:** Project introduction, tagline, live cause-and-effect preview, and quick navigation.
- **User Profile:** Stores Name, Age, Daily Routine, Wellness Focus, Sleep Target, and Water Target locally in SQLite.
- **Daily Lifestyle Tracker:** Validated form for logging 7 daily habits with live Harmony Score preview and editable history table.
- **Intelligent Body Analysis:** Explains cause-and-effect physiology (sleep recovery, nutrition, cardiovascular activity, hydration, stress response, and screen/circadian impact) plus cross-habit chains.
- **Smart Dashboard:** Real-time KPI summary, 7-day trend SVG chart, habit balance chart, focused system panels, and safe non-medical lifestyle suggestions.
- **Interactive Body Connection Visualization:** Clickable 7-factor pills and clickable SVG organ systems highlighting physiological pathways.
- **Weekly Report:** Compares daily patterns across the week, highlights positive momentum and attention areas, and explains findings in plain language.

## How to Run Locally (Windows PowerShell)

1. Navigate to the project folder:
   ```powershell
   cd "C:\Users\Thanusha Poojary\.gemini\antigravity\scratch\lifesync"
   ```
2. Activate the virtual environment (or create one):
   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```
3. Install Flask (if not already installed):
   ```powershell
   pip install -r requirements.txt
   ```
4. Start the server:
   ```powershell
   python app.py
   ```
5. Open your browser to:
   **http://127.0.0.1:5000**

## Educational & Privacy Notice
LifeSync provides educational lifestyle insights only. It does **not** perform medical diagnoses, detect diseases, or provide medical advice. All user data stays locally on your device in `lifesync.db`.
