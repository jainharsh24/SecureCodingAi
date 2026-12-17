import { api } from "../api.js";
import { state } from "../state.js";
import { $, esc, isUnauthorized, signOut } from "../ui.js";

function initialsFor(name, email) {
  const source = String(name || email || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

function drawerMarkup(summary) {
  const name = summary?.name || state.user?.name || "Student";
  const username = summary?.username || state.user?.username || "—";
  const email = summary?.email || state.user?.email || "—";
  const solved = summary?.challengesSolved ?? 0;
  const total = summary?.totalSubmissions ?? 0;

  return `<div class="profile-drawer-backdrop" id="profile-drawer-backdrop" role="presentation">
    <aside class="profile-drawer" id="profile-drawer" role="dialog" aria-modal="true" aria-labelledby="profile-drawer-title">
      <header class="profile-drawer-header">
        <h2 id="profile-drawer-title">Profile &amp; Settings</h2>
        <button type="button" class="secondary profile-close-btn" id="profile-drawer-close" aria-label="Close profile panel">Close ×</button>
      </header>

      <div class="profile-drawer-body">
        <!-- Upper Section: Name, Username, Email -->
        <section class="card profile-identity-card">
          <div class="profile-identity-top">
            <div class="profile-avatar" aria-hidden="true">${esc(initialsFor(name, email))}</div>
            <div class="profile-identity-meta">
              <h3 data-profile-name>${esc(name)}</h3>
              <p class="muted" data-profile-handle>@${esc(username)}</p>
            </div>
          </div>

          <dl class="profile-info-list">
            <div>
              <dt>Name</dt>
              <dd data-profile-name-val>${esc(name)}</dd>
            </div>
            <div>
              <dt>Username</dt>
              <dd data-profile-username-val>${esc(username)}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>${esc(email)}</dd>
            </div>
          </dl>

          <div class="profile-stats-row">
            <span><strong>${esc(solved)}</strong> Solved</span>
            <span><strong>${esc(total)}</strong> Submissions</span>
          </div>
        </section>

        <!-- Lower Section: Username & Password Settings -->
        <section class="card profile-settings-card">
          <h3>Account Settings</h3>

          <form id="profile-username-form" class="profile-settings-form">
            <label class="field">
              Update Username
              <input name="username" value="${esc(username === "—" ? "" : username)}" minlength="3" maxlength="60" pattern="[A-Za-z0-9._-]+" required>
            </label>
            <small class="muted">3–60 characters (letters, digits, '.', '_', '-').</small>
            <button type="submit" class="secondary">Save Username</button>
          </form>

          <hr class="profile-divider">

          <form id="profile-password-form" class="profile-settings-form">
            <label class="field">
              Current Password
              <input name="currentPassword" type="password" required>
            </label>
            <label class="field">
              New Password
              <input name="newPassword" type="password" minlength="12" required>
            </label>
            <button type="submit" class="primary">Change Password</button>
          </form>

          <div id="profile-drawer-msg" class="notice hidden" role="status"></div>
        </section>
      </div>

      <footer class="profile-drawer-footer">
        <button type="button" class="danger" id="profile-drawer-logout">Sign out</button>
      </footer>
    </aside>
  </div>`;
}

export function closeProfileDrawer() {
  const backdrop = $("#profile-drawer-backdrop");
  if (!backdrop) return;
  backdrop.classList.remove("open");
  setTimeout(() => backdrop.remove(), 220);
}

export async function openProfileDrawer() {
  const existing = $("#profile-drawer-backdrop");
  if (existing) existing.remove();

  try {
    state.summary = await api.summary();
  } catch (error) {
    if (isUnauthorized(error)) return;
  }

  const container = document.createElement("div");
  container.innerHTML = drawerMarkup(state.summary);
  const backdrop = container.firstElementChild;
  document.body.append(backdrop);

  requestAnimationFrame(() => {
    backdrop.classList.add("open");
  });

  const showMessage = (text, ok = true) => {
    const msg = $("#profile-drawer-msg");
    if (!msg) return;
    msg.className = `notice ${ok ? "success" : "error"}`;
    msg.textContent = text;
  };

  const close = () => {
    closeProfileDrawer();
    document.removeEventListener("keydown", onEsc);
  };

  const onEsc = event => {
    if (event.key === "Escape") close();
  };

  document.addEventListener("keydown", onEsc);
  $("#profile-drawer-close").onclick = close;
  backdrop.addEventListener("click", event => {
    if (event.target === backdrop) close();
  });

  $("#profile-username-form").onsubmit = async event => {
    event.preventDefault();
    const formData = new FormData(event.target);
    try {
      const updated = await api.profile({ username: formData.get("username") });
      state.summary = updated;
      if (state.user) state.user.username = updated.username;
      backdrop.querySelector("[data-profile-handle]").textContent = `@${updated.username}`;
      backdrop.querySelector("[data-profile-username-val]").textContent = updated.username;
      showMessage("Username updated successfully.");
    } catch (error) {
      if (!isUnauthorized(error)) showMessage(error.message, false);
    }
  };

  $("#profile-password-form").onsubmit = async event => {
    event.preventDefault();
    const formData = new FormData(event.target);
    try {
      await api.password(formData.get("currentPassword"), formData.get("newPassword"));
      showMessage("Password updated successfully.");
      event.target.reset();
    } catch (error) {
      if (!isUnauthorized(error)) showMessage(error.message, false);
    }
  };

  $("#profile-drawer-logout").onclick = () => {
    close();
    signOut();
  };
}
