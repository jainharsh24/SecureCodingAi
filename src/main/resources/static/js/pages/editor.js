import { api, assessmentKey } from "../api.js";
import { formatJavaSourceForEditor, normalizeJavaSource } from "../java-editor.js";
import { state } from "../state.js";
import { $, catalogNumber, esc, go, isUnauthorized, shell } from "../ui.js";

function prerequisiteGrid(challenge) {
  const accessible = !challenge.locked;
  const items = challenge.prerequisites.map((prereq, index) => `
    <button type="button"
            class="prerequisite-item ${prereq.completed ? "complete" : "incomplete"}"
            data-prereq="${prereq.id}"
            aria-label="Challenge ${prereq.catalogNumber ?? prereq.challengeNumber}: ${esc(prereq.title)}, ${prereq.completed ? "completed" : "incomplete"}"
            title="${esc(prereq.title)} — ${prereq.completed ? "completed" : "incomplete"}">
      <span class="prerequisite-number">${index + 1}</span>
      <span class="difficulty-pill difficulty-${prereq.difficulty.toLowerCase()}">${esc(prereq.difficulty)}</span>
      <strong>${prereq.completed ? "✓" : esc(prereq.catalogNumber ?? prereq.challengeNumber)}</strong>
    </button>`).join("");

  return `<section class="card prerequisite-panel">
    <h2>Prerequisites</h2>
    ${accessible ? "" : '<p class="locked-note">Complete every prerequisite to unlock submission.</p>'}
    <div class="prerequisite-grid">${items}</div>
  </section>`;
}

function statusPanel(challenge) {
  const status = challenge.mastered ? "Mastery" : challenge.solved ? "Solved" : "Not solved";
  const statusClass = challenge.mastered ? "mastery-badge" : challenge.solved ? "solved-badge" : "status-pending";
  return `<section class="card challenge-status-panel">
    <h2>Challenge status</h2>
    <p><span class="${statusClass}">${status}</span></p>
    <button type="button" class="secondary" id="view-solution" ${challenge.successfulSubmissionId ? "" : "disabled"}>View Solution</button>
  </section>`;
}

async function attachHints(id) {
  const slot = $("#hint-slot");
  if (!slot) return;
  try {
    const hints = await api.hints(id);
    const card = document.createElement("article");
    card.className = "card hint-panel";
    card.innerHTML = `<h2>Hints</h2>
      <p class="muted">Opening a hint records the assistance used for this challenge.</p>
      <div class="hint-buttons">
        ${hints.map(h => `<button type="button" class="secondary" data-hint-level="${esc(h.level)}">${esc(h.title)}</button>`).join("")}
      </div>
      <div class="hint-output" aria-live="polite"></div>`;
    slot.replaceWith(card);

    card.querySelectorAll("[data-hint-level]").forEach(button => {
      button.onclick = async () => {
        const output = card.querySelector(".hint-output");
        try {
          const hint = await api.viewHint(id, button.dataset.hintLevel);
          output.innerHTML = `<h3>${esc(hint.title)}</h3><p class="hint-content">${esc(hint.content)}</p>`;
        } catch (error) {
          output.textContent = error.message;
        }
      };
    });
  } catch (error) {
    console.warn("Hints unavailable", error);
  }
}

async function handleSubmit() {
  const button = $("#sub");
  const challengeId = state.active.id;
  button.disabled = true;
  try {
    const result = await api.submit(challengeId, normalizeJavaSource($("#code").value));
    if (result.status === "STARTER_CODE") {
      $("#note").innerHTML = '<p class="notice">Submitted code is starter code</p>';
      button.disabled = false;
      return;
    }
    if (result.understandingAssessmentSessionToken) {
      sessionStorage.setItem(assessmentKey(result.submissionId), result.understandingAssessmentSessionToken);
    }
    $("#note").innerHTML = `<p class="notice success">Attempt ${result.attemptNumber} saved · Learning Score ${result.learningScore}/100</p>`;
    go(`analysis/${result.submissionId}/submission`);
  } catch (error) {
    $("#note").textContent = error.message;
    button.disabled = false;
    isUnauthorized(error);
  }
}

export async function renderEditor(id) {
  shell("Loading…", "challenges");
  try {
    const challenge = state.active = await api.challenge(id);
    const blocked = challenge.locked;
    const disabled = blocked || !challenge.attemptsRemaining;
    const testsHtml = challenge.testCases.length
      ? challenge.testCases.map(t => `<div class="test-case-view">
          <strong>${t.hidden ? "Hidden" : "Visible"} test ${t.position + 1}</strong>
          <p>Input: ${esc(t.inputData)}</p>
          <p>Expected output: ${esc(t.expectedOutput)}</p>
        </div>`).join("")
      : "<p>No test cases available.</p>";

    const lockNote = blocked ? '<p class="notice">Submission is locked until all prerequisites are completed.</p>' : "";
    const submitLabel = blocked
      ? "Complete prerequisites to submit"
      : !challenge.attemptsRemaining
        ? "All 5 attempts used"
        : "Submit Code";

    shell(`<button type="button" class="link-button" id="back">← Back to Challenges</button>
      <h1 class="page-title">Challenge ${esc(catalogNumber(challenge))}: ${esc(challenge.title)}</h1>
      ${challenge.prerequisites?.length ? prerequisiteGrid(challenge) : ""}
      <div class="editor-layout">
        <section class="details">
          ${statusPanel(challenge)}
          <article class="card">
            <h2>Challenge details</h2>
            <p><b>Description:</b> ${esc(challenge.description)}</p>
            <p><b>Vulnerability type:</b> ${esc(challenge.vulnerabilityType || "—")}</p>
            <p><b>Vulnerability subtype:</b> ${esc(challenge.vulnerabilitySubtype || "—")}</p>
            <p><b>Difficulty:</b> ${esc(challenge.difficulty)}</p>
            <p><b>Supported language:</b> ${esc(challenge.language)}</p>
          </article>
          <article class="card"><h2>Test cases</h2>${testsHtml}</article>
          <div id="hint-slot"></div>
        </section>
        <section class="card editor-card">
          <textarea id="code" class="editor"></textarea>
          <div id="note">${lockNote}</div>
          <div class="editor-actions">
            <button type="button" class="primary" id="sub" ${disabled ? "disabled" : ""}>${submitLabel}</button>
          </div>
        </section>
      </div>`, "challenges");

    $("#code").value = formatJavaSourceForEditor(challenge.starterCode);
    $("#back").onclick = () => go("challenges");
    document.querySelectorAll("[data-prereq]").forEach(btn => {
      btn.onclick = () => go(`challenge/${btn.dataset.prereq}`);
    });
    $("#view-solution")?.addEventListener("click", () => {
      if (challenge.successfulSubmissionId) go(`analysis/${challenge.successfulSubmissionId}/solution`);
    });
    if (!disabled) $("#sub").onclick = handleSubmit;

    await attachHints(id);
  } catch (error) {
    if (!isUnauthorized(error)) {
      shell(`<p class="notice error">${esc(error.message)}</p>`, "challenges");
    }
  }
}
