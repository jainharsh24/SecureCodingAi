import { api, store } from "../api.js";
import { state } from "../state.js";
import { bindThemeToggles } from "../theme.js";
import { $, cloneTemplate } from "../ui.js";

export function renderAuth(mode = "login", onAuthenticated = () => {}) {
  const isLogin = mode === "login";
  const appRoot = $("#app");
  appRoot.replaceChildren(cloneTemplate("tpl-auth"));
  bindThemeToggles(appRoot);

  appRoot.querySelector("[data-auth-title]").textContent = isLogin ? "Welcome back" : "Create account";
  appRoot.querySelector("[data-auth-submit]").textContent = isLogin ? "Sign in" : "Register";
  appRoot.querySelector("#auth-switch").textContent = isLogin ? "Register" : "Sign in";

  const nameField = appRoot.querySelector("[data-name-field]");
  const nameInput = nameField.querySelector("input");
  nameField.classList.toggle("hidden", isLogin);
  nameInput.required = !isLogin;

  const form = appRoot.querySelector("#auth-form");
  form.querySelector('input[name="password"]').minLength = isLogin ? 1 : 12;

  appRoot.querySelector("#auth-switch").onclick = () => {
    renderAuth(isLogin ? "register" : "login", onAuthenticated);
  };

  const note = appRoot.querySelector("#auth-note");
  form.onsubmit = async event => {
    event.preventDefault();
    const formData = new FormData(event.target);
    note.className = "notice hidden";
    note.textContent = "";

    try {
      const user = isLogin
        ? await api.login(formData.get("email"), formData.get("password"))
        : await api.register(formData.get("name"), formData.get("email"), formData.get("password"));

      if (!isLogin) {
        note.className = "notice success";
        note.textContent = "Registered. Please sign in.";
        return;
      }

      store.save(user);
      state.user = user;
      if (user.role === "ADMIN") {
        location.replace("/admin.html");
        return;
      }
      history.replaceState({}, "", "#/home");
      onAuthenticated();
    } catch (error) {
      note.className = "notice error";
      note.textContent = error.message;
    }
  };
}
