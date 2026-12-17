import { api } from "../api.js";
import { state } from "../state.js";
import { $, cloneTemplate, esc, go, isUnauthorized, shell } from "../ui.js";

export async function renderHome() {
  shell("Loading…", "home");
  try {
    state.summary = await api.summary();
    const fragment = cloneTemplate("tpl-home");
    shell(fragment, "home");
    const browseBtn = $("#home-browse-btn");
    if (browseBtn) browseBtn.onclick = () => go("challenges");
  } catch (error) {
    if (!isUnauthorized(error)) {
      shell(`<p class="notice error">${esc(error.message)}</p>`, "home");
    }
  }
}
