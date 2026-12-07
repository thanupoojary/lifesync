/* =========================================================
   LifeSync — Lightweight Zero-Dependency Interactive SVG Charts
   ========================================================= */

window.LifeSyncCharts = (function () {
  function shortDate(dateStr) {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const m = parseInt(parts[1], 10) - 1;
    return `${months[m] || parts[1]} ${parseInt(parts[2], 10)}`;
  }

  function renderEmpty(container, message) {
    container.innerHTML = `<div style="display:grid;place-items:center;height:220px;color:#6b8496;font-size:0.9rem;text-align:center;">${message}</div>`;
  }

  function renderTrendChart(container, entries) {
    if (!entries || entries.length === 0) {
      return renderEmpty(container, "Log at least one day to view weekly lifestyle trends.");
    }

    const data = [...entries].slice(-7);
    const width = 560;
    const height = 240;
    const pad = { top: 20, right: 20, bottom: 34, left: 34 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxY = 12;
    const xAt = (i) =>
      data.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (data.length - 1)) * plotW;
    const yAt = (v) => pad.top + plotH - (Math.min(Math.max(v, 0), maxY) / maxY) * plotH;

    const series = [
      { key: "harmony10", label: "Harmony/10", color: "#0d9488", vals: data.map((d) => +(d.harmony_score / 10).toFixed(1)) },
      { key: "sleep", label: "Sleep (h)", color: "#0284c7", vals: data.map((d) => d.sleep_hours) },
      { key: "focus", label: "Focus", color: "#10b981", vals: data.map((d) => d.focus_level) },
      { key: "stress", label: "Stress", color: "#f97316", vals: data.map((d) => d.stress_level) }
    ];

    let gridLines = "";
    [0, 3, 6, 9, 12].forEach((val) => {
      const y = yAt(val);
      gridLines += `<line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#e2eef3" stroke-width="1" />`;
      gridLines += `<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#6b8496">${val}</text>`;
    });

    let xLabels = "";
    data.forEach((d, i) => {
      xLabels += `<text x="${xAt(i)}" y="${height - 10}" text-anchor="middle" font-size="10.5" fill="#435c6e">${shortDate(d.entry_date)}</text>`;
    });

    let pathsAndDots = "";
    series.forEach((s) => {
      const pts = s.vals.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(" ");
      if (data.length > 1) {
        pathsAndDots += `<polyline fill="none" stroke="${s.color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />`;
      }
      s.vals.forEach((v, i) => {
        const cx = xAt(i).toFixed(1);
        const cy = yAt(v).toFixed(1);
        pathsAndDots += `<circle cx="${cx}" cy="${cy}" r="4.2" fill="#ffffff" stroke="${s.color}" stroke-width="2.4">
          <title>${shortDate(data[i].entry_date)} — ${s.label}: ${v}</title>
        </circle>`;
      });
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;overflow:visible;" role="img" aria-label="Weekly Lifestyle Trends Chart">
        ${gridLines}
        ${xLabels}
        ${pathsAndDots}
      </svg>
    `;
  }

  function renderHabitBalanceChart(container, entry, profile) {
    if (!entry) {
      return renderEmpty(container, "No daily entry selected yet.");
    }
    const sleepTarget = (profile && profile.sleep_target) || 8;
    const waterTarget = (profile && profile.water_target) || 2.5;

    const bars = [
      {
        label: "Sleep Recovery",
        display: `${entry.sleep_hours}h / ${sleepTarget}h`,
        pct: Math.min(100, Math.round((entry.sleep_hours / sleepTarget) * 100)),
        color: "#0284c7"
      },
      {
        label: "Nutrition Quality",
        display: `${entry.nutrition_score}/10`,
        pct: entry.nutrition_score * 10,
        color: "#10b981"
      },
      {
        label: "Hydration",
        display: `${entry.water_liters}L / ${waterTarget}L`,
        pct: Math.min(100, Math.round((entry.water_liters / waterTarget) * 100)),
        color: "#06b6d4"
      },
      {
        label: "Physical Activity",
        display: `${entry.activity_minutes} min`,
        pct: Math.min(100, Math.round((entry.activity_minutes / 45) * 100)),
        color: "#0d9488"
      },
      {
        label: "Screen Moderation",
        display: `${entry.screen_hours}h`,
        pct: Math.max(12, Math.min(100, Math.round(((10 - Math.min(entry.screen_hours, 10)) / 7) * 100))),
        color: "#6366f1"
      },
      {
        label: "Calmness (Low Stress)",
        display: `${entry.stress_level}/10 stress`,
        pct: Math.max(10, (11 - entry.stress_level) * 10),
        color: "#f59e0b"
      },
      {
        label: "Mental Focus",
        display: `${entry.focus_level}/10`,
        pct: entry.focus_level * 10,
        color: "#059669"
      }
    ];

    container.innerHTML = `
      <div style="display:grid;gap:11px;padding-top:4px;">
        ${bars
          .map(
            (b) => `
          <div>
            <div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:600;margin-bottom:4px;">
              <span style="color:#0f2433;">${b.label}</span>
              <span style="color:#435c6e;">${b.display}</span>
            </div>
            <div style="height:10px;border-radius:999px;background:#e6f1f5;overflow:hidden;">
              <div style="height:100%;width:${b.pct}%;background:${b.color};border-radius:999px;transition:width 0.45s ease;"></div>
            </div>
          </div>`
          )
          .join("")}
      </div>
    `;
  }

  function renderSleepFocusChart(container, entries) {
    if (!entries || entries.length === 0) {
      return renderEmpty(container, "Log days to compare sleep duration and mental focus.");
    }
    const data = [...entries].slice(-7);
    const width = 560;
    const height = 240;
    const pad = { top: 24, right: 20, bottom: 34, left: 34 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const groupW = plotW / data.length;
    const barW = Math.min(22, groupW * 0.32);

    let grid = "";
    [0, 2, 4, 6, 8, 10].forEach((v) => {
      const y = pad.top + plotH - (v / 10) * plotH;
      grid += `<line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#e2eef3" />`;
      grid += `<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#6b8496">${v}</text>`;
    });

    let bars = "";
    data.forEach((d, i) => {
      const cx = pad.left + i * groupW + groupW / 2;
      const sleepH = (Math.min(d.sleep_hours, 10) / 10) * plotH;
      const focusH = (Math.min(d.focus_level, 10) / 10) * plotH;

      bars += `<rect x="${cx - barW - 2}" y="${pad.top + plotH - sleepH}" width="${barW}" height="${sleepH}" rx="5" fill="#0284c7">
        <title>${shortDate(d.entry_date)} — Sleep: ${d.sleep_hours} hrs</title>
      </rect>`;
      bars += `<rect x="${cx + 2}" y="${pad.top + plotH - focusH}" width="${barW}" height="${focusH}" rx="5" fill="#10b981">
        <title>${shortDate(d.entry_date)} — Mental Focus: ${d.focus_level}/10</title>
      </rect>`;
      bars += `<text x="${cx}" y="${height - 10}" text-anchor="middle" font-size="10.5" fill="#435c6e">${shortDate(d.entry_date)}</text>`;
    });

    container.innerHTML = `
      <div style="display:flex;gap:14px;font-size:0.78rem;margin-bottom:6px;color:#435c6e;">
        <span><i class="leg-dot leg-blue"></i>Sleep (hrs)</span>
        <span><i class="leg-dot leg-green"></i>Mental Focus (1-10)</span>
      </div>
      <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;" role="img" aria-label="Sleep vs Mental Focus Chart">
        ${grid}
        ${bars}
      </svg>
    `;
  }

  function renderHabitsBarChart(container, entries) {
    if (!entries || entries.length === 0) {
      return renderEmpty(container, "Log days to view hydration, activity, and screen trends.");
    }
    const data = [...entries].slice(-7);
    const width = 560;
    const height = 240;
    const pad = { top: 24, right: 20, bottom: 34, left: 36 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const groupW = plotW / data.length;
    const barW = Math.min(16, groupW * 0.24);
    const maxVal = 12;

    let grid = "";
    [0, 3, 6, 9, 12].forEach((v) => {
      const y = pad.top + plotH - (v / maxVal) * plotH;
      grid += `<line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#e2eef3" />`;
      grid += `<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#6b8496">${v}</text>`;
    });

    let bars = "";
    data.forEach((d, i) => {
      const cx = pad.left + i * groupW + groupW / 2;
      const waterScaled = Math.min(d.water_liters, maxVal);
      const actScaled = Math.min(d.activity_minutes / 10, maxVal);
      const screenScaled = Math.min(d.screen_hours, maxVal);

      const h1 = (waterScaled / maxVal) * plotH;
      const h2 = (actScaled / maxVal) * plotH;
      const h3 = (screenScaled / maxVal) * plotH;

      bars += `<rect x="${cx - barW * 1.6}" y="${pad.top + plotH - h1}" width="${barW}" height="${h1}" rx="4" fill="#06b6d4">
        <title>${shortDate(d.entry_date)} — Water: ${d.water_liters} L</title>
      </rect>`;
      bars += `<rect x="${cx - barW * 0.5}" y="${pad.top + plotH - h2}" width="${barW}" height="${h2}" rx="4" fill="#0d9488">
        <title>${shortDate(d.entry_date)} — Activity: ${d.activity_minutes} min (shown as ${actScaled.toFixed(1)} x10m)</title>
      </rect>`;
      bars += `<rect x="${cx + barW * 0.6}" y="${pad.top + plotH - h3}" width="${barW}" height="${h3}" rx="4" fill="#f97316">
        <title>${shortDate(d.entry_date)} — Screen Time: ${d.screen_hours} hrs</title>
      </rect>`;
      bars += `<text x="${cx}" y="${height - 10}" text-anchor="middle" font-size="10.5" fill="#435c6e">${shortDate(d.entry_date)}</text>`;
    });

    container.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:0.78rem;margin-bottom:6px;color:#435c6e;">
        <span><i class="leg-dot" style="background:#06b6d4;"></i>Water (L)</span>
        <span><i class="leg-dot leg-teal"></i>Activity (×10 min)</span>
        <span><i class="leg-dot leg-coral"></i>Screen Time (hrs)</span>
      </div>
      <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;" role="img" aria-label="Hydration Activity and Screen Time Chart">
        ${grid}
        ${bars}
      </svg>
    `;
  }

  return {
    renderTrendChart,
    renderHabitBalanceChart,
    renderSleepFocusChart,
    renderHabitsBarChart
  };
})();
