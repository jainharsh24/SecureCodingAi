import { api } from "../api.js";
import { state } from "../state.js";
import { $, esc, isUnauthorized, shell, signOut } from "../ui.js";

export async function renderProfile() {
  shell("Loading…", "profile");
  try {
    state.summary = await api.summary();
    const s = state.summary;

    shell(`<h1 class="page-title">Profile</h1>
      <div class="grid two">
        <section class="card">
          <h2>Account details</h2>
          <p><strong>Name:</strong> ${esc(s.name)}</p>
          <p><strong>Username:</strong> ${esc(s.username || "—")}</p>
          <p><strong>Email:</strong> ${esc(s.email)}</p>
          <p><strong>Challenges solved:</strong> ${s.challengesSolved}</p>
        </section>
        <section class="card">
          <h2>Settings</h2>
          <form id="username-form">
            <label class="field">Username<input name="username" value="${esc(s.username || "")}" minlength="3" maxlength="60" pattern="[A-Za-z0-9._-]+" required></label>
            <button class="secondary" style="margin-top:10px;">Update username</button>
          </form>
          <form id="pass-form" style="margin-top:18px;">
            <label class="field">Current password<input name="current" type="password" required></label>
            <label class="field">New password<input name="next" type="password" minlength="12" required></label>
            <button class="secondary" style="margin-top:10px;">Change password</button>
          </form>
          <div id="msg" class="notice hidden"></div>
          <button type="button" id="out" class="link-button" style="margin-top:14px;">Sign out</button>
        </section>
      </div>`, "profile");

    const showMessage = (text, ok = true) => {
      const msg = $("#msg");
      msg.className = `notice ${ok ? "success" : "error"}`;
      msg.textContent = text;
    };

    $("#username-form").onsubmit = async event => {
      event.preventDefault();
      try {
        state.summary = await api.profile({ username: new FormData(event.target).get("username") });
        showMessage("Username updated.");
      } catch (error) {
        showMessage(error.message, false);
      }
    };

    $("#pass-form").onsubmit = async event => {
      event.preventDefault();
      const formData = new FormData(event.target);
      try {
        await api.password(formData.get("current"), formData.get("next"));
        showMessage("Password updated.");
        event.target.reset();
      } catch (error) {
        showMessage(error.message, false);
      }
    };

    $("#out").onclick = signOut;
  } catch (error) {
    if (!isUnauthorized(error)) {
      shell(`<p class="notice error">${esc(error.message)}</p>`, "profile");
    }
  }
}
