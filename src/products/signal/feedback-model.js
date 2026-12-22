import { feedbackCases } from "../../flight/studies.js";
import { compareExtraction } from "../../studies/featured-model.js";

export const feedbackInbox = [
  { id: "search", topic: "Search", excerpt: feedbackCases[0].message, evidence: "save my filters", sentiment: "Negative", theme: "Search", request: "Save filters" },
  { id: "export", topic: "Exports", excerpt: "Please add CSV export.", evidence: "CSV export", sentiment: "Neutral", theme: "Exports", request: "Add CSV export" },
  { id: "setup", topic: "Onboarding", excerpt: "Setup was easy.", sentiment: "Positive", theme: "Onboarding" },
];

export const initialReview = { id: feedbackInbox[0].id, view: "quote" };

export function updateReview(state, action) {
  switch (action.type) {
    case "select":
      return state.id === action.id ? state : { id: action.id, view: "quote" };
    case "reveal":
      return { ...state, view: state.view === "quote" ? "baseline" : "quote" };
    case "compare":
      return { ...state, view: state.view === "complete" ? "baseline" : "complete" };
    default:
      return state;
  }
}

export function readReview({ id, view }) {
  const comment = feedbackInbox.find((entry) => entry.id === id);
  const baseline = id === "search" ? [] : [comment.request].filter(Boolean);
  const expected = { sentiment: comment.sentiment, themes: [comment.theme], requests: [comment.request].filter(Boolean) };
  const extracted = { ...expected, requests: view === "complete" ? expected.requests : baseline };

  return {
    comment,
    extracted,
    scores: view === "quote" ? null : compareExtraction(expected, extracted),
  };
}
