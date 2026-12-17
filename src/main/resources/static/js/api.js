export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export const store = {
  token: () => sessionStorage.getItem("scai-token"),
  user: () => {
    try {
      return JSON.parse(sessionStorage.getItem("scai-user") || "null");
    } catch {
      return null;
    }
  },
  save: user => {
    if (user?.token) sessionStorage.setItem("scai-token", user.token);
    sessionStorage.setItem("scai-user", JSON.stringify(user));
  },
  clear: () => {
    sessionStorage.removeItem("scai-token");
    sessionStorage.removeItem("scai-user");
  }
};

export const assessmentKey = id => `scai-assessment-session-${id}`;

async function request(url, options = {}) {
  const token = store.token();
  const response = await fetch(url, {
    credentials: "omit",
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!response.ok) {
    throw new ApiError(body?.detail || body?.message || `Request failed (${response.status})`, response.status);
  }
  return body;
}

export const api = {
  r: request,
  login: (email, password) => request("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (name, email, password) => request("/api/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) }),
  me: () => request("/api/auth/me"),
  challenges: () => request("/challenges"),
  challenge: id => request(`/challenges/${id}`),
  hints: id => request(`/challenges/${id}/hints`),
  viewHint: (id, level) => request(`/challenges/${id}/hints/${level}/view`, { method: "POST" }),
  submit: (id, sourceCode) => request(`/challenges/${id}/submissions`, { method: "POST", body: JSON.stringify({ sourceCode }) }),
  summary: () => request("/api/student/summary"),
  history: () => request("/api/student/history"),
  attempts: id => request(`/api/student/challenges/${id}/attempts`),
  analytics: () => request("/api/student/analytics"),
  analysis: id => request(`/submissions/${id}/analysis`),
  profile: payload => request("/api/student/profile", {
    method: "PUT",
    body: JSON.stringify(typeof payload === "string" ? { name: payload } : payload)
  }),
  password: (currentPassword, newPassword) => request("/api/student/password", {
    method: "PUT",
    body: JSON.stringify({ currentPassword, newPassword })
  }),
  submissionUnderstandingQuestion: (id, token) => request(`/api/student/submissions/${id}/understanding-question`, {
    method: "GET",
    headers: { "X-Assessment-Session": token }
  }),
  assessSubmissionUnderstanding: (id, token, answer) => request(`/api/student/submissions/${id}/understanding-assessments`, {
    method: "POST",
    headers: { "X-Assessment-Session": token },
    body: JSON.stringify({ answer })
  }),
  closeSubmissionUnderstanding: (id, token) => request(`/api/student/submissions/${id}/understanding-session/close`, {
    method: "POST",
    headers: { "X-Assessment-Session": token }
  }),
  users: () => request("/api/admin/users"),
  createUser: payload => request("/api/admin/users", { method: "POST", body: JSON.stringify(payload) }),
  updateUser: (id, payload) => request(`/api/admin/users/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteUser: id => request(`/api/admin/users/${id}`, { method: "DELETE" }),
  createChallenge: payload => request("/challenges", { method: "POST", body: JSON.stringify(payload) }),
  updateChallenge: (id, payload) => request(`/challenges/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteChallenge: id => request(`/challenges/${id}`, { method: "DELETE" })
};
