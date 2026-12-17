import { api, assessmentKey } from "../api.js";
import { state } from "../state.js";
import { $, esc, isUnauthorized, pill, shell } from "../ui.js";

function highlightCode(line) {
  return esc(line)
    .replace(/\b(public|private|protected|static|final|class|interface|void|int|long|double|boolean|new|return|if|else|for|while|try|catch|throw|throws|import|package)\b/g, '<span class="code-keyword">$1</span>')
    .replace(/(&quot;[^&]*?&quot;)/g, '<span class="code-string">$1</span>')
    .replace(/(\/\/.*)$/g, '<span class="code-comment">$1</span>');
}

function decisionClass(decision) {
  const value = String(decision || "").toUpperCase();
  if (value.includes("FAIL")) return "decision-fail";
  if (value.includes("PASS") || value.includes("SAFE")) return "decision-pass";
  if (value.includes("INCONCLUSIVE") || value.includes("CONFLICT") || value.includes("STARTER")) return "decision-warn";
  return "decision-neutral";
}

function renderChallengeCard(context) {
  const number = context.catalogNumber ?? context.challengeNumber;
  return `<section class="card analysis-challenge-card">
    <div class="analysis-card-head">
      <h2>Challenge Details</h2>
      <span class="analysis-number">Challenge No. ${esc(number)}</span>
    </div>
    <h3>${esc(context.challengeTitle)}</h3>
    <p class="analysis-description">${esc(context.challengeDescription)}</p>
    <span class="analysis-language">Language: ${esc(context.language)}</span>
  </section>`;
}

function renderSubmittedCodeCard(context) {
  const lines = String(context.submittedCode || "").split(/\r?\n/);
  return `<section class="card submitted-code-card">
    <div class="analysis-card-head">
      <h2>Submitted Code</h2>
      <button type="button" class="secondary copy-code" id="copy-submitted-code">Copy Code</button>
    </div>
    <div class="submitted-code-scroll" tabindex="0" aria-label="Submitted source code">
      <ol class="submitted-code-lines">${lines.map(l => `<li><code>${highlightCode(l) || " "}</code></li>`).join("")}</ol>
    </div>
  </section>`;
}

function evaluatorDetail(item) {
  if (item.error) return item.error;
  if (!item.available) return "Not available";
  if (item.evaluator === "JUDGE0") return "Functional correctness";
  if (item.result === "SAFE") return "No issues detected";
  if (item.result === "VULNERABLE") return "Issue detected";
  return "Evaluator result";
}

function renderDecisionCard(analysis) {
  const tone = decisionClass(analysis.overallDecision);
  return `<section class="card analysis-decision ${tone}">
    <div>
      <h2>Overall Decision</h2>
      <p>Evaluation engine decision: ${esc(analysis.overallDecision)}.</p>
    </div>
    ${pill(analysis.overallDecision)}
  </section>`;
}

function renderEvaluatorsCard(analysis) {
  return `<section class="card analysis-evaluators">
    <div class="analysis-section-head">
      <div>
        <h2>Evaluator Results</h2>
        <p class="muted">Status of functional, static analysis, and LLM evaluators for this submission.</p>
      </div>
    </div>
    <div class="evaluator-grid">
      ${analysis.evaluators.map(item => `<article class="evaluator-card">
        <h3>${esc(item.displayName)}</h3>
        ${pill(item.available ? item.result : (item.result || "NOT AVAILABLE"))}
        <p>${esc(evaluatorDetail(item))}</p>
      </article>`).join("")}
    </div>
  </section>`;
}

