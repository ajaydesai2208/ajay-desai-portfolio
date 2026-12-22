import { checkFilename } from "../../compact/fixtures.js";

export const initialMail = { day: "2027-05-12", filename: "", letter: null, error: "" };

function nextDate(day) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function mailDate(day) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" })
    .format(new Date(`${day}T00:00:00Z`));
}

export function mailStep(state, action) {
  switch (action.type) {
    case "choose":
      if (state.letter) return state;
      return { ...state, filename: action.filename, error: "" };
    case "schedule": {
      if (state.letter) return state;
      if (!state.filename || !checkFilename(state.filename).accepted) {
        return { ...state, error: "Choose a supported sample file first." };
      }
      const recipient = action.recipient.trim();
      if (!/^[^\s@]+@example\.test$/i.test(recipient)) {
        return { ...state, error: "Use a fictional address ending in @example.test." };
      }
      const date = new Date(`${action.date}T00:00:00Z`);
      if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== action.date || action.date < state.day) {
        return { ...state, error: "Choose today or a future date on the demo clock." };
      }
      return {
        ...state,
        error: "",
        letter: { recipient, date: action.date, filename: state.filename, delivered: false },
      };
    }
    case "advance": {
      const day = action.sameDay ? state.day : nextDate(state.day);
      const letter = state.letter;
      const due = letter && !letter.delivered && letter.date <= day;
      return { ...state, day, letter: due ? { ...letter, delivered: true } : letter };
    }
    default:
      return state;
  }
}
