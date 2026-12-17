import { api } from "../api.js";
import { state } from "../state.js";
import { $, catalogNumber, esc, formatSubmittedAt, go, isUnauthorized, pill, shell } from "../ui.js";

function openQuizModal(item) {
  const quiz = item.understandingQuiz;
  if (!quiz) return;
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `<section class="modal quiz-modal" role="dialog" aria-modal="true" aria-labelledby="quiz-modal-title">
    <header class="attempt-popup-head">
      <h2 id="quiz-modal-title">Vulnerability Understanding Quiz · ${esc(item.challengeTitle)} (Attempt ${item.attemptNumber}/5)</h2>
      <button type="button" class="link-button" id="close-quiz-modal" aria-label="Close quiz details">Close ×</button>
    </header>
    <div class="attempt-popup-body">
      <p><span class="pill pass">${esc(quiz.status || "ASSESSED")}</span> <strong>Score: ${esc(quiz.score)}/15</strong></p>
      <h3>Question</h3>
      <p>${esc(quiz.question || "—")}</p>
      <h3>Your Explanation</h3>
      <p class="submitted-explanation">${esc(quiz.answer || "No explanation submitted.")}</p>
      <div class="feedback-group">
        <ul>
          <li><strong>Root cause (${esc(quiz.rootCausePoints)}/5):</strong> ${esc(quiz.rootCauseFeedback || "—")}</li>
          <li><strong>Security mechanism (${esc(quiz.mechanismPoints)}/5):</strong> ${esc(quiz.mechanismFeedback || "—")}</li>
          <li><strong>Prevention (${esc(quiz.preventionPoints)}/5):</strong> ${esc(quiz.preventionFeedback || "—")}</li>
        </ul>
      </div>
      <div class="form-actions">
        <button type="button" class="primary" id="open-quiz-analysis">Open Submission Analysis</button>
      </div>
    </div>
  </section>`;

  document.body.append(backdrop);
  $("#close-quiz-modal").onclick = () => backdrop.remove();
  backdrop.addEventListener("click", event => {
    if (event.target === backdrop) backdrop.remove();
  });
  $("#open-quiz-analysis").onclick = () => {
    backdrop.remove();
    go(`analysis/${item.submissionId}/history`);
  };
}

export async function renderHistory() {
  shell("Loading…", "history");
  try {
    state.history = await api.history();
    const rows = state.history.map(item => {
      const quizCell = item.understandingQuiz
        ? `<button type="button" class="secondary quiz-view-btn" data-view-quiz="${item.submissionId}">${esc(item.understandingQuiz.score)}/15 · View</button>`
        : item.understandingScore != null
          ? `<span class="pill pass">${esc(item.understandingScore)}/15</span>`
          : '<span class="pill gray">Not taken</span>';

      return `<tr>
        <td>${esc(catalogNumber(item))}</td>
        <td><span class="difficulty-pill difficulty-${String(item.difficulty || "").toLowerCase()}">${esc(item.difficulty || "—")}</span></td>
        <td>${esc(formatSubmittedAt(item.submittedAt))}</td>
        <td><button type="button" class="link-button" data-submission="${item.submissionId}">${esc(item.challengeTitle)}</button></td>
        <td>${item.attemptNumber}/5</td>
        <td>${item.learningScore}/100</td>
        <td>${pill(item.evidenceState)}</td>
        <td>${quizCell}</td>
        <td><span class="pill ${item.solved ? "pass" : "gray"}">${item.solved ? "Solved" : "Unsolved"}</span></td>
      </tr>`;
    }).join("") || '<tr><td colspan="9" class="muted">No submissions yet.</td></tr>';

    shell(`<h1 class="page-title">Submission History</h1>
      <div class="card table-wrap">
        <table class="table history-table">
          <thead>
            <tr>
              <th>Challenge No.</th>
              <th>Challenge Level</th>
              <th>Date &amp; Time</th>
              <th>Challenge Name</th>
              <th>Attempt</th>
              <th>Score</th>
              <th>Evidence State</th>
              <th>Understanding Quiz</th>
              <th>Solved / Unsolved</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`, "history");

    document.querySelectorAll("[data-submission]").forEach(btn => {
      btn.onclick = () => go(`analysis/${btn.dataset.submission}/history`);
    });
    document.querySelectorAll("[data-view-quiz]").forEach(btn => {
      btn.onclick = () => {
        const item = state.history.find(row => String(row.submissionId) === String(btn.dataset.viewQuiz));
        if (item) openQuizModal(item);
      };
    });
  } catch (error) {
    if (!isUnauthorized(error)) {
      shell(`<p class="notice error">${esc(error.message)}</p>`, "history");
    }
  }
}
