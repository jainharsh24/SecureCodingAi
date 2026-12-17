import { api } from "../api.js";
import { state } from "../state.js";
import { $, esc, formatSubmittedAt, go, isUnauthorized, pill, shell } from "../ui.js";

function metricIcon(index) {
  const paths = [
    "M7 5h10v14H7zM9 3h6v3H9zM10 10h4M10 14h4",
    "M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11l5-5",
    "M12 4l2 4h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z",
    "M12 3v9h9A9 9 0 1 1 12 3",
    "M6 3h10l3 3v15H6zM14 3v4h5M9 11h6M9 15h4"
  ];
  return `<span class="metric-icon metric-icon-${index}" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="${paths[index]}"></path>
    </svg>
  </span>`;
}

function difficultyProgress(items) {
  const order = ["BASIC", "EASY", "MEDIUM", "HARD"];
  return `<section class="card analytics-section difficulty-progress">
    <div class="analytics-section-heading">
      <div><h2>Progress by difficulty</h2><p class="muted">Solved challenges out of active challenges</p></div>
    </div>
    <div class="difficulty-progress-list">
      ${order.map(difficulty => {
        const list = items.filter(item => item.difficulty === difficulty);
        const solved = list.filter(item => item.status === "SOLVED").length;
        const total = list.length;
        const percent = total ? Math.round(solved * 100 / total) : 0;
        return `<div class="difficulty-progress-row">
          <span class="difficulty-pill difficulty-${difficulty.toLowerCase()}">${difficulty}</span>
          <span class="difficulty-track" aria-label="${difficulty}: ${solved} of ${total} challenges solved"><i style="width:${percent}%"></i></span>
          <strong>${solved}/${total}</strong>
        </div>`;
      }).join("")}
    </div>
  </section>`;
}

function accuracyCards(items) {
  return `<section class="analytics-accuracy">
    <div class="analytics-section-heading">
      <div><h2>Functional evaluation accuracy</h2><p class="muted">Accuracy is separate from challenge completion.</p></div>
    </div>
    <div class="grid four">
      ${items.map(item => {
        const hasEval = item.evaluatedAttempts > 0;
        const percent = hasEval ? item.accuracyPercent : 0;
        return `<article class="card compact-metric accuracy-card">
          <span class="difficulty-pill difficulty-${item.difficulty.toLowerCase()}">${esc(item.difficulty)}</span>
          <div class="stat">${hasEval ? `${percent}%` : "—"}</div>
          <div class="stat-label">${hasEval ? `${item.successfulAttempts}/${item.evaluatedAttempts} evaluated attempts passed` : "No evaluated attempts"}</div>
          <span class="accuracy-meter${hasEval ? "" : " empty"}"><i style="width:${percent}%"></i></span>
        </article>`;
      }).join("")}
    </div>
  </section>`;
}

function learningGraph(points) {
  if (!points.length) return '<p class="muted">No submission progress yet.</p>';
  const width = 680;
  const height = 180;
  const pad = 30;
  const step = (width - pad * 2) / Math.max(1, points.length - 1);
  const y = val => height - pad - val * (height - pad * 2) / 100;
  const coords = points.map((p, i) => `${pad + i * step},${y(p.learningScore)}`).join(" ");

  return `<svg class="progress-graph analytics-chart learning-score-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Learning score by chronological submission">
    <line x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}" class="chart-axis"/>
    <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${height - pad}" class="chart-axis"/>
    <text x="3" y="${pad + 4}" class="chart-caption">100</text>
    <text x="12" y="${height - pad + 4}" class="chart-caption">0</text>
    <polyline points="${coords}" class="learning-line"/>
    ${points.map((p, i) => `<circle cx="${pad + i * step}" cy="${y(p.learningScore)}" r="3.5" class="learning-point">
      <title>${esc(`${p.challengeTitle}, attempt ${p.attemptNumber}: ${p.learningScore}`)}</title>
    </circle>`).join("")}
  </svg>
  <p class="muted chart-note">Learning score across submissions in chronological order.</p>`;
}

