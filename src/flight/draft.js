import { contactEmail } from "../constants/index.js";

export function emailDraft({ name, email, message }) {
  const fields = [name, email, message].map(value => value.trim());
  if (!fields.every(Boolean)) return null;
  const [from, reply, note] = fields;
  return `mailto:${contactEmail}?subject=${encodeURIComponent("Portfolio enquiry from " + from)}&body=${encodeURIComponent([note, "", from, reply].join("\r\n"))}`;
}