function renderEvidenceAndAssessment(analysis) {
  const evidence = analysis.evidenceSummary || { validEvaluatorCount: 0, safeEvidencePercent: 0, vulnerabilityEvidencePercent: 0, safeCount: 0, vulnerableCount: 0 };
  const hasEvidence = evidence.validEvaluatorCount > 0;
  const safe = hasEvidence ? `${evidence.safeEvidencePercent}%` : "N/A";
  const vulnerable = hasEvidence ? `${evidence.vulnerabilityEvidencePercent}%` : "N/A";
  const assessment = analysis.assessment?.evidenceState || "NOT_AVAILABLE";

  return `<div class="analysis-evidence-grid">
    <section class="card security-evidence">
      <h2>Security Evidence</h2>
      <p class="muted">Normalized evidence from completed security evaluators.</p>
      <div class="evidence-summary">
        <span>Safe Evidence: <strong>${safe}</strong></span>
        <span>Vulnerability Evidence: <strong>${vulnerable}</strong></span>
      </div>
      <div class="evidence-bar">
        <span class="safe" style="width:${hasEvidence ? evidence.safeEvidencePercent : 0}%"></span>
        <span class="vulnerable" style="width:${hasEvidence ? evidence.vulnerabilityEvidencePercent : 0}%"></span>
      </div>
      <p class="muted evidence-counts">${evidence.safeCount} safe • ${evidence.vulnerableCount} vulnerable</p>
    </section>
    <section class="card analysis-assessment">
      <h2>Assessment</h2>
      <p class="muted">Final security assessment based on evaluator results.</p>
      <div class="assessment-pill-row">${pill(assessment)}</div>
    </section>
  </div>`;
}

function renderStaticFeedbackCard(analysis) {
  const feedback = analysis.learningFeedback;
  if (!feedback) {
    const functionalFail = String(analysis.overallDecision || "").toUpperCase().includes("FAIL");
    return `<section class="card analysis-feedback analysis-static-empty">
      <div class="analysis-card-head">
        <h2>Feedback / Tips</h2>
        ${pill("NOT_RUN")}
      </div>
      <p class="muted">
        ${functionalFail
          ? "Learning feedback is generated after functional tests pass. Fix the failing functional test cases and resubmit."
          : "No automated learning feedback was recorded for this submission."}
      </p>
    </section>`;
  }

  return `<section class="card analysis-feedback">
    <div class="analysis-card-head">
      <h2>Feedback / Tips</h2>
      ${pill(feedback.state)}
    </div>
    <h3>${esc(feedback.title)}</h3>
    <p>${esc(feedback.summary)}</p>
    <p><strong>Next step:</strong> ${esc(feedback.guidance)}</p>
    ${feedback.available ? `<p class="muted">Source: ${esc(feedback.source)}</p>` : ""}
  </section>`;
}

function renderStaticFindingsCard(analysis) {
  const groups = analysis.findings || [];
  if (!groups.length) {
    const hasSecurityEvidence = (analysis.evidenceSummary?.validEvaluatorCount || 0) > 0;
    return `<section class="card analysis-findings analysis-static-empty">
      <div class="analysis-card-head">
        <h2>Security Findings</h2>
        ${pill(hasSecurityEvidence ? "NONE DETECTED" : "NOT_RUN")}
      </div>
      <p class="muted">
        ${hasSecurityEvidence
          ? "No security vulnerabilities or weaknesses were flagged by completed evaluators."
          : "Security findings are unavailable because security evaluators did not complete for this submission."}
      </p>
    </section>`;
  }

  return `<section class="card analysis-findings">
    <div class="analysis-card-head">
      <h2>Security Findings</h2>
      ${pill("FINDINGS DETECTED")}
    </div>
    <div class="findings-list">
      ${groups.map(g => `<div class="finding-group">
        <h3>${esc(g.displayName)}</h3>
        ${g.findings.map(f => `<p>${esc(f.finding)}${f.cwe ? `<br><span class="muted">${esc(f.cwe)}</span>` : ""}</p>`).join("")}
      </div>`).join("")}
    </div>
  </section>`;
}

