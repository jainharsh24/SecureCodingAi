import { api } from "../api.js";
import { filterAndSortChallenges } from "../challenge-catalog.mjs";
import { state } from "../state.js";
import { $, catalogNumber, esc, go, isUnauthorized, pill, shell } from "../ui.js";

function optionSelect(values, id, placeholder) {
  return `<select id="${id}">
    <option value="">${esc(placeholder)}</option>
    ${values.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join("")}
  </select>`;
}

function challengeCard(challenge) {
  const badge = challenge.mastered
    ? '<span class="solved-badge mastery-badge">Mastery</span>'
    : challenge.solved
      ? '<span class="solved-badge">Solved</span>'
      : "";
  const lockedNote = challenge.locked ? '<p class="locked-note">Locked — complete prerequisites first.</p>' : "";
  const type = challenge.vulnerabilitySubtype || challenge.vulnerabilityType;

  return `<article class="card challenge-card ${challenge.locked ? "locked-card" : ""}">
    ${badge}
    <div class="challenge-meta">
      ${pill(`Challenge ${catalogNumber(challenge)}`)}
      <span class="difficulty-pill difficulty-${String(challenge.difficulty || "").toLowerCase()}">${esc(challenge.difficulty || "—")}</span>
      ${challenge.language ? pill(challenge.language) : ""}
      ${type ? `<span class="pill gray challenge-type">${esc(type)}</span>` : ""}
    </div>
    <h2>${esc(challenge.title)}</h2>
    <p class="challenge-description">${esc(challenge.description || "Complete the required prerequisites to view this challenge.")}</p>
    ${lockedNote}
    <p class="muted challenge-attempts">Attempts: ${challenge.attemptsUsed}/5 · Remaining: ${challenge.attemptsRemaining}</p>
    <button type="button" class="primary" data-open="${challenge.id}">${challenge.locked ? "View prerequisites" : "Open challenge"}</button>
  </article>`;
}

function renderList() {
  const sort = $("#challenge-sort");
  const query = $("#challenge-search").value;
  const difficulty = $("#challenge-difficulty").value;
  const type = $("#challenge-type").value;
  const language = $("#challenge-language").value;
  const status = $("#challenge-status").value;

  const filtered = state.challenges.filter(c =>
    (!type || c.vulnerabilityType === type) &&
    (!language || c.language === language) &&
    (!status || (status === "solved" ? c.solved : !c.solved))
  );

  const shown = filterAndSortChallenges(filtered, { query, difficulty, sort: sort.value });
  $("#challenge-list").innerHTML = shown.length
    ? shown.map(challengeCard).join("")
    : '<div class="card empty">No challenges match these filters.</div>';

  document.querySelectorAll("[data-open]").forEach(button => {
    button.onclick = () => go(`challenge/${button.dataset.open}`);
  });
}

function buildFilterBar(items) {
  const types = [...new Set(items.map(c => c.vulnerabilityType).filter(Boolean))];
  const languages = [...new Set(items.map(c => c.language).filter(Boolean))];
  const difficulties = [...new Set(items.map(c => c.difficulty).filter(Boolean))];

  return `<input id="challenge-search" type="search" placeholder="Search challenges...">
    ${optionSelect(types, "challenge-type", "All type")}
    ${optionSelect(languages, "challenge-language", "All language")}
    ${optionSelect(difficulties, "challenge-difficulty", "All difficulty")}
    <select id="challenge-status">
      <option value="">All progress</option>
      <option value="solved">Solved</option>
      <option value="unsolved">Unsolved</option>
    </select>
    <select id="challenge-sort">
      <option value="difficulty" selected>Sort: difficulty</option>
      <option value="attempts">Sort: attempts remaining</option>
      <option value="number-asc">Challenge Number: Ascending</option>
      <option value="number-desc">Challenge Number: Descending</option>
    </select>`;
}

export async function renderChallenges() {
  shell(`<h1 class="page-title">Challenges</h1>
    <div id="challenge-filters" class="filters">${buildFilterBar(state.challenges)}</div>
    <div id="challenge-list" class="grid two"></div>`, "challenges");

  try {
    state.challenges = await api.challenges();
    const filters = $("#challenge-filters");
    filters.innerHTML = buildFilterBar(state.challenges);
    filters.querySelectorAll("input, select").forEach(el => {
      el.oninput = renderList;
      el.onchange = renderList;
    });
    // Keep #list alias class on list wrapper so existing responsive grid rules apply cleanly
    const listEl = $("#challenge-list");
    listEl.id = "list";
    renderList();
  } catch (error) {
    if (!isUnauthorized(error)) {
      $("#challenge-list").innerHTML = `<p class="notice error">${esc(error.message)}</p>`;
    }
  }
}
