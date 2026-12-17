const THEME_STORAGE_KEY = "scai-theme";

export function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function applyTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage quota or private browsing errors
  }
  syncThemeToggleButtons();
  return next;
}

export function toggleTheme() {
  return applyTheme(currentTheme() === "dark" ? "light" : "dark");
}

export function syncThemeToggleButtons() {
  const dark = currentTheme() === "dark";
  document.querySelectorAll("[data-theme-toggle]").forEach(button => {
    button.textContent = dark ? "☀ Day" : "🌙 Night";
    button.setAttribute("aria-label", dark ? "Switch to day theme" : "Switch to night theme");
    button.setAttribute("aria-pressed", String(dark));
    button.title = dark ? "Switch to Day Mode" : "Switch to Night Mode";
  });
}

export function bindThemeToggles(root = document) {
  syncThemeToggleButtons();
  root.querySelectorAll("[data-theme-toggle]").forEach(button => {
    button.onclick = () => toggleTheme();
  });
}

export function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    saved = null;
  }
  applyTheme(saved === "dark" ? "dark" : "light");
}
