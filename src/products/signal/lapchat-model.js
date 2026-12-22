import { initialLink, retryDelays, updateLink } from "../../studies/featured-model.js";

export const demoMessage = "Meet at the side door.";
export const maxRetries = retryDelays.length - 1;
export const retrySpeed = 4;
export const clockTick = 125;

export const initialChat = {
  wire: { ...initialLink, link: "online" },
  draft: demoMessage,
  sent: "",
  remaining: 0,
  lastLink: null,
};

function transmit(state, wire) {
  return {
    ...state,
    wire,
    remaining: wire.phase === "pending" ? retryDelays[wire.retries] * 1000 : 0,
    lastLink: wire.link,
  };
}

export function updateChat(state, action) {
  switch (action.type) {
    case "draft":
      return { ...state, draft: action.value };
    case "link":
      return { ...state, wire: updateLink(state.wire, action) };
    case "send": {
      const sent = state.draft.trim();
      if (!sent || state.wire.phase === "pending") return state;
      return transmit({ ...state, sent, draft: "" }, updateLink(state.wire, action));
    }
    case "tick":
    case "advance": {
      if (state.wire.phase !== "pending") return state;
      const remaining = action.type === "advance" ? 0 : state.remaining - clockTick * retrySpeed;
      if (remaining > 0) return { ...state, remaining };
      const wire = updateLink(state.wire, { type: "advance" });
      if (wire.phase === "failed") return { ...state, wire, remaining: 0 };
      return transmit(state, wire);
    }
    default:
      return state;
  }
}