function renderScoreBreakdown(score) {
  if (!score) {
    return `<section class="card learning-score-breakdown analysis-static-empty">
      <div class="analysis-card-head">
        <h2>Learning Score</h2>
        ${pill("UNAVAILABLE")}
      </div>
      <p class="muted">Score breakdown is unavailable for this submission.</p>
    </section>`;
  }

  const finalLabel = score.verifiedFinalScore == null
    ? `Provisional · ${esc(score.scoreState || "UNVERIFIED")}`
    : `Verified final · ${score.verifiedFinalScore}/100`;
  const outcome = score.finalAssessment || (score.challengeMastered ? "Mastered" : score.challengeCompleted ? "Completed" : "Not completed");
  const reasons = (score.reasons || []).map(r => `<li>${esc(r)}</li>`).join("");

  return `<section class="card learning-score-breakdown">
    <div class="analysis-card-head">
      <h2>Learning Score</h2>
      ${pill(outcome)}
    </div>
    <p class="muted">${finalLabel}</p>
    <div class="score-components">
      <span>Functional <strong>${score.functionalScore ?? "—"}/25</strong></span>
      <span>Security <strong>${score.securityScore ?? "—"}/45</strong></span>
      <span>Understanding <strong>${score.understandingScore ?? "—"}/15</strong></span>
      <span>Independent <strong>${score.independentProblemSolvingScore ?? "—"}/15</strong></span>
    </div>
    <p class="muted">Functional: ${esc(score.functionallyCorrect ? "FUNCTIONALLY_CORRECT" : "NOT_FUNCTIONALLY_CORRECT")} · Security: ${esc(score.securityVerified ? "SECURITY_VERIFIED" : "SECURITY_UNVERIFIED")}</p>
    <p class="muted">Understanding: ${esc(score.understandingAssessmentStatus || "UNASSESSED")} · Independence: ${esc(score.independenceAssessmentStatus || "UNASSESSED")}</p>
    ${reasons ? `<ul class="score-reasons">${reasons}</ul>` : ""}
    <p class="overall-score-line"><strong>Overall: ${score.overallScore}/100</strong></p>
  </section>`;
}

function renderLockedQuizPanel(score, explanation, quiz) {
  const value = quiz?.score ?? score?.understandingScore;
  const text = String(quiz?.answer ?? explanation ?? "").trim();
  const questionHtml = quiz?.question ? `<h3>Question</h3><p>${esc(quiz.question)}</p>` : "";
  const rubricHtml = quiz ? `<div class="feedback-group"><ul>
    <li><strong>Root cause (${esc(quiz.rootCausePoints)}/5):</strong> ${esc(quiz.rootCauseFeedback || "—")}</li>
    <li><strong>Security mechanism (${esc(quiz.mechanismPoints)}/5):</strong> ${esc(quiz.mechanismFeedback || "—")}</li>
    <li><strong>Prevention (${esc(quiz.preventionPoints)}/5):</strong> ${esc(quiz.preventionFeedback || "—")}</li>
  </ul></div>` : "";

  return `<section class="card understanding-panel">
    <div class="analysis-card-head">
      <h2>Vulnerability Understanding Quiz</h2>
      ${pill(value == null ? "UNASSESSED" : `${value}/15`)}
    </div>
    <p class="muted">This assessment is locked because this is a saved submission history record.</p>
    ${questionHtml}
    <h3>Your explanation</h3>
    <p class="submitted-explanation">${esc(text || "No explanation submitted.")}</p>
    ${rubricHtml}
    <p class="muted">Historical learning scores cannot be changed from this page.</p>
  </section>`;
}

function renderActiveQuizPanel(question) {
  return `<section class="card understanding-panel">
    <div class="analysis-card-head">
      <h2>Vulnerability Understanding Quiz</h2>
      ${pill("OPEN")}
    </div>
    <p>${esc(question.question)}</p>
    <ul class="muted">
      <li>${esc(question.rootCauseCriterion)}</li>
      <li>${esc(question.securityMechanismCriterion)}</li>
      <li>${esc(question.preventionCriterion)}</li>
    </ul>
    <label class="field">Your explanation<textarea id="understanding-answer" maxlength="4000" rows="5"></textarea></label>
    <button type="button" class="primary" id="assess-understanding" style="margin-top:10px;">Submit answer</button>
    <div id="understanding-result"><p class="muted">Answer before leaving this analysis. There is one assessment attempt.</p></div>
  </section>`;
}

