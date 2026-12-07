"""Intelligent lifestyle-to-physiology analysis engine for LifeSync.

Provides educational, non-medical cause-and-effect explanations connecting
daily lifestyle inputs to normal physiological processes and felt outcomes.
"""

from typing import Any, Dict, List


def compute_harmony_score(entry: Dict[str, Any], profile: Dict[str, Any]) -> int:
    """Compute a 0-100 overall lifestyle balance score from 7 daily habits."""
    sleep_target = float(profile.get("sleep_target") or 8.0)
    water_target = float(profile.get("water_target") or 2.5)

    sleep_h = float(entry["sleep_hours"])
    nutrition_s = float(entry["nutrition_score"])
    water_l = float(entry["water_liters"])
    activity_m = float(entry["activity_minutes"])
    screen_h = float(entry["screen_hours"])
    late_screen = bool(entry["late_screen"])
    stress = float(entry["stress_level"])
    focus = float(entry["focus_level"])

    sleep_score = max(0.0, 100.0 - abs(sleep_h - sleep_target) * 14.0)
    if entry.get("sleep_quality") == "Restful":
        sleep_score = min(100.0, sleep_score + 6.0)
    elif entry.get("sleep_quality") == "Fragmented":
        sleep_score = max(0.0, sleep_score - 10.0)

    nutrition_score = nutrition_s * 10.0
    water_score = min(100.0, (water_l / max(water_target, 1.0)) * 100.0)
    activity_score = min(100.0, (activity_m / 45.0) * 100.0)
    screen_score = max(10.0, 100.0 - max(0.0, screen_h - 3.0) * 10.0 - (12.0 if late_screen else 0.0))
    stress_score = (11.0 - stress) * 10.0
    focus_score = focus * 10.0

    weighted = (
        sleep_score * 0.20
        + nutrition_score * 0.15
        + water_score * 0.12
        + activity_score * 0.15
        + screen_score * 0.13
        + stress_score * 0.13
        + focus_score * 0.12
    )
    return int(round(max(0.0, min(100.0, weighted))))


def _harmony_label(score: int) -> str:
    if score >= 82:
        return "Strong Body-Mind Synergy"
    if score >= 68:
        return "Balanced with Minor Friction"
    if score >= 52:
        return "Moderate Lifestyle Strain"
    return "High Recovery Needed"


