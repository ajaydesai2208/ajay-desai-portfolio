import { searchTitles } from "../../studies/featured-model.js";

export const initialFeed = { query: "", selected: null, playback: "ready" };

export function updateFeed(state, event) {
  switch (event.type) {
    case "search":
      return { query: event.value.trim(), selected: null, playback: "ready" };
    case "open":
      if (!searchTitles(state.query).some(({ video }) => video === event.video)) return state;
      return { ...state, selected: event.video, playback: "ready" };
    case "close":
      return { ...state, selected: null, playback: "ready" };
    case "retry":
      return state.playback === "failed" ? { ...state, playback: "ready" } : state;
    case "playing":
    case "ready":
    case "failed":
      if (event.video !== state.selected) return state;
      if (state.playback === "failed" && event.type !== "failed") return state;
      return { ...state, playback: event.type };
    default:
      return state;
  }
}

export function canPlayClip(active, hidden) {
  return active && !hidden;
}

export function shouldPauseClip(active, paused, hidden) {
  return paused || !canPlayClip(active, hidden);
}