function activityAccuracyChart(weekly, monthly) {
  const weeklyEval = (weekly || []).filter(i => i.evaluatedAttempts > 0);
  const monthlyEval = (monthly || []).filter(i => i.evaluatedAttempts > 0);
  if (!weeklyEval.length && !monthlyEval.length) {
    return `<section class="card analytics-section">
      <h2>Evaluation accuracy by activity period</h2>
      <p class="muted">No evaluated attempts yet.</p>
    </section>`;
  }

  const width = 720, height = 230, left = 42, right = 14, top = 30, lane = 66, gap = 30;
  const plotWidth = width - left - right;
  const series = [
    { label: "Weekly · UTC ISO weeks", items: weeklyEval, color: "#2563eb", top },
    { label: "Monthly · UTC calendar months", items: monthlyEval, color: "#7c3aed", top: top + lane + gap }
  ];

  const renderSeries = ({ label, items, color, top: laneTop }) => {
    const baseline = laneTop + lane;
    if (!items.length) return `<text x="${left}" y="${laneTop + 22}" class="chart-caption">${label}: no evaluated attempts</text>`;
    const step = plotWidth / Math.max(1, items.length - 1);
    const pt = (item, i) => `${left + i * step},${baseline - item.accuracyPercent * lane / 100}`;
    const points = items.map(pt).join(" ");
    const labels = items.map((item, i) => `<text x="${left + i * step}" y="${baseline + 15}" text-anchor="middle" class="chart-period">${esc(item.period)}</text>`).join("");
    const dots = items.map((item, i) => {
      const [x, y] = pt(item, i).split(",");
      return `<circle cx="${x}" cy="${y}" r="3" fill="${color}">
        <title>${esc(`${label} ${item.period}: ${item.accuracyPercent}% accuracy (${item.successfulAttempts}/${item.evaluatedAttempts} evaluated)`)}</title>
      </circle>`;
    }).join("");
    return `<text x="${left}" y="${laneTop - 8}" class="chart-caption">${label}</text>
      <line x1="${left}" y1="${baseline}" x2="${width - right}" y2="${baseline}" class="chart-axis"/>
      <line x1="${left}" y1="${laneTop}" x2="${left}" y2="${baseline}" class="chart-axis"/>
      <text x="8" y="${laneTop + 5}" class="chart-caption">100%</text>
      <text x="18" y="${baseline + 4}" class="chart-caption">0%</text>
      <polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      ${dots}${labels}`;
  };

  return `<section class="card analytics-section activity-chart">
    <div class="analytics-section-heading">
      <div>
        <h2>Evaluation accuracy by activity period</h2>
        <p class="muted">Pass rate uses passed functional evaluations ÷ evaluated functional attempts.</p>
      </div>
      <div class="chart-legend"><span><i class="weekly"></i>Weekly</span><span><i class="monthly"></i>Monthly</span></div>
    </div>
    <svg class="analytics-chart activity-accuracy-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Weekly and monthly functional evaluation accuracy">
      ${series.map(renderSeries).join("")}
    </svg>
  </section>`;
}

function subtypeGraph(items) {
  if (!items.length) return '<p class="muted">No solved challenges yet.</p>';
  const wrap = value => {
    const words = String(value).trim().split(/\s+/);
    const lines = [];
    let line = "";
    words.forEach(w => {
      if (line && `${line} ${w}`.length > 12) {
        lines.push(line);
        line = w;
      } else {
        line = line ? `${line} ${w}` : w;
      }
    });
    if (line) lines.push(line);
    return lines;
  };

  const labels = items.map(i => wrap(i.vulnerabilitySubtype));
  const longest = Math.max(...labels.flat().map(l => l.length), 1);
  const slot = Math.max(76, longest * 6.2 + 14);
  const pad = { top: 22, right: 16, bottom: 18, left: 34 };
  const plotHeight = 126;
  const labelHeight = Math.max(...labels.map(l => l.length)) * 12;
  const width = Math.max(720, pad.left + pad.right + slot * items.length);
  const height = pad.top + plotHeight + pad.bottom + labelHeight;
  const max = Math.max(...items.map(i => i.questionsSolved), 1);
  const barWidth = Math.max(12, Math.min(30, slot * 0.46));
  const baseline = pad.top + plotHeight;

  return `<div class="subtype-chart-scroll">
    <svg class="progress-graph analytics-chart subtype-chart" style="--subtype-chart-min-width:${width}px" viewBox="0 0 ${width} ${height}" role="img" aria-label="Solved questions by vulnerability subtype">
      <line x1="${pad.left}" y1="${baseline}" x2="${width - pad.right}" y2="${baseline}" class="chart-axis"/>
      <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${baseline}" class="chart-axis"/>
      ${items.map((item, idx) => {
        const barHeight = item.questionsSolved * plotHeight / max;
        const left = pad.left + idx * slot + (slot - barWidth) / 2;
        const top = baseline - barHeight;
        const center = left + barWidth / 2;
        return `<rect x="${left}" y="${top}" width="${barWidth}" height="${barHeight}" rx="2" class="subtype-bar">
          <title>${esc(`${item.vulnerabilitySubtype}: ${item.questionsSolved} questions solved`)}</title>
        </rect>
        <text x="${center}" y="${top - 5}" text-anchor="middle" class="chart-value">${item.questionsSolved}</text>
        <text x="${center}" y="${baseline + 16}" text-anchor="middle" class="chart-period subtype-label">
          ${labels[idx].map((l, li) => `<tspan x="${center}" dy="${li ? 12 : 0}">${esc(l)}</tspan>`).join("")}
        </text>`;
      }).join("")}
    </svg>
  </div>`;
}

