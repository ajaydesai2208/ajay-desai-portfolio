export const address = "127.0.0.1:5050";
export const initialTerminal = {
  phase: "stopped", client: [], server: [], pending: [], next: 0, exit: "",
};

function transmission(state, who, message) {
  const date = new Date(Date.UTC(2027, 5, 18, 10, 42, state.next));
  return { id: state.next, who, message, time: date.toISOString().slice(0, 19).replace("T", " ") };
}

export function terminalStep(state, action) {
  const { phase, pending } = state;
  if (action.type === "start" && (phase === "stopped" || phase === "closed")) {
    return { ...initialTerminal, phase: "listening" };
  }
  if (action.type === "connect" && phase === "listening") return { ...state, phase: "prompt" };

  if (action.type === "client" && (phase === "prompt" || phase === "server-exited")) {
    if (action.text.toLowerCase() === "bye") {
      return { ...state, phase: "closed", client: [], server: [], pending: [], exit: "client" };
    }
    if (phase === "server-exited") {
      return { ...state, phase: "closed", client: [], pending: [], exit: "server" };
    }
    const line = transmission(state, "Riley", action.text);
    return {
      ...state,
      phase: pending.length ? "prompt" : "waiting",
      client: [...state.client, line, ...pending.slice(0, 1)],
      server: [...state.server, line],
      pending: pending.slice(1),
      next: state.next + 1,
    };
  }
  if (action.type === "server" && (phase === "prompt" || phase === "waiting")) {
    if (action.text.toLowerCase() === "bye") {
      return phase === "waiting"
        ? { ...state, phase: "closed", client: [], pending: [], exit: "server" }
        : { ...state, phase: "server-exited", pending: [], exit: "server" };
    }
    const line = transmission(state, "Sam", action.text);
    return phase === "waiting"
      ? { ...state, phase: "prompt", client: [...state.client, line], server: [...state.server, line], next: state.next + 1 }
      : { ...state, server: [...state.server, line], pending: [...pending, line], next: state.next + 1 };
  }
  return state;
}
