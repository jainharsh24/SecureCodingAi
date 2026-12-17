import { learningTopics } from "../learning-topics.js";
import { $, esc, shell } from "../ui.js";

function renderTopicCard(topic) {
  const checklistHtml = (topic.checklist || [])
    .map(rule => `<li>${esc(rule)}</li>`)
    .join("");

  return `<article class="card learning-module" id="topic-${esc(topic.id)}">
    <header class="learning-module-head">
      <div>
        <h2>${esc(topic.title)}</h2>
        <p class="learning-lead">${esc(topic.definition)}</p>
      </div>
      <span class="pill">${esc(topic.cwe || "Security Topic")}</span>
    </header>

    <div class="learning-module-body">
      <section class="learning-block">
        <h3>How It Works</h3>
        <p>${esc(topic.overview)}</p>
      </section>

      <div class="learning-two-col">
        <section class="learning-block">
          <h3>Where It Occurs</h3>
          <p>${esc(topic.where)}</p>
        </section>
        <section class="learning-block">
          <h3>Real-World Impact</h3>
          <p>${esc(topic.impact)}</p>
        </section>
      </div>

      <section class="learning-callout">
        <h3>Example Attack Scenario</h3>
        <p>${esc(topic.attackScenario)}</p>
      </section>

      <div class="learning-code-compare">
        <section class="learning-code-box vulnerable-box">
          <h4>Vulnerable Pattern</h4>
          <pre><code>${esc(topic.vulnerableCode || topic.example)}</code></pre>
        </section>
        <section class="learning-code-box secure-box">
          <h4>Secure Fix Pattern</h4>
          <pre><code>${esc(topic.secureCode || topic.principle)}</code></pre>
        </section>
      </div>

      <section class="learning-block">
        <h3>Secure Coding Checklist</h3>
        <p class="learning-principle"><strong>Core rule:</strong> ${esc(topic.principle)}</p>
        ${checklistHtml ? `<ul class="learning-checklist">${checklistHtml}</ul>` : ""}
      </section>
    </div>
  </article>`;
}

export function renderLearningHub() {
  const navChips = learningTopics
    .map(t => `<button type="button" class="secondary learning-chip" data-topic-jump="${esc(t.id)}">${esc(t.title)}</button>`)
    .join("");

  shell(`<section class="learning-page">
    <div class="learning-hero card">
      <h1 class="page-title">Learning Hub</h1>
      <p class="page-intro">In-depth study guides for all 12 injection categories — understand how vulnerabilities happen, how attackers exploit them, and how to write safe Java code.</p>
      <div class="learning-topic-nav" aria-label="Filter or jump to a vulnerability topic">
        <button type="button" class="primary learning-chip active" data-topic-filter="all">All Topics (${learningTopics.length})</button>
        ${navChips}
      </div>
    </div>
    <div class="learning-modules" id="learning-modules-list">
      ${learningTopics.map(renderTopicCard).join("")}
    </div>
  </section>`, "learning");

  const filterBtn = document.querySelector('[data-topic-filter="all"]');
  const jumpButtons = document.querySelectorAll("[data-topic-jump]");

  const showAll = () => {
    $("#learning-modules-list").innerHTML = learningTopics.map(renderTopicCard).join("");
    filterBtn?.classList.replace("secondary", "primary");
    jumpButtons.forEach(b => b.classList.replace("primary", "secondary"));
  };

  filterBtn?.addEventListener("click", showAll);

  jumpButtons.forEach(button => {
    button.addEventListener("click", () => {
      const selected = learningTopics.find(t => t.id === button.dataset.topicJump);
      if (!selected) return;
      $("#learning-modules-list").innerHTML = renderTopicCard(selected);
      filterBtn?.classList.replace("primary", "secondary");
      jumpButtons.forEach(b => b.classList.toggle("primary", b === button));
      jumpButtons.forEach(b => b.classList.toggle("secondary", b !== button));
    });
  });
}
