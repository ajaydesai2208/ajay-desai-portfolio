import test from "node:test";
import assert from "node:assert/strict";
import { comparison } from "../src/flight/studies.js";
import {
  compareExtraction, initialLink, legalEvidence, positionSize, retryDelays,
  searchTitles, spending, updateLink,
} from "../src/studies/featured-model.js";

test("Finsight ignores TX-01 on sync and preserves the total through both rule previews", () => {
  assert.equal(spending("ready").total, 46);
  assert.deepEqual(spending("category"), {
    total: 54,
    totals: { Groceries: 34, Shopping: 20, Books: 0 },
    skipped: ["TX-01"],
  });
  assert.deepEqual(spending("merchant").totals, { Groceries: 34, Shopping: 0, Books: 20 });
  assert.equal(spending("merchant").total, 54);
  assert.equal(spending("hypothetical").total, 66);
  assert.equal(spending("category").total, 54);
});

test("FinQuant shares one chart epoch but sizes against the selected stop", () => {
  assert.deepEqual(comparison(true).map(({ values }) => values[0]), [100, 100]);
  assert.deepEqual(comparison(true).map(({ change }) => change), [16.7, 5]);
  assert.equal(positionSize(10000, 100, 5, "Balanced", "summary").shares, 20);
  const wider = positionSize(10000, 100, 6, "Balanced", "summary");
  assert.equal(wider.shares, 16);
  assert.equal(wider.exposure, 96);
  assert.equal(positionSize(0, 100, 5, "Balanced", "summary"), null);
});

test("FinQuant sizing summary has a one-share minimum and trade plan can return zero", () => {
  assert.equal(positionSize(500, 100, 10, "Balanced", "summary").shares, 1);
  assert.equal(positionSize(500, 100, 10, "Balanced", "summary").exposure, 10);
  assert.equal(positionSize(500, 100, 10, "Balanced", "plan").shares, 0);
  assert.equal(positionSize(500, 100, 20, "Balanced", "plan").percent, 12);
  assert.equal(positionSize(500, 100, 0.5, "Balanced", "plan").percent, 1);
});

const setLink = (state, value) => updateLink(state, { type: "link", value });
const send = (state) => updateLink(state, { type: "send" });
const advance = (state) => updateLink(state, { type: "advance" });

test("Lapchat broadcasts immediately, retries six times, then fails on the next due tick", () => {
  assert.deepEqual(retryDelays, [1, 1, 2, 4, 8, 16, 32]);
  let state = send(initialLink);
  assert.equal(state.phase, "pending");
  assert.equal(state.broadcasts, 1);
  assert.equal(send(state), state);
  for (let count = 1; count <= 6; count += 1) {
    state = advance(state);
    assert.equal(state.retries, count);
    assert.equal(state.phase, "pending");
    assert.equal(state.message, 1);
  }
  state = advance(state);
  assert.equal(state.phase, "failed");
  assert.equal(state.broadcasts, 7);
  assert.equal(state.received, 0);
  assert.equal(advance(setLink(state, "online")).phase, "failed");
});

test("Lapchat receives the same message again and confirms only after a retry with the ACK path restored", () => {
  let state = send(setLink(initialLink, "lost"));
  assert.equal(state.received, 1);
  state = setLink(state, "online");
  assert.equal(state.phase, "pending");
  state = advance(state);
  assert.equal(state.phase, "delivered");
  assert.equal(state.message, 1);
  assert.equal(state.received, 2);
  assert.equal(send(state).message, 2);
});

test("Legal sample distinguishes a vanished rule and an unsupported question", () => {
  assert.match(legalEvidence("deadline", true).supportingPage.evidence, /30 calendar days/);
  assert.equal(legalEvidence("deadline", false).supportingPage, undefined);
  assert.equal(legalEvidence("fees", true).supportingPage, undefined);
  assert.equal(legalEvidence(null, true).supportingPage, undefined);
});

test("Feedback checks separate sentiment, theme token overlap and the 30% request threshold", () => {
  const expected = { sentiment: "negative", themes: ["Search filters"], requests: ["Save search filters"] };
  const actual = { sentiment: "negative", themes: ["Search timeout"], requests: [] };
  const scores = (target, output) => compareExtraction(target, output).map(({ score }) => score);
  assert.deepEqual(scores(expected, actual), [1, 1, 0]);
  assert.deepEqual(scores(expected, { ...actual, requests: ["SAVE"] }), [1, 1, 1]);
  assert.deepEqual(scores({ ...expected, requests: ["Save search history filters"] }, { ...actual, requests: ["save"] }), [1, 1, 0]);
  assert.deepEqual(scores({ ...expected, themes: [], requests: [] }, actual), [1, 1, 1]);
  assert.deepEqual(scores({ ...expected, requests: [] }, { ...actual, requests: ["save"] }), [1, 1, 0]);
});

test("Vaaj matches title text only and clearing restores both original videos", () => {
  assert.deepEqual(searchTitles("  SoLaR ").map(({ video }) => video), ["/film/Solar.mp4"]);
  assert.deepEqual(searchTitles("valley").map(({ video }) => video), ["/film/Valley.mp4"]);
  assert.deepEqual(searchTitles("explorer"), []);
  assert.deepEqual(searchTitles("").map(({ video }) => video), ["/film/Solar.mp4", "/film/Valley.mp4"]);
});
