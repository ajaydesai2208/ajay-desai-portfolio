import assert from "node:assert/strict";
import test from "node:test";
import { advanceDelivery, findRenewalEvidence, initialDelivery } from "../src/flight/field.js";

test("an acknowledged message is confirmed and the next send gets a new ID", () => {
  const sent = advanceDelivery(initialDelivery, false);
  assert.deepEqual(sent, {
    message: 1, attempt: 1, status: "confirmed", retryIn: 0,
  });
  assert.equal(advanceDelivery(sent, false).message, 2);
  assert.equal(initialDelivery.status, "ready");
});

test("a dropped ACK queues the same message with increasing simulated backoff", () => {
  const first = advanceDelivery(initialDelivery, true);
  const retry = advanceDelivery(first, true);

  assert.equal(first.status, "waiting");
  assert.equal(first.retryIn, 1);
  assert.deepEqual(retry, {
    message: first.message, attempt: 2, status: "waiting", retryIn: 2,
  });
});

test("restoring ACKs confirms an already-received message on retry", () => {
  const first = advanceDelivery(initialDelivery, true);
  assert.deepEqual(advanceDelivery(first, false), {
    message: first.message, attempt: 2, status: "confirmed", retryIn: 0,
  });
});

test("the retry limit reports an unconfirmed delivery and permits recovery", () => {
  const first = advanceDelivery(initialDelivery, true);
  const second = advanceDelivery(first, true);
  const exhausted = advanceDelivery(second, true);
  assert.deepEqual(exhausted, {
    message: first.message, attempt: 3, status: "unconfirmed", retryIn: 0,
  });
  assert.deepEqual(advanceDelivery(exhausted, false), {
    message: first.message, attempt: 1, status: "confirmed", retryIn: 0,
  });
});

test("the renewal deadline comes from an exact excerpt with surrounding context", () => {
  const evidence = findRenewalEvidence(true);
  assert.equal(evidence.days, 30);
  assert.equal(evidence.source, "Permit handbook · § 4");
  assert.equal(evidence.highlight, "File a renewal at least 30 calendar days before the permit expires.");
  assert.match(evidence.before, /existing permit number\./);
  assert.match(evidence.after, /filing receipt\./);
  assert.equal(evidence.searched, 2);
});

test("related text without the rule is insufficient, and restoring the rule recovers the answer", () => {
  const evidence = findRenewalEvidence(false);
  assert.equal(evidence.days, null);
  assert.equal(evidence.highlight, "");
  assert.equal(evidence.source, "Intake checklist · Item 2");
  assert.equal(evidence.searched, 1);
  assert.equal(findRenewalEvidence(true).days, 30);
});
