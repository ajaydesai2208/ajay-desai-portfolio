export function historyProject(hash, state) {
  if (hash === "" || hash === "#projects") return state?.project;
  return hash.slice(1) === state?.project ? state.project : undefined;
}

export function historyProofOrigin(state, visit) {
  const origin = state?.proofOrigin;
  return visit && origin?.visit === visit ? origin : undefined;
}