def analyze_entry(entry: Dict[str, Any], profile: Dict[str, Any]) -> Dict[str, Any]:
    """Generate full cause-and-effect physiological analysis for a daily log."""
    score = int(entry.get("harmony_score") or compute_harmony_score(entry, profile))
    label = _harmony_label(score)

    sleep_h = float(entry["sleep_hours"])
    sleep_q = entry.get("sleep_quality", "Moderate")
    sleep_target = float(profile.get("sleep_target") or 8.0)

    food_q = entry.get("food_quality", "Mostly Balanced")
    nutrition_s = int(entry["nutrition_score"])

    water_l = float(entry["water_liters"])
    water_target = float(profile.get("water_target") or 2.5)

    act_m = int(entry["activity_minutes"])
    act_int = entry.get("activity_intensity", "Moderate")

    screen_h = float(entry["screen_hours"])
    late_screen = bool(entry["late_screen"])
    stress = int(entry["stress_level"])
    focus = int(entry["focus_level"])

    # 1. Sleep -> Body Recovery
    if sleep_h >= sleep_target - 0.5 and sleep_q != "Fragmented":
        sleep_status, sleep_badge = "Restorative", "badge-green"
        sleep_proc = (
            f"Logging {sleep_h} hours of {sleep_q.lower()} sleep gives your brain enough deep-sleep and REM cycles "
            "to run glymphatic waste clearance, consolidate learning, and release tissue-repair signals."
        )
        sleep_ext = "Externally, sufficient recovery supports calmer emotions, brighter eyes, and steadier morning energy."
        sleep_takeaway = "Your sleep duration closely matches your personal recovery target."
    elif sleep_h >= 6.0:
        sleep_status, sleep_badge = "Mild Deficit", "badge-teal"
        sleep_proc = (
            f"At {sleep_h} hours ({sleep_q.lower()}), your body completes basic maintenance, though late-stage REM "
            "and deep muscle repair cycles may be slightly shortened compared to your "
            f"{sleep_target}h target."
        )
        sleep_ext = "You may notice heavier reliance on caffeine or a mild afternoon dip in mental stamina."
        sleep_takeaway = "Adding 30–45 minutes of earlier wind-down time can deepen overnight recovery."
    else:
        sleep_status, sleep_badge = "Recovery Debt", "badge-amber"
        sleep_proc = (
            f"Only {sleep_h} hours of sleep limits full cellular repair, reduces overnight glucose sensitivity, "
            "and leaves stress-response pathways more reactive the next day."
        )
        sleep_ext = "This commonly shows up as brain fog, heavier eyelids, slower reaction speed, and sugar cravings."
        sleep_takeaway = "Prioritize an earlier lights-out tonight so your nervous system can catch up."

    # 2. Nutrition -> Body Functions
    if nutrition_s >= 8:
        nut_status, nut_badge = "Nourishing", "badge-green"
        nut_proc = (
            f"A '{food_q}' pattern ({nutrition_s}/10) delivers steady glucose, fiber, amino acids, and micronutrients "
            "that support gut microbiota balance, cellular energy (ATP), and neurotransmitter synthesis."
        )
        nut_ext = "Externally, balanced fueling translates into smoother energy curves without sharp post-meal crashes."
        nut_takeaway = "Keep pairing complex carbs, protein, and colorful produce across meals."
    elif nutrition_s >= 5:
        nut_status, nut_badge = "Moderate Fuel", "badge-teal"
        nut_proc = (
            f"With '{food_q}' ({nutrition_s}/10), basic energy needs are met, though irregular timing or refined snacks "
            "can cause gentle blood-sugar swings and uneven gut comfort."
        )
        nut_ext = "Noticeable signs may include mid-afternoon sluggishness or craving quick sweet snacks."
        nut_takeaway = "Adding one protein- and fiber-rich whole food snack stabilizes afternoon focus."
    else:
        nut_status, nut_badge = "Needs Balance", "badge-amber"
        nut_proc = (
            f"A '{food_q}' day ({nutrition_s}/10) spikes blood glucose rapidly and offers fewer vitamins, minerals, "
            "and fiber for steady mitochondrial energy and gut-brain signaling."
        )
        nut_ext = "Often felt as sudden energy crashes, bloating, or restless concentration within 1–2 hours of eating."
        nut_takeaway = "Include water, vegetables, or nuts alongside your next meal to slow glucose spikes."

    # 3. Physical Activity -> Cardiovascular System
    if act_m >= 35:
        act_status, act_badge = "Active Flow", "badge-green"
        act_proc = (
            f"{act_m} minutes of {act_int.lower()} movement stimulates heart stroke volume, widens blood vessels "
            "(nitric-oxide circulation), and boosts oxygen delivery to muscles and brain tissue."
        )
        act_ext = "Externally, regular circulation leaves your body warmer, posture looser, and sleep drive stronger at night."
        act_takeaway = "Great cardiovascular stimulus — remember to pair movement with hydration."
    elif act_m >= 15:
        act_status, act_badge = "Light Stimulus", "badge-teal"
        act_proc = (
            f"{act_m} minutes of {act_int.lower()} activity gently activates venous blood return and joint lubrication, "
            "though longer aerobic intervals provide deeper cardiovascular conditioning."
        )
        act_ext = "Helps break up sitting stiffness and refreshes attention between study or work blocks."
        act_takeaway = "Even a 15-minute brisk walk later in the day elevates cardiovascular circulation."
    else:
        act_status, act_badge = "Mostly Sedentary", "badge-amber"
        act_proc = (
            f"With {act_m} active minutes, skeletal muscle pumping stays low, slowing peripheral blood circulation "
            "and leaving stress hormones unbuffered by movement."
        )
        act_ext = "Prolonged sitting often feels like stiff shoulders, cold hands/feet, or stagnant afternoon energy."
        act_takeaway = "Try a 10-minute walk or mobility stretch every few hours to re-engage circulation."

    # 4. Hydration -> Normal Body Functions
    if water_l >= water_target - 0.2:
        hyd_status, hyd_badge = "Well Hydrated", "badge-green"
        hyd_proc = (
            f"Consuming {water_l} L maintains healthy blood plasma volume, eases heart workload, supports kidney filtration, "
            "and keeps electrolytes balanced for smooth nerve signaling."
        )
        hyd_ext = "Supports clear thinking, healthy skin turgor, and steady body temperature regulation."
        hyd_takeaway = "Your fluid intake supports your daily target well."
    elif water_l >= 1.5:
        hyd_status, hyd_badge = "Slightly Low", "badge-teal"
        hyd_proc = (
            f"At {water_l} L (target {water_target} L), circulation and digestion keep running, though mild fluid "
            "shortfalls can slightly thicken plasma and reduce mental endurance."
        )
        hyd_ext = "Mild dehydration often mimics fatigue or makes focus feel harder than usual."
        hyd_takeaway = "Keep a refillable bottle nearby to add 2–3 extra glasses across the afternoon."
    else:
        hyd_status, hyd_badge = "Under-Hydrated", "badge-amber"
        hyd_proc = (
            f"Only {water_l} L reduces circulating plasma volume, meaning the heart works slightly harder per beat "
            "and nutrient transport plus digestive transit slow down."
        )
        hyd_ext = "Common outward clues include dry lips, tension headaches, dark urine, and afternoon drowsiness."
        hyd_takeaway = "Sip water steadily rather than all at once over the next few hours."

    # 5. Stress -> Autonomic & Physical Response
    if stress <= 4:
        str_status, str_badge = "Calm Balance", "badge-green"
        str_proc = (
            f"A stress level of {stress}/10 keeps your parasympathetic ('rest-and-digest') nervous system active, "
            "supporting steady heart rate variability, relaxed breathing, and smooth digestion."
        )
        str_ext = "Shows up as looser shoulders, composed speech, and better emotional flexibility."
        str_takeaway = "Your calm baseline allows recovery systems to operate smoothly."
    elif stress <= 6:
        str_status, str_badge = "Alert Load", "badge-teal"
        str_proc = (
            f"Stress at {stress}/10 reflects moderate sympathetic alertness — helpful for deadlines, "
            "but sustained cortisol release needs short recovery pauses to prevent buildup."
        )
        str_ext = "You may feel mentally switched-on with slight jaw or neck tightness by evening."
        str_takeaway = "Five minutes of slow breathing or stepping away from screens helps reset tension."
    else:
        str_status, str_badge = "High Strain", "badge-coral"
        str_proc = (
            f"High stress ({stress}/10) keeps adrenaline and cortisol elevated, raising heart rate, tensing skeletal muscles, "
            "and temporarily slowing digestive and deep-sleep pathways."
        )
        str_ext = "Often experienced as tight shoulders, shallow breathing, racing thoughts, or restlessness at night."
        str_takeaway = "Prioritize low-stimulation breaks, light movement, and slow exhalations tonight."

    # 6. Screen Time & Rest -> Sleep and Concentration
    if screen_h <= 5.0 and not late_screen:
        scr_status, scr_badge = "Healthy Boundaries", "badge-green"
        scr_proc = (
            f"Keeping screens at {screen_h} hours without late-night exposure protects eye blink rate, "
            "reduces dopamine overstimulation, and lets evening melatonin rise naturally."
        )
        scr_ext = f"Supports restful sleep onset and pairs with your {focus}/10 mental focus score."
        scr_takeaway = "Great screen hygiene — your eyes and circadian clock get real downtime."
    elif screen_h <= 7.5 and not late_screen:
        scr_status, scr_badge = "Moderate Load", "badge-teal"
        scr_proc = (
            f"{screen_h} hours of screens asks sustained work from focusing eye muscles and prefrontal attention circuits, "
            "though avoiding late-night screens still protects your sleep clock."
        )
        scr_ext = "Using the 20-20-20 visual break rule helps prevent tired eyes and afternoon mental drift."
        scr_takeaway = "Add short screen-free posture breaks every 45–60 minutes."
    else:
        scr_status, scr_badge = "Overstimulated", "badge-amber"
        late_msg = " including late-night screen exposure near bedtime" if late_screen else ""
        scr_proc = (
            f"{screen_h} hours of screen time{late_msg} strains eye focusing muscles, fragments attention spans, "
            "and signals daytime alertness to the pineal gland when your brain needs melatonin to wind down."
        )
        scr_ext = (
            f"This often manifests as dry/tired eyes, delayed sleepiness, and a lower daytime focus score (currently {focus}/10)."
        )
        scr_takeaway = "Aim for a 45-minute screen-free buffer before bed to restore sleep depth and morning clarity."

    # Cross-Habit Physiological Connections
    cross_connections: List[Dict[str, str]] = []
    if sleep_h < 6.5 and focus <= 6:
        cross_connections.append({
            "tone": "attention",
            "title": "Short Sleep → Lower Prefrontal Focus",
            "explanation": f"{sleep_h}h of sleep leaves neural cleanup incomplete, which directly explains why focus feels limited at {focus}/10."
        })
    if late_screen and (sleep_h < 7.5 or sleep_q == "Fragmented"):
        cross_connections.append({
            "tone": "attention",
            "title": "Late Screens → Delayed Sleep Recovery",
            "explanation": "Blue-light stimulation before bed suppresses natural melatonin release, shortening deep restorative sleep."
        })
    if water_l < 1.8 and (stress >= 6 or focus <= 6):
        cross_connections.append({
            "tone": "attention",
            "title": "Low Hydration + Stress → Mental Fatigue",
            "explanation": f"At {water_l}L water and {stress}/10 stress, reduced plasma volume compounds sympathetic fatigue and attention dips."
        })
    if act_m >= 30 and stress <= 5:
        cross_connections.append({
            "tone": "positive",
            "title": "Movement → Calmer Nervous System",
            "explanation": f"{act_m} minutes of physical activity helps metabolize stress chemistry and supports your {stress}/10 calm score."
        })
    if sleep_h >= 7.0 and nutrition_s >= 7 and focus >= 7:
        cross_connections.append({
            "tone": "positive",
            "title": "Rest + Whole Fuel → Sharp Concentration",
            "explanation": f"Combining {sleep_h}h sleep with {nutrition_s}/10 nutrition provides steady brain glucose and supports your {focus}/10 focus."
        })
    if not cross_connections:
        cross_connections.append({
            "tone": "positive",
            "title": "Integrated 7-Habit Snapshot",
            "explanation": "Your habits show mixed signals today—strengthening just one anchor habit (like sleep timing or hydration) lifts the rest."
        })

    # Personalized, Safe Lifestyle Suggestions
    suggestions: List[Dict[str, str]] = []
    if sleep_h < sleep_target - 0.5:
        suggestions.append({
            "title": "Protect a Consistent Wind-Down Window",
            "detail": f"Aim to start dimming lights 30–45 minutes earlier tonight to move closer to your {sleep_target}h sleep goal."
        })
    if water_l < water_target - 0.2:
        suggestions.append({
            "title": "Pair Water With Existing Routines",
            "detail": f"Drink one glass right after waking and one before each meal to bridge the gap toward {water_target} L."
        })
    if act_m < 30:
        suggestions.append({
            "title": "Add a Low-Friction Movement Block",
            "detail": "Try a 15–20 minute brisk walk or light stretching session to boost circulation and clear mental tension."
        })
    if screen_h > 6.5 or late_screen:
        suggestions.append({
            "title": "Use the 20-20-20 Eye Rule & Bedtime Buffer",
            "detail": "Look 20 feet away for 20 seconds every 20 minutes, and keep phones away for the final 45 minutes before sleep."
        })
    if stress >= 7:
        suggestions.append({
            "title": "Downshift Your Nervous System",
            "detail": "Practice 5 minutes of slow nasal breathing (4-second inhale, 6-second exhale) or take a quiet walk outdoors."
        })
    if nutrition_s < 7:
        suggestions.append({
            "title": "Stabilize Energy With Whole Foods",
            "detail": "Include a source of protein and fiber (fruit, nuts, yogurt, or vegetables) at your next meal for steadier glucose."
        })
    if not suggestions:
        suggestions.append({
            "title": "Maintain Your Steady Rhythm",
            "detail": "Your current sleep, hydration, movement, and nutrition habits are working in harmony. Keep tracking consistently!"
        })

    headline = (
        f"Your lifestyle wrote a {label.lower()} story on {entry['entry_date']}."
    )
    story_summary = (
        f"With {sleep_h}h sleep, {water_l}L water, {act_m} min activity, {screen_h}h screens, "
        f"and {stress}/10 stress, your systems produced a {focus}/10 mental focus score and {score}/100 overall harmony."
    )

    return {
        "entry_date": entry["entry_date"],
        "harmony_score": score,
        "harmony_label": label,
        "headline": headline,
        "story_summary": story_summary,
        "cross_connections": cross_connections,
        "suggestions": suggestions,
        "domain_cards": [
            {
                "key": "sleep",
                "icon": "🌙",
                "title": "Sleep & Body Recovery",
                "metric": f"{sleep_h} hrs",
                "status": sleep_status,
                "status_badge": sleep_badge,
                "internal_process": sleep_proc,
                "external_effect": sleep_ext,
                "takeaway": sleep_takeaway,
            },
            {
                "key": "nutrition",
                "icon": "🥗",
                "title": "Nutrition & Body Functions",
                "metric": f"{nutrition_s}/10",
                "status": nut_status,
                "status_badge": nut_badge,
                "internal_process": nut_proc,
                "external_effect": nut_ext,
                "takeaway": nut_takeaway,
            },
            {
                "key": "activity",
                "icon": "🏃",
                "title": "Activity & Cardiovascular System",
                "metric": f"{act_m} min",
                "status": act_status,
                "status_badge": act_badge,
                "internal_process": act_proc,
                "external_effect": act_ext,
                "takeaway": act_takeaway,
            },
            {
                "key": "hydration",
                "icon": "💧",
                "title": "Hydration & Normal Functions",
                "metric": f"{water_l} L",
                "status": hyd_status,
                "status_badge": hyd_badge,
                "internal_process": hyd_proc,
                "external_effect": hyd_ext,
                "takeaway": hyd_takeaway,
            },
            {
                "key": "stress",
                "icon": "⚡",
                "title": "Stress & Nervous System",
                "metric": f"{stress}/10",
                "status": str_status,
                "status_badge": str_badge,
                "internal_process": str_proc,
                "external_effect": str_ext,
                "takeaway": str_takeaway,
            },
            {
                "key": "screen",
                "icon": "📱",
                "title": "Screen Time, Rest & Focus",
                "metric": f"{screen_h} hrs",
                "status": scr_status,
                "status_badge": scr_badge,
                "internal_process": scr_proc,
                "external_effect": scr_ext,
                "takeaway": scr_takeaway,
            },
        ],
    }


