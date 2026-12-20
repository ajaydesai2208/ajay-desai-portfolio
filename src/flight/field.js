export const initialDelivery = {
  message: 0,
  attempt: 0,
  status: "ready",
  retryIn: 0,
};

export const deliveryAttemptLimit = 3;

export function advanceDelivery(delivery, dropAck) {
  const retrying = delivery.status === "waiting";
  const sameMessage = retrying || delivery.status === "unconfirmed";
  const attempt = retrying ? delivery.attempt + 1 : 1;
  const status = !dropAck ? "confirmed" : attempt === deliveryAttemptLimit ? "unconfirmed" : "waiting";

  return {
    message: sameMessage ? delivery.message : delivery.message + 1,
    attempt,
    status,
    retryIn: status === "waiting" ? 2 ** (attempt - 1) : 0,
  };
}

const renewalRule = {
  source: "Permit handbook · § 4",
  text: "Renewals use the existing permit number. File a renewal at least 30 calendar days before the permit expires. Keep the filing receipt.",
};

const intakeChecklist = {
  source: "Intake checklist · Item 2",
  text: "Include the existing permit number and a contact address with every renewal.",
};

export function findRenewalEvidence(includeRule) {
  const corpus = includeRule ? [renewalRule, intakeChecklist] : [intakeChecklist];

  for (const { source, text } of corpus) {
    const match = /\b[^.!?]*?\b(\d+) calendar days before the permit expires\./i.exec(text);
    if (match) {
      return {
        source,
        before: text.slice(0, match.index),
        highlight: match[0],
        after: text.slice(match.index + match[0].length),
        days: Number(match[1]),
        searched: corpus.length,
      };
    }
  }

  return {
    source: intakeChecklist.source,
    before: intakeChecklist.text,
    highlight: "",
    after: "",
    days: null,
    searched: corpus.length,
  };
}
