import { legalEvidence } from "../../studies/featured-model.js";
import { findRenewalEvidence } from "../../flight/field.js";

export const questions = {
  deadline: "When is my renewal due?",
  fees: "How much does renewal cost?",
};

export const initialCase = { inquiry: "", question: null, includeHandbook: true, inspection: null };

function classifyInquiry(inquiry) {
  const question = inquiry.toLowerCase().replace(/[’']/g, "").replace(/[^a-z\d]+/g, " ").trim();
  const renewal = /\brenew(?:s|al|als|ing)?\b/.test(question);
  const filingBeforeExpiry = /\bexpir\w*\b/.test(question)
    && /\b(fil(?:e|ing)|apply|application|submit|submission)\b/.test(question);
  const deadline = /\b(when|deadline|due)\b|\b(how (early|soon|long|far|many days)|days before)\b/.test(question);
  const unrelated = /\b(cost\w*|fee\w*|price|pay|waiv\w*|late|appeal\w*|penalt\w*|after|grace|first|new|initial)\b/.test(question);
  return (renewal || filingBeforeExpiry) && deadline && !unrelated ? "deadline" : "unsupported";
}

export function updateCase(state, event) {
  switch (event.type) {
    case "ask": {
      const inquiry = event.value.trim();
      if (!inquiry) return state;
      return { ...state, inquiry, question: classifyInquiry(inquiry), inspection: null };
    }
    case "handbook":
      return { ...state, includeHandbook: !state.includeHandbook, inspection: null };
    case "inspect":
      return { ...state, inspection: event.title };
    default:
      return state;
  }
}

export function readCase(state) {
  const { pages, supportingPage } = legalEvidence(state.question, state.includeHandbook);
  const evidence = supportingPage ? findRenewalEvidence(true) : null;
  const inspected = pages.find(({ title }) => title === state.inspection) ?? supportingPage ?? pages[0];
  return { pages, supportingPage, evidence, inspected };
}