function attemptHistoryGraph(items) {
  const byAttempt = new Map(items.map(i => [i.attemptNumber, i]));
  const width = 700, height = 190, left = 42, right = 24, top = 18, bottom = 42;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const point = (item, idx) => `${left + idx * plotWidth / 4},${top + (100 - Number(item.learningScore || 0)) * plotHeight / 100}`;
  const recorded = [1, 2, 3, 4, 5].map(n => byAttempt.get(n)).filter(Boolean);
  const polyline = recorded.map(item => point(item, item.attemptNumber - 1)).join(" ");

  return `<svg class="attempt-history-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Learning score for each recorded attempt">
    <line x1="${left}" y1="${top}" x2="${left}" y2="${height - bottom}" class="chart-axis"/>
    <line x1="${left}" y1="${height - bottom}" x2="${width - right}" y2="${height - bottom}" class="chart-axis"/>
    <text x="8" y="${top + 4}" class="chart-caption">100</text>
    <text x="18" y="${height - bottom + 4}" class="chart-caption">0</text>
    ${recorded.length > 1 ? `<polyline points="${polyline}" class="attempt-safety-line"/>` : ""}
    ${[1, 2, 3, 4, 5].map((n, idx) => {
      const item = byAttempt.get(n);
      const x = left + idx * plotWidth / 4;
      if (!item) {
        return `<circle cx="${x}" cy="${height - bottom}" r="5" class="attempt-empty-point"/>
          <text x="${x}" y="${height - 18}" text-anchor="middle" class="chart-period">Attempt ${n}</text>`;
      }
      const score = Number(item.learningScore || 0);
      const y = top + (100 - score) * plotHeight / 100;
      const cls = item.functionalStatus === "PASS" && score >= 70 ? "safe" : item.functionalStatus === "FAIL" || score < 70 ? "unsafe" : "neutral";
      return `<circle cx="${x}" cy="${y}" r="5" class="attempt-point ${cls}">
          <title>${esc(`Attempt ${n}: score ${score}, ${item.functionalStatus}`)}</title>
        </circle>
        <text x="${x}" y="${y - 10}" text-anchor="middle" class="attempt-chart-value">${score}</text>
        <text x="${x}" y="${height - 18}" text-anchor="middle" class="chart-period">Attempt ${n}</text>`;
    }).join("")}
  </svg>`;
}

function openAttemptPopup(challengeId) {
  api.attempts(challengeId).then(rawItems => {
    const items = rawItems.slice().sort((a, b) => a.attemptNumber - b.attemptNumber);
    const byAttempt = new Map(items.map(i => [i.attemptNumber, i]));
    const details = [1, 2, 3, 4, 5].map(n => {
      const item = byAttempt.get(n);
      if (!item) return `<div class="attempt-graph-detail unused"><strong>Attempt ${n}</strong><span>Unused</span></div>`;
      return `<button type="button" class="attempt-graph-detail" data-analysis="${item.submissionId}">
        <strong>Attempt ${n}</strong>
        <span>${esc(item.functionalStatus || "NOT AVAILABLE")} · ${esc(item.safeEvidencePercent)}% safe</span>
        <span>Score ${esc(item.learningScore)}</span>
        <small>${esc(formatSubmittedAt(item.submittedAt))}</small>
      </button>`;
    }).join("");

    const popup = document.createElement("div");
    popup.className = "modal-backdrop";
    popup.innerHTML = `<section class="modal attempt-popup" role="dialog" aria-modal="true" aria-labelledby="attempt-title">
      <header class="attempt-popup-head">
        <h2 id="attempt-title">Five-attempt history</h2>
        <button type="button" class="link-button" id="close-attempts">Close ×</button>
      </header>
      <div class="attempt-popup-body">
        <p class="muted">Learning score across the five available attempt positions. Select a recorded attempt to view its analysis.</p>
        ${attemptHistoryGraph(items)}
        <div class="attempt-graph-details">${details}</div>
        <p class="muted">${items.length ? `${Math.max(0, 5 - items.length)} slots unused in this view.` : "No attempts yet."}</p>
      </div>
    </section>`;
    document.body.append(popup);

    $("#close-attempts").onclick = () => popup.remove();
    popup.querySelectorAll("[data-analysis]").forEach(btn => {
      btn.onclick = () => {
        popup.remove();
        go(`analysis/${btn.dataset.analysis}/analytics`);
      };
    });
  }).catch(err => alert(err.message));
}

