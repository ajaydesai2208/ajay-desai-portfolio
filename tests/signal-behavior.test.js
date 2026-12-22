import assert from "node:assert/strict";
import test from "node:test";
import { initialChat, updateChat } from "../src/products/signal/lapchat-model.js";
import { initialReview, readReview, updateReview } from "../src/products/signal/feedback-model.js";

const link = (state, value) => updateChat(state, { type: "link", value });
const draft = (state, value) => updateChat(state, { type: "draft", value });
const send = (state) => updateChat(state, { type: "send" });
const advance = (state) => updateChat(state, { type: "advance" });
const tick = (state) => updateChat(state, { type: "tick" });

test("an editable message retains its text and ID when retry replaces an ACK-lost receipt", () => {
  const waiting = send(draft(link(initialChat, "lost"), "  Ready at the gate.  "));
  assert.equal(waiting.sent, "Ready at the gate.");
  assert.equal(waiting.draft, "");
  assert.equal(waiting.wire.phase, "pending");
  assert.equal(waiting.wire.received, 1);
  assert.equal(waiting.lastLink, "lost");

  const restored = link(draft(waiting, "Next message"), "online");
  assert.equal(send(restored), restored);
  assert.equal(restored.wire.phase, "pending");

  const halfway = tick(restored);
  assert.equal(halfway.remaining, 500);
  const confirmed = tick(halfway);
  assert.equal(confirmed.wire.phase, "delivered");
  assert.equal(confirmed.wire.message, waiting.wire.message);
  assert.equal(confirmed.wire.received, 2);
  assert.equal(confirmed.wire.broadcasts, 2);
  assert.equal(confirmed.sent, waiting.sent);
  assert.equal(confirmed.draft, "Next message");
  assert.equal(confirmed.remaining, 0);
  assert.equal(send(confirmed).wire.message, waiting.wire.message + 1);
});

test("reconnecting an offline send leaves the receiver empty until the queued retry", () => {
  const waiting = send(link(initialChat, "offline"));
  const restored = link(waiting, "online");
  assert.equal(restored.wire.received, 0);
  assert.equal(restored.lastLink, "offline");
  const delivered = advance(restored);
  assert.equal(delivered.wire.received, 1);
  assert.equal(delivered.wire.phase, "delivered");
  assert.equal(delivered.lastLink, "online");
});

test("the sixth retry schedules a separate failure check, and reconnection leaves failure visible", () => {
  let state = send(link(initialChat, "offline"));
  for (const wait of [1000, 2000, 4000, 8000, 16000, 32000]) {
    state = advance(state);
    assert.equal(state.wire.phase, "pending");
    assert.equal(state.remaining, wait);
  }
  assert.equal(state.wire.broadcasts, 7);
  const failed = advance(state);
  assert.equal(failed.wire.phase, "failed");
  assert.equal(failed.wire.broadcasts, 7);
  assert.equal(failed.wire.received, 0);
  const restored = link(failed, "online");
  assert.equal(tick(restored), restored);
  assert.equal(send(draft(restored, "   ")).wire.phase, "failed");
});

const review = (state, type, id) => updateReview(state, { type, id });

test("search comparison recovers exactly the missing request while the quote and other scores hold", () => {
  assert.equal(readReview(initialReview).scores, null);
  const missed = review(initialReview, "reveal");
  const baseline = readReview(missed);
  assert.equal(baseline.comment.excerpt, "Search keeps timing out. Please let me save my filters.");
  assert.deepEqual(baseline.scores.map(({ score }) => score), [1, 1, 0]);
  assert.deepEqual(baseline.extracted.requests, []);
  const complete = review(missed, "compare");
  const corrected = readReview(complete);
  assert.equal(corrected.comment, baseline.comment);
  assert.deepEqual(corrected.scores.slice(0, 2), baseline.scores.slice(0, 2));
  assert.equal(corrected.scores[2].score, 1);
  assert.deepEqual(corrected.extracted.requests, ["Save filters"]);
  assert.deepEqual(review(complete, "compare"), missed);
});

test("triaging another inbox item clears the comparison and scores empty request fixtures honestly", () => {
  const complete = review(review(initialReview, "reveal"), "compare");
  const setup = review(complete, "select", "setup");
  assert.equal(readReview(setup).scores, null);
  const score = readReview(review(setup, "reveal")).scores[2];
  assert.deepEqual(score, { label: "Requests", count: 0, matched: 0, score: 1 });
  const exported = readReview(review(review(setup, "select", "export"), "reveal"));
  assert.deepEqual(exported.extracted.requests, ["Add CSV export"]);
  assert.equal(exported.scores[2].score, 1);
  assert.deepEqual(review(setup, "select", "search"), initialReview);
});