def build_weekly_report(entries: List[Dict[str, Any]], profile: Dict[str, Any]) -> Dict[str, Any]:
    """Compare up to the last 7 logged days and summarize positive shifts & attention areas."""
    window = entries[-7:] if entries else []
    n = len(window)
    if n == 0:
        return {
            "days_count": 0,
            "window_entries": [],
            "averages": {},
            "positives": [],
            "attention_areas": [],
            "explanations": [],
        }

    def avg(field: str, digits: int = 1) -> float:
        return round(sum(float(e[field]) for e in window) / n, digits)

    averages = {
        "harmony_score": round(sum(int(e["harmony_score"]) for e in window) / n),
        "sleep_hours": avg("sleep_hours"),
        "nutrition_score": avg("nutrition_score"),
        "water_liters": avg("water_liters"),
        "activity_minutes": round(sum(int(e["activity_minutes"]) for e in window) / n),
        "screen_hours": avg("screen_hours"),
        "stress_level": avg("stress_level"),
        "focus_level": avg("focus_level"),
    }

    sleep_target = float(profile.get("sleep_target") or 8.0)
    water_target = float(profile.get("water_target") or 2.5)

    positives: List[Dict[str, str]] = []
    attention: List[Dict[str, str]] = []
    explanations: List[Dict[str, str]] = []

    if n >= 2:
        first_half = window[: n // 2]
        second_half = window[n // 2 :]
        avg_h1 = sum(e["harmony_score"] for e in first_half) / len(first_half)
        avg_h2 = sum(e["harmony_score"] for e in second_half) / len(second_half)
        if avg_h2 >= avg_h1 + 3:
            positives.append({
                "title": "Upward Lifestyle Momentum",
                "detail": f"Your average Harmony Score improved from {avg_h1:.0f} earlier in the week to {avg_h2:.0f} in recent days."
            })
        elif avg_h1 >= avg_h2 + 5:
            attention.append({
                "title": "Recent Dip in Daily Balance",
                "detail": f"Harmony dipped from {avg_h1:.0f} earlier in the week to {avg_h2:.0f} recently — worth checking sleep or stress load."
            })

    if averages["sleep_hours"] >= sleep_target - 0.6:
        positives.append({
            "title": "Consistent Sleep Foundation",
            "detail": f"Averaging {averages['sleep_hours']}h per night keeps your brain and muscle recovery closely aligned with your {sleep_target}h target."
        })
    else:
        attention.append({
            "title": "Sleep Duration Below Target",
            "detail": f"Your weekly average is {averages['sleep_hours']}h vs your {sleep_target}h goal. Cumulative sleep debt lowers daytime focus."
        })

    if averages["water_liters"] >= water_target - 0.3:
        positives.append({
            "title": "Strong Hydration Consistency",
            "detail": f"Averaging {averages['water_liters']}L/day supports healthy blood plasma volume and steady mental alertness."
        })
    else:
        attention.append({
            "title": "Hydration Needs Gentle Boost",
            "detail": f"Averaging {averages['water_liters']}L/day vs {water_target}L goal. Adding 2 extra glasses daily supports energy and circulation."
        })

    if averages["activity_minutes"] >= 30:
        positives.append({
            "title": "Active Cardiovascular Routine",
            "detail": f"Averaging {averages['activity_minutes']} min/day of physical movement gives your heart and muscles healthy daily stimulus."
        })
    else:
        attention.append({
            "title": "Low Daily Movement Minutes",
            "detail": f"Averaging {averages['activity_minutes']} min/day. Short 15-minute walks can noticeably improve circulation and mood."
        })

    late_days = sum(1 for e in window if e["late_screen"])
    if averages["screen_hours"] > 6.5 or late_days >= 3:
        attention.append({
            "title": "Evening & Total Screen Load",
            "detail": f"Screens averaged {averages['screen_hours']}h/day with late-night use on {late_days} day(s), which can delay natural melatonin."
        })
    else:
        positives.append({
            "title": "Mindful Screen Boundaries",
            "detail": f"Keeping screens around {averages['screen_hours']}h/day helps protect visual comfort and sleep readiness."
        })

    if not positives:
        positives.append({
            "title": "Consistent Self-Awareness",
            "detail": f"Tracking {n} day(s) builds the awareness needed to notice how habits affect your energy and mood."
        })
    if not attention:
        attention.append({
            "title": "Keep Protecting Your Recovery Habits",
            "detail": "No major weekly strain detected — focus on keeping bedtime and hydration steady during busy days."
        })

    # Plain-language comparative explanations
    well_slept = [e for e in window if e["sleep_hours"] >= 7.0]
    short_slept = [e for e in window if e["sleep_hours"] < 7.0]
    if well_slept and short_slept:
        f_good = sum(e["focus_level"] for e in well_slept) / len(well_slept)
        f_short = sum(e["focus_level"] for e in short_slept) / len(short_slept)
        explanations.append({
            "title": "How Your Sleep Tracked With Focus",
            "detail": (
                f"On nights with 7+ hours of sleep, your average mental focus was {f_good:.1f}/10, "
                f"compared to {f_short:.1f}/10 after shorter nights."
            )
        })

    active_days = [e for e in window if e["activity_minutes"] >= 30]
    low_act_days = [e for e in window if e["activity_minutes"] < 30]
    if active_days and low_act_days:
        s_act = sum(e["stress_level"] for e in active_days) / len(active_days)
        s_low = sum(e["stress_level"] for e in low_act_days) / len(low_act_days)
        explanations.append({
            "title": "Movement & Stress Relief Connection",
            "detail": (
                f"On days with 30+ minutes of activity, your average stress was {s_act:.1f}/10 "
                f"versus {s_low:.1f}/10 on lighter-movement days."
            )
        })

    explanations.append({
        "title": "Weekly Takeaway in Simple Terms",
        "detail": (
            f"Across {n} logged day(s), your habits averaged a {averages['harmony_score']}/100 Harmony Score. "
            "Small, repeatable improvements in sleep timing, water intake, and evening screen rest create the fastest lift in next-day clarity."
        )
    })

    return {
        "days_count": n,
        "window_entries": window,
        "averages": averages,
        "positives": positives,
        "attention_areas": attention,
        "explanations": explanations,
    }
