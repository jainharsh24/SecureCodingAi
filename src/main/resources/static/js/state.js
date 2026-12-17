export const state = {
  user: null,
  challenges: [],
  summary: null,
  history: [],
  active: null,
  activeAssessment: null
};

export function isAdmin() {
  return state.user?.role === "ADMIN";
}
