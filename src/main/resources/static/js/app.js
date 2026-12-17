import { api, store } from "./api.js";
import { state, isAdmin } from "./state.js";
import { initTheme } from "./theme.js";
import { closeActiveAssessment, registerNavigation, signOut } from "./ui.js";
import { renderAuth } from "./pages/auth.js";
import { renderHome } from "./pages/home.js";
import { renderChallenges } from "./pages/challenges.js";
import { renderEditor } from "./pages/editor.js";
import { renderLearningHub } from "./pages/learning.js";
import { renderAnalytics } from "./pages/analytics.js";
import { renderHistory } from "./pages/history.js";
import { renderAnalysis } from "./pages/analysis.js";
import { openProfileDrawer } from "./pages/profile.js";

function route() {
  if (!state.user) {
    renderAuth("login", route);
    return;
  }
  if (isAdmin()) {
    location.replace("/admin.html");
    return;
  }
  const [page, id] = (location.hash.slice(2) || "home").split("/");
  if (page === "profile") {
    history.replaceState({}, "", "#/home");
    renderHome().then(() => openProfileDrawer());
    return;
  }
  if (page === "analysis") {
    renderAnalysis(id);
    return;
  }
  const handlers = {
    home: renderHome,
    challenges: renderChallenges,
    learning: renderLearningHub,
    analytics: renderAnalytics,
    history: renderHistory,
    challenge: () => renderEditor(id)
  };
  (handlers[page] || renderHome)();
}

registerNavigation(route, () => renderAuth("login", route), openProfileDrawer);

async function restoreSession() {
  initTheme();
  if (!store.token()) {
    renderAuth("login", route);
    return;
  }
  try {
    state.user = await api.me();
    route();
  } catch {
    signOut();
  }
}

window.addEventListener("pagehide", () => {
  if (state.activeAssessment) {
    api.closeSubmissionUnderstanding(state.activeAssessment.id, state.activeAssessment.token);
  }
});

window.addEventListener("popstate", () => {
  if (state.activeAssessment && !location.hash.startsWith(`#/analysis/${state.activeAssessment.id}/`)) {
    closeActiveAssessment();
  }
  route();
});

window.addEventListener("hashchange", route);

restoreSession();
