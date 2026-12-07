/* =========================================================
   LifeSync Frontend Application Controller
   ========================================================= */

(function () {
  const state = {
    profile: null,
    entries: [],
    latestAnalysis: null,
    weeklyReport: null,
    selectedAnalysisDate: null,
    activeBodyFactor: "sleep",
    activeBodySystem: null
  };

  // Interactive Body Map Knowledge Base (connects 7 factors <-> 5 SVG systems)
  const BODY_FACTORS = [
    {
      id: "sleep",
      label: "Sleep Patterns",
      icon: "🌙",
      systems: ["nervous", "muscular", "circadian"],
      systemNames: ["Brain & Nervous System", "Muscles & Cellular Repair", "Eyes & Circadian Clock"],
      internalProcess:
        "During deep and REM sleep cycles, the brain activates glymphatic waste clearance, consolidates neural memories, and triggers growth-hormone pulses that repair muscle fibers and restore energy reserves.",
      externalEffect:
        "Adequate restful sleep shows up externally as steadier mood, sharper attention, refreshed eyes, balanced appetite cues, and physical readiness.",
      metricLabel: "Latest Sleep Logged",
      getMetric: (entry) => (entry ? `${entry.sleep_hours} hrs (${entry.sleep_quality})` : "Not logged yet")
    },
    {
      id: "nutrition",
      label: "Food & Nutrition",
      icon: "🥗",
      systems: ["digestive", "nervous", "muscular"],
      systemNames: ["Digestive & Metabolic System", "Brain & Nervous System", "Muscles & Tissue"],
      internalProcess:
        "Whole foods supply steady glucose, amino acids, healthy fats, and micronutrients. The gut microbiome converts fiber and nutrients into signaling molecules that support neurotransmitter balance and cellular repair.",
      externalEffect:
        "Balanced meals prevent sharp afternoon energy crashes, reduce cravings, support digestive comfort, and sustain physical stamina.",
      metricLabel: "Latest Nutrition Pattern",
      getMetric: (entry) => (entry ? `${entry.food_quality} (${entry.nutrition_score}/10)` : "Not logged yet")
    },
    {
      id: "activity",
      label: "Physical Activity",
      icon: "🏃",
      systems: ["cardiovascular", "muscular", "nervous"],
      systemNames: ["Heart & Blood Vessels", "Muscles & Bones", "Brain & Mood"],
      internalProcess:
        "Movement raises heart rate and stroke volume, dilates blood vessels to deliver oxygen-rich blood to working tissues, improves insulin sensitivity, and releases endorphins and BDNF.",
      externalEffect:
        "Regular physical activity leads to better stamina, looser posture, warmer circulation, deeper sleep drive at night, and lower perceived tension.",
      metricLabel: "Latest Activity",
      getMetric: (entry) => (entry ? `${entry.activity_minutes} min (${entry.activity_intensity})` : "Not logged yet")
    },
    {
      id: "water",
      label: "Water Intake",
      icon: "💧",
      systems: ["cardiovascular", "digestive", "nervous", "muscular"],
      systemNames: ["Heart & Circulation", "Digestive Tract", "Brain Hydration", "Muscle Electrolytes"],
      internalProcess:
        "Water maintains blood plasma volume so the heart pumps efficiently without extra strain, carries nutrients across cell membranes, cushions joints, and supports temperature regulation.",
      externalEffect:
        "Good hydration helps avoid midday headaches, sluggishness, dry mouth, and concentration dips.",
      metricLabel: "Latest Water Intake",
      getMetric: (entry) => (entry ? `${entry.water_liters} L` : "Not logged yet")
    },
    {
      id: "screen",
      label: "Screen Time",
      icon: "📱",
      systems: ["circadian", "nervous"],
      systemNames: ["Eyes & Circadian Rhythm", "Brain & Attention"],
      internalProcess:
        "Prolonged close-up screen exposure strains ciliary eye muscles and reduces blink rate. Bright blue-spectrum light in the evening delays pineal melatonin release and keeps the brain in alert mode.",
      externalEffect:
        "Heavy or late-night screen use can cause tired eyes, neck stiffness, delayed sleep onset, and scattered attention the next morning.",
      metricLabel: "Latest Screen Exposure",
      getMetric: (entry) =>
        entry ? `${entry.screen_hours} hrs${entry.late_screen ? " (Late night)" : ""}` : "Not logged yet"
    },
    {
      id: "stress",
      label: "Stress Levels",
      icon: "⚡",
      systems: ["nervous", "cardiovascular", "digestive", "muscular"],
      systemNames: ["Autonomic Nervous System", "Heart & Vessels", "Digestive System", "Shoulders & Muscles"],
      internalProcess:
        "Elevated stress activates the sympathetic fight-or-flight response, raising adrenaline and cortisol, accelerating heart rate, tightening skeletal muscles, and slowing non-urgent digestion.",
      externalEffect:
        "Ongoing stress often shows up as tight shoulders, shallow breathing, restless sleep, stomach discomfort, or irritability.",
      metricLabel: "Latest Stress Level",
      getMetric: (entry) => (entry ? `${entry.stress_level} / 10` : "Not logged yet")
    },
    {
      id: "focus",
      label: "Mental Focus",
      icon: "🎯",
      systems: ["nervous", "circadian"],
      systemNames: ["Prefrontal Brain Network", "Circadian Alertness"],
      internalProcess:
        "Sustained mental focus relies on well-rested prefrontal cortex circuits, steady brain glucose, adequate hydration, and low cortisol interference.",
      externalEffect:
        "Strong focus feels like effortless task flow, calm decision-making, and less mental fatigue by evening.",
      metricLabel: "Latest Focus Score",
      getMetric: (entry) => (entry ? `${entry.focus_level} / 10` : "Not logged yet")
    }
  ];

  const SYSTEM_INFO = {
    nervous: {
      title: "Brain & Nervous System",
      habits: ["Sleep Patterns", "Stress Levels", "Mental Focus", "Screen Time", "Water Intake"],
      summary:
        "Your central command hub. Sleep clears metabolic waste and consolidates learning, hydration keeps neural signaling smooth, and stress hormones directly alter attention and calm."
    },
    cardiovascular: {
      title: "Cardiovascular System (Heart & Vessels)",
      habits: ["Physical Activity", "Water Intake", "Stress Levels"],
      summary:
        "Delivers oxygen and nutrients across every cell. Regular movement strengthens stroke volume and vessel flexibility, while hydration preserves blood volume and calm breathing eases heart workload."
    },
    digestive: {
      title: "Digestive & Metabolic System",
      habits: ["Food & Nutrition", "Water Intake", "Stress Levels"],
      summary:
        "Breaks down meals into usable energy and building blocks. Whole foods and water keep digestion smooth, whereas high stress diverts blood flow away from the gut."
    },
    muscular: {
      title: "Muscular & Cellular Recovery System",
      habits: ["Sleep Patterns", "Physical Activity", "Food & Nutrition", "Stress Levels"],
      summary:
        "Movement challenges muscle fibers and improves posture; protein-rich nutrition and deep sleep rebuild tissues, while chronic stress creates neck and shoulder tension."
    },
    circadian: {
      title: "Eyes & Circadian Rhythm",
      habits: ["Screen Time", "Sleep Patterns", "Mental Focus"],
      summary:
        "Light signals entering the eyes anchor your internal body clock. Minimizing late-night screens allows natural melatonin rise and deeper overnight restoration."
    }
  };

  // ---------- Utilities ----------
  function showToast(message, type = "success") {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function apiRequest(url, options = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...options
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Request failed");
    }
    return data;
  }

  function navigateTo(sectionId) {
    document.querySelectorAll(".page-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `section-${sectionId}`);
    });
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.section === sectionId);
    });
    document.getElementById("navLinks").classList.remove("open");
    document.getElementById("navToggle").setAttribute("aria-expanded", "false");
    window.scrollTo({ top: 0, behavior: "smooth" });

    // Ensure charts re-render when entering visual tabs
    if (sectionId === "dashboard") renderDashboard();
    if (sectionId === "weekly-report") renderWeeklyReport();
    if (sectionId === "body-map") renderBodyMap();
    if (sectionId === "analysis") renderAnalysisSection();
  }

  // ---------- Load Initial App State ----------
  async function loadAppState(preferredDate = null) {
    try {
      const data = await apiRequest("/api/state");
      state.profile = data.profile;
      state.entries = data.entries || [];
      state.latestAnalysis = data.latest_analysis;
      state.weeklyReport = data.weekly_report;

      if (preferredDate && state.entries.some((e) => e.entry_date === preferredDate)) {
        state.selectedAnalysisDate = preferredDate;
      } else if (state.entries.length > 0) {
        state.selectedAnalysisDate = state.entries[state.entries.length - 1].entry_date;
      } else {
        state.selectedAnalysisDate = null;
      }

      renderProfileUI();
      renderTrackerHistory();
      populateAnalysisDateDropdown();
      await renderAnalysisSection();
      renderDashboard();
      renderBodyMap();
      renderWeeklyReport();
    } catch (err) {
      showToast(err.message || "Could not load application state", "error");
    }
  }

  // ---------- Profile UI & Form ----------
  function renderProfileUI() {
    const p = state.profile;
    if (!p) return;

    const initial = (p.name || "L").trim().charAt(0).toUpperCase();
    document.getElementById("navAvatar").textContent = initial;
    document.getElementById("navUserName").textContent = p.name;

    document.getElementById("previewAvatar").textContent = initial;
    document.getElementById("previewName").textContent = p.name;
    document.getElementById("previewSubtitle").textContent = `${p.age} yrs · ${p.routine_type}`;
    document.getElementById("previewFocus").textContent = p.wellness_focus;
    document.getElementById("previewSleepGoal").textContent = `${p.sleep_target} hrs / night`;
    document.getElementById("previewWaterGoal").textContent = `${p.water_target} L / day`;
    document.getElementById("previewLogCount").textContent = `${state.entries.length} days`;

    document.getElementById("profileName").value = p.name || "";
    document.getElementById("profileAge").value = p.age || "";
    document.getElementById("profileRoutine").value = p.routine_type || "Student";
    document.getElementById("profileGoalFocus").value = p.wellness_focus || "Better Sleep & Recovery";
    document.getElementById("profileSleepTarget").value = p.sleep_target || 8;
    document.getElementById("profileWaterTarget").value = p.water_target || 2.5;
    document.getElementById("profileBio").value = p.lifestyle_notes || "";
  }

  function clearErrors(ids) {
    ids.forEach((id) => {
      const input = document.getElementById(id);
      const err = document.getElementById(`err-${id}`);
      if (input) input.classList.remove("input-invalid");
      if (err) err.textContent = "";
    });
  }

  function setFieldError(id, msg) {
    const input = document.getElementById(id);
    const err = document.getElementById(`err-${id}`);
    if (input) input.classList.add("input-invalid");
    if (err) err.textContent = msg;
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    const fields = ["profileName", "profileAge", "profileRoutine", "profileSleepTarget", "profileWaterTarget"];
    clearErrors(fields);

    const name = document.getElementById("profileName").value.trim();
    const age = Number(document.getElementById("profileAge").value);
    const routine_type = document.getElementById("profileRoutine").value;
    const wellness_focus = document.getElementById("profileGoalFocus").value;
    const sleep_target = Number(document.getElementById("profileSleepTarget").value);
    const water_target = Number(document.getElementById("profileWaterTarget").value);
    const lifestyle_notes = document.getElementById("profileBio").value.trim();

    let valid = true;
    if (name.length < 2) {
      setFieldError("profileName", "Please enter your name (at least 2 characters).");
      valid = false;
    }
    if (!Number.isFinite(age) || age < 13 || age > 110) {
      setFieldError("profileAge", "Please enter a valid age between 13 and 110.");
      valid = false;
    }
    if (!Number.isFinite(sleep_target) || sleep_target < 5 || sleep_target > 12) {
      setFieldError("profileSleepTarget", "Target sleep should be between 5 and 12 hours.");
      valid = false;
    }
    if (!Number.isFinite(water_target) || water_target < 1 || water_target > 6) {
      setFieldError("profileWaterTarget", "Target water intake should be between 1 and 6 liters.");
      valid = false;
    }
    if (!valid) return;

    try {
      await apiRequest("/api/profile", {
        method: "POST",
        body: JSON.stringify({
          name,
          age,
          routine_type,
          wellness_focus,
          sleep_target,
          water_target,
          lifestyle_notes
        })
      });
      document.getElementById("profileSavedBadge").textContent = "Saved";
      showToast("Profile updated and saved locally!");
      await loadAppState(state.selectedAnalysisDate);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  // ---------- Daily Tracker Sync, Validation & Submission ----------
  function computeLiveHarmonyEstimate() {
    const sleep = Number(document.getElementById("sleepHours").value) || 0;
    const nutrition = Number(document.getElementById("nutritionScore").value) || 1;
    const water = Number(document.getElementById("waterLiters").value) || 0;
    const activity = Number(document.getElementById("activityMinutes").value) || 0;
    const screen = Number(document.getElementById("screenHours").value) || 0;
    const lateScreen = document.getElementById("lateScreen").checked;
    const stress = Number(document.getElementById("stressLevel").value) || 5;
    const focus = Number(document.getElementById("focusLevel").value) || 5;

    const sleepScore = Math.max(0, 100 - Math.abs(sleep - 8) * 14);
    const nutritionScore = nutrition * 10;
    const waterScore = Math.min(100, (water / 2.5) * 100);
    const activityScore = Math.min(100, (activity / 45) * 100);
    const screenScore = Math.max(10, 100 - Math.max(0, screen - 3) * 10 - (lateScreen ? 12 : 0));
    const stressScore = (11 - stress) * 10;
    const focusScore = focus * 10;

    const total = Math.round(
      sleepScore * 0.2 +
        nutritionScore * 0.15 +
        waterScore * 0.12 +
        activityScore * 0.15 +
        screenScore * 0.13 +
        stressScore * 0.13 +
        focusScore * 0.12
    );
    document.getElementById("liveHarmonyEstimate").textContent = `${Math.max(0, Math.min(100, total))} / 100`;
  }

  function updateTrackerBadges() {
    const sleep = Number(document.getElementById("sleepHours").value || 0);
    const nutrition = Number(document.getElementById("nutritionScore").value || 7);
    const water = Number(document.getElementById("waterLiters").value || 0);
    const activity = Number(document.getElementById("activityMinutes").value || 0);
    const screen = Number(document.getElementById("screenHours").value || 0);
    const stress = Number(document.getElementById("stressLevel").value || 5);
    const focus = Number(document.getElementById("focusLevel").value || 5);

    document.getElementById("val-sleep").textContent = `${sleep} hrs`;
    document.getElementById("val-food").textContent = `${nutrition}/10`;
    document.getElementById("val-water").textContent = `${water.toFixed(1)} L`;
    document.getElementById("waterGlassHint").textContent = `≈ ${Math.round(water * 4)} standard glasses (250 ml each)`;
    document.getElementById("val-activity").textContent = `${activity} min`;
    document.getElementById("val-screen").textContent = `${screen} hrs`;
    document.getElementById("val-stress").textContent = `${stress} / 10`;
    document.getElementById("val-focus").textContent = `${focus} / 10`;

    document.getElementById("stressAnchorHint").textContent =
      stress <= 3 ? "Calm & relaxed baseline" : stress <= 6 ? "Manageable daily alertness" : "High tension — recovery needed";
    document.getElementById("focusAnchorHint").textContent =
      focus >= 8 ? "Sharp, sustained concentration" : focus >= 5 ? "Moderate attention" : "Mental fatigue or distraction";

    computeLiveHarmonyEstimate();
  }

  function bindRangePair(rangeId, inputId) {
    const rangeEl = document.getElementById(rangeId);
    const inputEl = document.getElementById(inputId);
    rangeEl.addEventListener("input", () => {
      inputEl.value = rangeEl.value;
      updateTrackerBadges();
    });
    inputEl.addEventListener("input", () => {
      const val = Number(inputEl.value);
      if (Number.isFinite(val)) {
        rangeEl.value = Math.min(Number(rangeEl.max), Math.max(Number(rangeEl.min), val));
      }
      updateTrackerBadges();
    });
  }

  function loadEntryIntoTracker(entry) {
    document.getElementById("entryDate").value = entry.entry_date;
    document.getElementById("sleepHours").value = entry.sleep_hours;
    document.getElementById("sleepHoursRange").value = Math.min(14, entry.sleep_hours);
    document.getElementById("sleepQuality").value = entry.sleep_quality;
    document.getElementById("foodQuality").value = entry.food_quality;
    document.getElementById("nutritionScore").value = entry.nutrition_score;
    document.getElementById("nutritionScoreRange").value = entry.nutrition_score;
    document.getElementById("waterLiters").value = entry.water_liters;
    document.getElementById("waterLitersRange").value = Math.min(6, entry.water_liters);
    document.getElementById("activityMinutes").value = entry.activity_minutes;
    document.getElementById("activityMinutesRange").value = Math.min(180, entry.activity_minutes);
    document.getElementById("activityIntensity").value = entry.activity_intensity;
    document.getElementById("screenHours").value = entry.screen_hours;
    document.getElementById("screenHoursRange").value = Math.min(16, entry.screen_hours);
    document.getElementById("lateScreen").checked = Boolean(entry.late_screen);
    document.getElementById("stressLevel").value = entry.stress_level;
    document.getElementById("stressLevelRange").value = entry.stress_level;
    document.getElementById("focusLevel").value = entry.focus_level;
    document.getElementById("focusLevelRange").value = entry.focus_level;
    document.getElementById("dailyNotes").value = entry.notes || "";
    updateTrackerBadges();
  }

  function setTodayDefaultDate() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    document.getElementById("entryDate").value = `${yyyy}-${mm}-${dd}`;
  }

  async function handleTrackerSubmit(e) {
    e.preventDefault();
    const fields = [
      "entryDate",
      "sleepHours",
      "foodQuality",
      "nutritionScore",
      "waterLiters",
      "activityMinutes",
      "screenHours",
      "stressLevel",
      "focusLevel"
    ];
    clearErrors(fields);

    const payload = {
      entry_date: document.getElementById("entryDate").value,
      sleep_hours: Number(document.getElementById("sleepHours").value),
      sleep_quality: document.getElementById("sleepQuality").value,
      food_quality: document.getElementById("foodQuality").value,
      nutrition_score: Number(document.getElementById("nutritionScore").value),
      water_liters: Number(document.getElementById("waterLiters").value),
      activity_minutes: Number(document.getElementById("activityMinutes").value),
      activity_intensity: document.getElementById("activityIntensity").value,
      screen_hours: Number(document.getElementById("screenHours").value),
      late_screen: document.getElementById("lateScreen").checked,
      stress_level: Number(document.getElementById("stressLevel").value),
      focus_level: Number(document.getElementById("focusLevel").value),
      notes: document.getElementById("dailyNotes").value.trim()
    };

    let valid = true;
    if (!payload.entry_date) {
      setFieldError("entryDate", "Please select a log date.");
      valid = false;
    }
    if (!Number.isFinite(payload.sleep_hours) || payload.sleep_hours < 0 || payload.sleep_hours > 16) {
      setFieldError("sleepHours", "Sleep must be between 0 and 16 hours.");
      valid = false;
    }
    if (!Number.isFinite(payload.nutrition_score) || payload.nutrition_score < 1 || payload.nutrition_score > 10) {
      setFieldError("nutritionScore", "Nutrition score must be from 1 to 10.");
      valid = false;
    }
    if (!Number.isFinite(payload.water_liters) || payload.water_liters < 0 || payload.water_liters > 8) {
      setFieldError("waterLiters", "Water intake must be between 0 and 8 liters.");
      valid = false;
    }
    if (!Number.isFinite(payload.activity_minutes) || payload.activity_minutes < 0 || payload.activity_minutes > 360) {
      setFieldError("activityMinutes", "Activity minutes must be between 0 and 360.");
      valid = false;
    }
    if (!Number.isFinite(payload.screen_hours) || payload.screen_hours < 0 || payload.screen_hours > 18) {
      setFieldError("screenHours", "Screen time must be between 0 and 18 hours.");
      valid = false;
    }
    if (!Number.isFinite(payload.stress_level) || payload.stress_level < 1 || payload.stress_level > 10) {
      setFieldError("stressLevel", "Stress level must be between 1 and 10.");
      valid = false;
    }
    if (!Number.isFinite(payload.focus_level) || payload.focus_level < 1 || payload.focus_level > 10) {
      setFieldError("focusLevel", "Mental focus must be between 1 and 10.");
      valid = false;
    }
    if (!valid) return;

    try {
      await apiRequest("/api/entries", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showToast(`Saved entry for ${payload.entry_date} & updated body analysis!`);
      await loadAppState(payload.entry_date);
      navigateTo("analysis");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  function renderTrackerHistory() {
    const tbody = document.getElementById("historyTableBody");
    if (!state.entries.length) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;color:#6b8496;">No days logged yet. Save your first entry above!</td></tr>`;
      return;
    }

    const desc = [...state.entries].reverse();
    tbody.innerHTML = desc
      .map(
        (e) => `
      <tr>
        <td><strong>${escapeHtml(e.entry_date)}</strong></td>
        <td>${e.sleep_hours}h</td>
        <td>${escapeHtml(e.food_quality)} (${e.nutrition_score}/10)</td>
        <td>${e.water_liters}L</td>
        <td>${e.activity_minutes}m</td>
        <td>${e.screen_hours}h${e.late_screen ? " 🌙" : ""}</td>
        <td>${e.stress_level}/10</td>
        <td>${e.focus_level}/10</td>
        <td><span class="badge ${e.harmony_score >= 75 ? "badge-green" : e.harmony_score >= 55 ? "badge-teal" : "badge-amber"}">${e.harmony_score}/100</span></td>
        <td>
          <button type="button" class="mini-btn" data-edit-date="${escapeHtml(e.entry_date)}">Edit</button>
          <button type="button" class="mini-btn" data-analyze-date="${escapeHtml(e.entry_date)}">Analyze</button>
        </td>
      </tr>`
      )
      .join("");

    tbody.querySelectorAll("[data-edit-date]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = state.entries.find((item) => item.entry_date === btn.dataset.editDate);
        if (found) {
          loadEntryIntoTracker(found);
          showToast(`Loaded ${found.entry_date} into tracker`);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    });

    tbody.querySelectorAll("[data-analyze-date]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedAnalysisDate = btn.dataset.analyzeDate;
        navigateTo("analysis");
      });
    });
  }

  // ---------- Intelligent Body Analysis ----------
  function populateAnalysisDateDropdown() {
    const select = document.getElementById("analysisDateSelect");
    if (!state.entries.length) {
      select.innerHTML = `<option value="">No logs yet</option>`;
      return;
    }
    const desc = [...state.entries].reverse();
    select.innerHTML = desc
      .map((e) => `<option value="${escapeHtml(e.entry_date)}">${escapeHtml(e.entry_date)} (Harmony ${e.harmony_score})</option>`)
      .join("");

    if (state.selectedAnalysisDate) {
      select.value = state.selectedAnalysisDate;
    }
  }

  async function renderAnalysisSection() {
    const select = document.getElementById("analysisDateSelect");
    const targetDate = state.selectedAnalysisDate || select.value;

    let analysis = state.latestAnalysis;
    if (targetDate) {
      try {
        analysis = await apiRequest(`/api/analysis/${encodeURIComponent(targetDate)}`);
      } catch (err) {
        analysis = state.latestAnalysis;
      }
    }

    if (!analysis) {
      document.getElementById("analysisHarmonyValue").textContent = "--";
      document.getElementById("analysisStoryHeadline").textContent = "Log a daily entry to unlock your Body Analysis";
      document.getElementById("analysisStorySummary").textContent =
        "Once you enter sleep, nutrition, water, activity, screen time, stress, and focus, LifeSync explains the cause-and-effect biology behind your day.";
      document.getElementById("crossConnectionsGrid").innerHTML = "";
      document.getElementById("analysisCardsGrid").innerHTML = "";
      return;
    }

    document.getElementById("analysisHarmonyValue").textContent = analysis.harmony_score;
    document.getElementById("analysisHarmonyLabel").textContent = analysis.harmony_label;
    document.getElementById("analysisStoryHeadline").textContent = analysis.headline;
    document.getElementById("analysisStorySummary").textContent = analysis.story_summary;

    const connGrid = document.getElementById("crossConnectionsGrid");
    connGrid.innerHTML = (analysis.cross_connections || [])
      .map(
        (c) => `
      <div class="connection-card ${c.tone === "attention" ? "warn" : ""}">
        <span class="badge ${c.tone === "attention" ? "badge-amber" : "badge-green"}" style="margin-bottom:8px;">
          ${c.tone === "attention" ? "Strain Chain" : "Positive Synergy"}
        </span>
        <h4>${escapeHtml(c.title)}</h4>
        <p style="margin:0;font-size:0.89rem;">${escapeHtml(c.explanation)}</p>
      </div>`
      )
      .join("");

    const cardsGrid = document.getElementById("analysisCardsGrid");
    cardsGrid.innerHTML = (analysis.domain_cards || [])
      .map(
        (d) => `
      <article class="analysis-card">
        <div class="analysis-card__top">
          <h4>${d.icon} ${escapeHtml(d.title)}</h4>
          <span class="badge ${d.status_badge}">${escapeHtml(d.metric)} · ${escapeHtml(d.status)}</span>
        </div>
        <div class="cause-flow">
          <div class="flow-step">
            <strong>Internal Physiological Process</strong>
            ${escapeHtml(d.internal_process)}
          </div>
          <div class="flow-step">
            <strong>External &amp; Felt Effect</strong>
            ${escapeHtml(d.external_effect)}
          </div>
        </div>
        <p style="margin:2px 0 0;font-size:0.86rem;color:#0f766e;"><strong>Takeaway:</strong> ${escapeHtml(d.takeaway)}</p>
      </article>`
      )
      .join("");
  }

  // ---------- Smart Dashboard ----------
  function renderDashboard() {
    const latest = state.entries.length ? state.entries[state.entries.length - 1] : null;
    const analysis = state.latestAnalysis;
    const kpiGrid = document.getElementById("dashboardKpiGrid");
    const dashAnalysis = document.getElementById("dashboardAnalysisGrid");
    const dashSugg = document.getElementById("dashboardSuggestions");

    if (!latest || !analysis) {
      document.getElementById("dashboardSubtitle").textContent = "Log your first day in the Daily Tracker to populate your dashboard.";
      kpiGrid.innerHTML = "";
      dashAnalysis.innerHTML = "";
      dashSugg.innerHTML = "";
      return;
    }

    document.getElementById("dashboardSubtitle").textContent = `Showing latest logged day (${latest.entry_date}) alongside your 7-day trend.`;

    const kpis = [
      { label: "Harmony Score", val: `${latest.harmony_score}/100`, sub: analysis.harmony_label, icon: "✨" },
      { label: "Sleep Duration", val: `${latest.sleep_hours} hrs`, sub: latest.sleep_quality, icon: "🌙" },
      { label: "Nutrition", val: `${latest.nutrition_score}/10`, sub: latest.food_quality, icon: "🥗" },
      { label: "Water Intake", val: `${latest.water_liters} L`, sub: `Goal: ${state.profile?.water_target || 2.5} L`, icon: "💧" },
      { label: "Physical Activity", val: `${latest.activity_minutes} min`, sub: latest.activity_intensity, icon: "🏃" },
      { label: "Screen Time", val: `${latest.screen_hours} hrs`, sub: latest.late_screen ? "Late-night screens" : "Screen rest respected", icon: "📱" },
      { label: "Stress / Focus", val: `${latest.stress_level} / ${latest.focus_level}`, sub: "Stress vs Focus (1-10)", icon: "🧠" }
    ];

    kpiGrid.innerHTML = kpis
      .map(
        (k) => `
      <div class="kpi-card">
        <div class="kpi-card__label"><span>${k.label}</span><span>${k.icon}</span></div>
        <div class="kpi-card__value">${escapeHtml(k.val)}</div>
        <div class="kpi-card__sub">${escapeHtml(k.sub)}</div>
      </div>`
      )
      .join("");

    window.LifeSyncCharts.renderTrendChart(document.getElementById("weeklyTrendChart"), state.entries);
    window.LifeSyncCharts.renderHabitBalanceChart(document.getElementById("habitBalanceChart"), latest, state.profile);

    // Focused 4 panels: Sleep, Nutrition, Activity, Stress (+ Screen/Hydration woven in)
    const domainByKey = Object.fromEntries((analysis.domain_cards || []).map((c) => [c.key, c]));
    const panels = ["sleep", "nutrition", "activity", "stress"].map((k) => domainByKey[k]).filter(Boolean);

    dashAnalysis.innerHTML = panels
      .map(
        (p) => `
      <div class="dash-panel">
        <div class="dash-panel__head">
          <h4>${p.icon} ${escapeHtml(p.title)}</h4>
          <span class="badge ${p.status_badge}">${escapeHtml(p.status)}</span>
        </div>
        <p style="font-size:0.88rem;margin-bottom:8px;"><strong>Physiology:</strong> ${escapeHtml(p.internal_process)}</p>
        <p style="font-size:0.86rem;margin:0;color:#0f766e;"><strong>Insight:</strong> ${escapeHtml(p.takeaway)}</p>
      </div>`
      )
      .join("");

    dashSugg.innerHTML = (analysis.suggestions || [])
      .map(
        (s) => `
      <div class="suggestion-item">
        <strong>${escapeHtml(s.title)}</strong>
        <p style="margin:0;font-size:0.87rem;">${escapeHtml(s.detail)}</p>
      </div>`
      )
      .join("");
  }

  // ---------- Interactive Body Connection Visualization ----------
  function renderBodyMap() {
    const pillsWrap = document.getElementById("factorPills");
    const detailPanel = document.getElementById("bodyMapDetailPanel");
    const latest = state.entries.length ? state.entries[state.entries.length - 1] : null;

    pillsWrap.innerHTML = BODY_FACTORS.map(
      (f) => `
      <button type="button" class="factor-pill ${state.activeBodyFactor === f.id && !state.activeBodySystem ? "active" : ""}" data-factor="${f.id}">
        ${f.icon} ${f.label}
      </button>`
    ).join("");

    pillsWrap.querySelectorAll(".factor-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeBodyFactor = btn.dataset.factor;
        state.activeBodySystem = null;
        renderBodyMap();
      });
    });

    const systemGroups = document.querySelectorAll("#humanBodySvg .body-system");

    if (state.activeBodySystem) {
      const sysInfo = SYSTEM_INFO[state.activeBodySystem];
      document.getElementById("activeFactorBadge").textContent = sysInfo.title;
      systemGroups.forEach((g) => {
        const match = g.dataset.system === state.activeBodySystem;
        g.classList.toggle("highlighted", match);
        g.classList.toggle("dimmed", !match);
      });

      detailPanel.innerHTML = `
        <div>
          <span class="section-kicker">Selected Organ System</span>
          <h3>${escapeHtml(sysInfo.title)}</h3>
        </div>
        <p>${escapeHtml(sysInfo.summary)}</p>
        <div>
          <strong style="font-size:0.86rem;display:block;margin-bottom:8px;">Lifestyle Factors That Directly Influence This System:</strong>
          <div class="sys-tag-row">
            ${sysInfo.habits.map((h) => `<span class="badge badge-teal">${escapeHtml(h)}</span>`).join("")}
          </div>
        </div>
        <div class="note-callout">
          <strong>Try clicking a habit pill above</strong>
          <p>Select any of the 7 habits above to trace its exact Habit → Internal Process → External Sign pathway using your latest logged values.</p>
        </div>
      `;
      return;
    }

    const factor = BODY_FACTORS.find((f) => f.id === state.activeBodyFactor) || BODY_FACTORS[0];
    document.getElementById("activeFactorBadge").textContent = factor.label;

    systemGroups.forEach((g) => {
      const active = factor.systems.includes(g.dataset.system);
      g.classList.toggle("highlighted", active);
      g.classList.toggle("dimmed", !active);
    });

    detailPanel.innerHTML = `
      <div>
        <span class="section-kicker">Lifestyle → Body Connection</span>
        <h3>${factor.icon} ${escapeHtml(factor.label)}</h3>
      </div>
      <div class="detail-metric-box">
        <div>
          <small style="display:block;color:#435c6e;font-weight:600;">${escapeHtml(factor.metricLabel)}</small>
          <strong style="font-size:1.1rem;color:#0f2433;">${escapeHtml(factor.getMetric(latest))}</strong>
        </div>
        <button type="button" class="mini-btn" id="bmLogBtn">Update in Tracker</button>
      </div>
      <div>
        <strong style="font-size:0.84rem;display:block;margin-bottom:6px;">Highlighted Body Systems:</strong>
        <div class="sys-tag-row">
          ${factor.systemNames.map((name) => `<span class="badge badge-blue">${escapeHtml(name)}</span>`).join("")}
        </div>
      </div>
      <div class="flow-step">
        <strong>Internal Physiological Process</strong>
        ${escapeHtml(factor.internalProcess)}
      </div>
      <div class="flow-step">
        <strong>External Physical &amp; Cognitive Outcome</strong>
        ${escapeHtml(factor.externalEffect)}
      </div>
    `;

    const bmLogBtn = document.getElementById("bmLogBtn");
    if (bmLogBtn) {
      bmLogBtn.addEventListener("click", () => navigateTo("tracker"));
    }
  }

  function bindBodySvgInteractions() {
    document.querySelectorAll("#humanBodySvg .body-system").forEach((group) => {
      const activate = () => {
        state.activeBodySystem = group.dataset.system;
        renderBodyMap();
      };
      group.addEventListener("click", activate);
      group.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      });
    });

    document.getElementById("bodyResetBtn").addEventListener("click", () => {
      state.activeBodySystem = null;
      document.querySelectorAll("#humanBodySvg .body-system").forEach((g) => {
        g.classList.add("highlighted");
        g.classList.remove("dimmed");
      });
      document.getElementById("activeFactorBadge").textContent = "All Systems Connected";
      document.getElementById("bodyMapDetailPanel").innerHTML = `
        <div>
          <span class="section-kicker">Holistic View</span>
          <h3>Everything Works as One Connected Network</h3>
        </div>
        <p>Your nervous, cardiovascular, digestive, muscular, and circadian systems constantly exchange feedback. Sleep restores brain focus, water supports blood flow, nutrition fuels cellular repair, and movement helps regulate stress.</p>
        <p class="muted-text">Click any habit pill above or any organ system on the illustration to inspect an individual pathway.</p>
      `;
    });
  }

  // ---------- Weekly Report ----------
  function renderWeeklyReport() {
    const report = state.weeklyReport;
    const kpiGrid = document.getElementById("weeklyKpiGrid");
    const posList = document.getElementById("weeklyPositivesList");
    const attList = document.getElementById("weeklyAttentionList");
    const narList = document.getElementById("weeklyNarrativeList");

    if (!report || !report.days_count) {
      kpiGrid.innerHTML = "";
      posList.innerHTML = `<div class="report-item">Log at least 2 days to see weekly comparisons.</div>`;
      attList.innerHTML = "";
      narList.innerHTML = "";
      return;
    }

    const avg = report.averages;
    const kpis = [
      { label: "Days Analyzed", val: `${report.days_count} days`, sub: "Recent window", icon: "📅" },
      { label: "Avg Harmony", val: `${avg.harmony_score}/100`, sub: "Overall balance", icon: "✨" },
      { label: "Avg Sleep", val: `${avg.sleep_hours} hrs`, sub: "Nightly recovery", icon: "🌙" },
      { label: "Avg Water", val: `${avg.water_liters} L`, sub: "Daily hydration", icon: "💧" },
      { label: "Avg Activity", val: `${avg.activity_minutes} min`, sub: "Daily movement", icon: "🏃" },
      { label: "Avg Screens", val: `${avg.screen_hours} hrs`, sub: "Daily screen load", icon: "📱" },
      { label: "Avg Focus / Stress", val: `${avg.focus_level} / ${avg.stress_level}`, sub: "1–10 scales", icon: "🎯" }
    ];

    kpiGrid.innerHTML = kpis
      .map(
        (k) => `
      <div class="kpi-card">
        <div class="kpi-card__label"><span>${k.label}</span><span>${k.icon}</span></div>
        <div class="kpi-card__value">${escapeHtml(k.val)}</div>
        <div class="kpi-card__sub">${escapeHtml(k.sub)}</div>
      </div>`
      )
      .join("");

    window.LifeSyncCharts.renderSleepFocusChart(document.getElementById("weeklySleepFocusChart"), report.window_entries);
    window.LifeSyncCharts.renderHabitsBarChart(document.getElementById("weeklyHabitsBarChart"), report.window_entries);

    posList.innerHTML = (report.positives || [])
      .map((item) => `<div class="report-item"><strong>✓ ${escapeHtml(item.title)}</strong><p style="margin:4px 0 0;font-size:0.87rem;">${escapeHtml(item.detail)}</p></div>`)
      .join("");

    attList.innerHTML = (report.attention_areas || [])
      .map((item) => `<div class="report-item"><strong>• ${escapeHtml(item.title)}</strong><p style="margin:4px 0 0;font-size:0.87rem;">${escapeHtml(item.detail)}</p></div>`)
      .join("");

    narList.innerHTML = (report.explanations || [])
      .map((ex) => `<div class="narrative-box"><h4>${escapeHtml(ex.title)}</h4><p style="margin:0;font-size:0.88rem;">${escapeHtml(ex.detail)}</p></div>`)
      .join("");
  }

  // ---------- Event Wiring ----------
  function initNavigation() {
    document.querySelectorAll("[data-section]").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.dataset.section));
    });

    document.querySelectorAll("[data-goto]").forEach((el) => {
      el.addEventListener("click", () => navigateTo(el.dataset.goto));
    });

    document.getElementById("getStartedBtn").addEventListener("click", () => navigateTo("profile"));
    document.getElementById("navUserChip").addEventListener("click", () => navigateTo("profile"));

    const navToggle = document.getElementById("navToggle");
    const navLinks = document.getElementById("navLinks");
    navToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
  }

  function initFormsAndControls() {
    document.getElementById("profileForm").addEventListener("submit", handleProfileSubmit);
    document.getElementById("trackerForm").addEventListener("submit", handleTrackerSubmit);

    bindRangePair("sleepHoursRange", "sleepHours");
    bindRangePair("nutritionScoreRange", "nutritionScore");
    bindRangePair("waterLitersRange", "waterLiters");
    bindRangePair("activityMinutesRange", "activityMinutes");
    bindRangePair("screenHoursRange", "screenHours");
    bindRangePair("stressLevelRange", "stressLevel");
    bindRangePair("focusLevelRange", "focusLevel");

    document.getElementById("lateScreen").addEventListener("change", computeLiveHarmonyEstimate);
    document.getElementById("foodQuality").addEventListener("change", () => {
      const fq = document.getElementById("foodQuality").value;
      if (fq.includes("Whole")) document.getElementById("nutritionScore").value = 9;
      else if (fq.includes("Mostly")) document.getElementById("nutritionScore").value = 7;
      else if (fq.includes("Irregular")) document.getElementById("nutritionScore").value = 5;
      else document.getElementById("nutritionScore").value = 3;
      document.getElementById("nutritionScoreRange").value = document.getElementById("nutritionScore").value;
      updateTrackerBadges();
    });

    document.getElementById("fillBalancedSampleBtn").addEventListener("click", () => {
      setTodayDefaultDate();
      loadEntryIntoTracker({
        entry_date: document.getElementById("entryDate").value,
        sleep_hours: 8,
        sleep_quality: "Restful",
        food_quality: "Whole & Balanced",
        nutrition_score: 9,
        water_liters: 2.7,
        activity_minutes: 45,
        activity_intensity: "Moderate",
        screen_hours: 3.5,
        late_screen: false,
        stress_level: 3,
        focus_level: 9,
        notes: "Slept on time, ate balanced home-cooked meals, and took an evening brisk walk."
      });
      showToast("Loaded balanced day sample values");
    });

    document.getElementById("fillStressedSampleBtn").addEventListener("click", () => {
      setTodayDefaultDate();
      loadEntryIntoTracker({
        entry_date: document.getElementById("entryDate").value,
        sleep_hours: 5.5,
        sleep_quality: "Fragmented",
        food_quality: "Heavy Sugar / Ultra-Processed",
        nutrition_score: 4,
        water_liters: 1.1,
        activity_minutes: 10,
        activity_intensity: "Light",
        screen_hours: 9.5,
        late_screen: true,
        stress_level: 8,
        focus_level: 4,
        notes: "Late-night coding/scrolling, skipped water breaks, felt tense and unfocused."
      });
      showToast("Loaded high-stress sample values — save to analyze!");
    });

    document.getElementById("analysisDateSelect").addEventListener("change", (e) => {
      state.selectedAnalysisDate = e.target.value;
      renderAnalysisSection();
    });

    document.getElementById("resetSampleDataBtn").addEventListener("click", async () => {
      try {
        await apiRequest("/api/seed-demo", { method: "POST" });
        showToast("Demo 7-day sample data restored!");
        await loadAppState();
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    initNavigation();
    initFormsAndControls();
    bindBodySvgInteractions();
    setTodayDefaultDate();
    updateTrackerBadges();
    await loadAppState();
  });
})();
