import { api, assessmentKey, store } from "./api.js";
import { state } from "./state.js";
import { bindThemeToggles } from "./theme.js";

export const $ = selector => document.querySelector(selector);

export function esc(value) {
  return String(value ?? "").replace(/[&<>'"]/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;"
  }[c]));
}

export function cloneTemplate(id) {
  const tpl = document.getElementById(id);
  return tpl ? tpl.content.cloneNode(true) : document.createDocumentFragment();
}

export function pill(value) {
  const text = String(value || "—");
  const tone = /PASS|SAFE|SOLVED|ASSESSED|VERIFIED|MASTERED|COMPLETED/.test(text)
    ? "pass"
    : /FAIL|VULNERABLE|ERROR|TARGETED/.test(text)
      ? "fail"
      : /CONFLICT|UNCERTAIN/.test(text)
        ? "warning"
        : "gray";
  return `<span class="pill ${tone}">${esc(text)}</span>`;
}

export function catalogNumber(challenge) {
  return challenge.catalogNumber ?? challenge.challengeNumber;
}

export function formatSubmittedAt(value) {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

let routerHandler = () => {};
let authRenderer = () => {};
let profileDrawerHandler = () => {};
let dropdownDocumentListenersBound = false;

export function registerNavigation(onRoute, onAuth, onProfile = () => {}) {
  routerHandler = onRoute;
  authRenderer = onAuth;
  profileDrawerHandler = onProfile;
}

export async function closeActiveAssessment() {
  const current = state.activeAssessment;
  if (!current) return;
  state.activeAssessment = null;
  sessionStorage.removeItem(assessmentKey(current.id));
  try {
    await api.closeSubmissionUnderstanding(current.id, current.token);
  } catch (error) {
    console.warn("Assessment session close was not confirmed", error);
  }
}

export function go(page) {
  if (page === "profile") {
    profileDrawerHandler();
    return;
  }
  if (state.activeAssessment && !page.startsWith(`analysis/${state.activeAssessment.id}/`)) {
    closeActiveAssessment();
  }
  history.pushState({}, "", `#/${page}`);
  routerHandler();
}

export function signOut() {
  store.clear();
  state.user = null;
  state.summary = null;
  authRenderer();
}

export function isUnauthorized(error) {
  if (error?.status === 401) {
    signOut();
    return true;
  }
  return false;
}

const NAV_ITEMS = [
  ["home", "Home"],
  ["challenges", "Challenges"],
  ["learning", "Learning Hub"],
  ["analytics", "Analytics"],
  ["history", "Submission History"],
  ["profile", "Profile"]
];

export function shell(content, activePage) {
  const appRoot = $("#app");
  appRoot.replaceChildren(cloneTemplate("tpl-shell"));

  const navContainer = appRoot.querySelector(".app-nav");
  navContainer.innerHTML = NAV_ITEMS
    .map(([key, label]) => `<button type="button" data-go="${key}" class="${activePage === key ? "active" : ""}">${label}</button>`)
    .join("");

  const displayName = state.summary?.name || state.user?.name || state.user?.email || "Student";
  const userButton = appRoot.querySelector(".navbar-user");
  userButton.textContent = displayName;

  const pageMount = appRoot.querySelector(".page");
  if (typeof content === "string") {
    pageMount.innerHTML = content;
  } else if (content instanceof Node) {
    pageMount.replaceChildren(content);
  }

  appRoot.querySelectorAll("[data-go]").forEach(btn => {
    btn.onclick = () => go(btn.dataset.go);
  });

  const toggle = appRoot.querySelector(".nav-toggle");
  toggle.onclick = () => {
    const open = navContainer.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  };

  const dropdown = appRoot.querySelector(".navbar-dropdown");
  const closeMenu = () => {
    dropdown?.classList.add("hidden");
    userButton?.setAttribute("aria-expanded", "false");
  };

  userButton.onclick = event => {
    event.stopPropagation();
    const isHidden = dropdown.classList.toggle("hidden");
    userButton.setAttribute("aria-expanded", String(!isHidden));
  };

  dropdown.onclick = event => {
    const action = event.target.dataset.navbarAction;
    if (action === "profile") go("profile");
    if (action === "logout") signOut();
    closeMenu();
  };

  if (!dropdownDocumentListenersBound) {
    dropdownDocumentListenersBound = true;
    document.addEventListener("click", () => {
      document.querySelector(".navbar-dropdown")?.classList.add("hidden");
      document.querySelector(".navbar-user")?.setAttribute("aria-expanded", "false");
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        document.querySelector(".navbar-dropdown")?.classList.add("hidden");
        document.querySelector(".navbar-user")?.setAttribute("aria-expanded", "false");
      }
    });
  }

  bindThemeToggles(appRoot);
}
