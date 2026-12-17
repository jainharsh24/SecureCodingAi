import { learningTopics } from "../learning-topics.js";
import { esc, shell } from "../ui.js";

export function renderLearningHub() {
  const cards = learningTopics.map(topic => `<article class="card learning-card">
    <h2>${esc(topic.title)}</h2>
    <dl>
      <dt>What it is</dt><dd>${esc(topic.definition)}</dd>
      <dt>Where it occurs</dt><dd>${esc(topic.where)}</dd>
      <dt>Simple example</dt><dd><code>${esc(topic.example)}</code></dd>
      <dt>Impact</dt><dd>${esc(topic.impact)}</dd>
      <dt>Secure coding principle</dt><dd>${esc(topic.principle)}</dd>
    </dl>
  </article>`).join("");

  shell(`<section class="learning-page">
    <h1 class="page-title">Learning Hub</h1>
    <p class="page-intro">Learn the fundamentals behind every injection challenge before you start coding.</p>
    <div class="grid two learning-grid">${cards}</div>
  </section>`, "learning");
}