function progressTable(items) {
  return `<section class="card analytics-section table-wrap">
    <h2>Challenge progress</h2>
    <table class="table">
      <thead>
        <tr><th>Challenge</th><th>Difficulty</th><th>Status</th><th>Attempts</th><th>Latest</th><th>Best</th><th>Prerequisites</th></tr>
      </thead>
      <tbody>
        ${items.map(x => `<tr>
          <td><button type="button" class="link-button" data-attempts="${x.challengeId}">${x.catalogNumber}. ${esc(x.title)}</button><br><span class="muted">${esc(x.vulnerabilitySubtype)}</span></td>
          <td><span class="difficulty-pill difficulty-${x.difficulty.toLowerCase()}">${esc(x.difficulty)}</span></td>
          <td>${pill(x.status)}${x.locked ? '<span class="muted"> Locked</span>' : ""}</td>
          <td>${x.attempts}</td>
          <td>${pill(x.latestResult)}</td>
          <td>${x.bestLearningScore}</td>
          <td>${x.completedPrerequisites}/${x.prerequisiteCount}</td>
        </tr>`).join("")}
      </tbody>
    </table>
  </section>`;
}

export async function renderAnalytics() {
  shell("Loading…", "analytics");
  try {
    const [a, s] = await Promise.all([api.analytics(), api.summary()]);
    state.summary = s;
    const metrics = [
      [a.totalActiveChallenges, "Active challenges"],
      [a.challengesAttempted, "Challenges attempted"],
      [a.totalQuestionsSolved, "Challenges solved"],
      [`${a.completionPercent}%`, "Challenge completion"],
      [s.totalSubmissions, "Total submissions"]
    ];

    shell(`<section class="analytics-page">
      <h1 class="page-title">Analytics</h1>
      <p class="page-intro">A compact view of your active challenge progress and evaluated attempts.</p>
      <div class="grid analytics-summary">
        ${metrics.map(([val, label], i) => `<article class="card compact-metric">${metricIcon(i)}<div><div class="stat">${val}</div><div class="stat-label">${label}</div></div></article>`).join("")}
      </div>
      <div class="analytics-top-grid">${difficultyProgress(a.challengeProgress)}${accuracyCards(a.accuracyByDifficulty)}</div>
      <div class="analytics-chart-grid">
        <section class="card analytics-section">
          <h2>Overall Learning Progress</h2>
          <p class="muted chart-subtitle">Learning trend across attempts, based on challenge completion and scores.</p>
          ${learningGraph(a.learningProgress)}
        </section>
        ${activityAccuracyChart(a.weeklyTrends, a.monthlyTrends)}
      </div>
      <section class="card analytics-section">
        <h2>Questions Solved by Vulnerability Subtype</h2>
        <p class="muted chart-subtitle">Number of challenges solved in each vulnerability subtype.</p>
        ${subtypeGraph(a.solvedByVulnerabilitySubtype)}
      </section>
      ${progressTable(a.challengeProgress)}
    </section>`, "analytics");

    document.querySelectorAll("[data-attempts]").forEach(btn => {
      btn.onclick = event => {
        event.preventDefault();
        openAttemptPopup(btn.dataset.attempts);
      };
    });
  } catch (error) {
    if (!isUnauthorized(error)) {
      shell(`<p class="notice error">${esc(error.message)}</p>`, "analytics");
    }
  }
}