function understandingResultHtml(result) {
  if (result.status === "UNASSESSED") {
    return `<p class="notice">Understanding assessment is unavailable: ${esc(result.unavailableReason || "please try again later")}</p>`;
  }
  return `<div class="notice success">
    <strong>Understanding: ${esc(result.score)}/15</strong>
    <p>Root cause (${esc(result.rootCausePoints)}/5): ${esc(result.rootCauseFeedback)}</p>
    <p>Security mechanism (${esc(result.mechanismPoints)}/5): ${esc(result.mechanismFeedback)}</p>
    <p>Prevention (${esc(result.preventionPoints)}/5): ${esc(result.preventionFeedback)}</p>
  </div>`;
}

async function copySource(source) {
  const button = $("#copy-submitted-code");
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(source);
    else {
      const area = document.createElement("textarea");
      area.value = source;
      document.body.append(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    if (button) {
      button.textContent = "Copied";
      setTimeout(() => { button.textContent = "Copy Code"; }, 1600);
    }
  } catch {
    if (button) button.textContent = "Copy unavailable";
  }
}

export async function renderAnalysis(id) {
  shell("Loading…", "analysis");
  try {
    const analysis = await api.analysis(id);
    const token = sessionStorage.getItem(assessmentKey(id));
    let question = null;
    if (token) {
      try {
        question = await api.submissionUnderstandingQuestion(id, token);
        state.activeAssessment = { id: String(id), token };
      } catch {
        sessionStorage.removeItem(assessmentKey(id));
        state.activeAssessment = null;
      }
    }

    const quizSection = question
      ? renderActiveQuizPanel(question)
      : renderLockedQuizPanel(analysis.learningScore, analysis.submittedExplanation, analysis.understandingQuiz);

    shell(`<section class="submission-analysis-page">
      <h1 class="page-title analysis-page-title">Submission Analysis</h1>
      <p class="page-intro">Detailed evaluation of this saved submission.</p>
      <div class="analysis-columns">
        <div class="analysis-col-left">
          ${renderChallengeCard(analysis.submissionContext)}
          ${renderSubmittedCodeCard(analysis.submissionContext)}
          ${renderScoreBreakdown(analysis.learningScore)}
        </div>
        <div class="analysis-col-right">
          ${renderDecisionCard(analysis)}
          ${renderEvaluatorsCard(analysis)}
          ${renderEvidenceAndAssessment(analysis)}
          ${renderStaticFeedbackCard(analysis)}
          ${renderStaticFindingsCard(analysis)}
          ${quizSection}
        </div>
      </div>
    </section>`, "analysis");

    $("#copy-submitted-code")?.addEventListener("click", () => copySource(analysis.submissionContext.submittedCode || ""));

    $("#assess-understanding")?.addEventListener("click", async () => {
      const button = $("#assess-understanding");
      const result = $("#understanding-result");
      button.disabled = true;
      try {
        const assessed = await api.assessSubmissionUnderstanding(id, token, $("#understanding-answer").value);
        sessionStorage.removeItem(assessmentKey(id));
        state.activeAssessment = null;
        result.innerHTML = understandingResultHtml(assessed);
        const refreshed = await api.analysis(id);
        const scoreEl = document.querySelector(".learning-score-breakdown");
        if (scoreEl) {
          const holder = document.createElement("div");
          holder.innerHTML = renderScoreBreakdown(refreshed.learningScore);
          scoreEl.replaceWith(holder.firstElementChild);
        }
      } catch (error) {
        result.innerHTML = `<p class="notice error">${esc(error.message)}</p>`;
        button.disabled = false;
      }
    });
  } catch (error) {
    if (!isUnauthorized(error)) {
      shell(`<p class="notice error">${esc(error.message)}</p>`, "analysis");
    }
  }
}
