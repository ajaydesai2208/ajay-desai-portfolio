import { strict as assert } from "node:assert";
import test from "node:test";
import { searchTitles } from "../src/studies/featured-model.js";
import { initialCase, questions, readCase, updateCase } from "../src/products/shelf/legal-model.js";
import { animeShortlist, initialAnime, updateAnime } from "../src/products/shelf/anime-model.js";
import { canPlayClip, initialFeed, shouldPauseClip, updateFeed } from "../src/products/shelf/vaaj-model.js";

test("a typed permit question opens evidence and preserves its exact context", () => {
  assert.equal(readCase(initialCase).pages.length, 3);
  const state = updateCase(initialCase, { type: "ask", value: "  How many days before my permit expires should I file? " });
  const { inspected, supportingPage, evidence } = readCase(state);
  assert.equal(inspected, supportingPage);
  assert.equal(inspected.title, "Permit handbook");
  assert.equal(evidence.days, 30);
  assert.equal(evidence.highlight, "File a renewal at least 30 calendar days before the permit expires.");
  assert.equal(evidence.before + evidence.highlight + evidence.after,
    inspected.before + inspected.evidence + inspected.after);
});

test("the case file opens individual pages and recovers evidence when the handbook returns", () => {
  let state = updateCase(initialCase, { type: "ask", value: questions.deadline });
  state = updateCase(state, { type: "inspect", title: "Filing receipt" });
  assert.equal(readCase(state).inspected.title, "Filing receipt");
  assert.equal(readCase(state).evidence.days, 30);
  state = updateCase(state, { type: "handbook" });
  assert.equal(state.question, "deadline");
  assert.equal(readCase(state).pages.length, 2);
  assert.equal(readCase(state).evidence, null);
  assert.equal(readCase(state).inspected.title, "Intake checklist");
  state = updateCase(state, { type: "handbook" });
  assert.equal(readCase(state).inspected.title, "Permit handbook");
  assert.equal(readCase(state).evidence.days, 30);
});

test("unsupported and blank questions cannot reuse a previous renewal answer", () => {
  const supported = updateCase(initialCase, { type: "ask", value: questions.deadline });
  for (const value of [
    questions.fees,
    "When is my parking permit due?",
    "When does my permit expire?",
    "What happens if I file after the permit expires?",
    "When are renewal fees due?",
  ]) {
    const state = updateCase(supported, { type: "ask", value });
    assert.equal(readCase(state).evidence, null);
    assert.equal(readCase(state).pages.length, 3);
  }
  assert.equal(updateCase(initialCase, { type: "ask", value: "  " }), initialCase);
});

test("the authored anime ranking changes only when Paper Signal crosses the cutoff", () => {
  const rate = (state, id, value) => updateAnime(state, { type: "rate", id, value });
  const submit = (state) => updateAnime(state, { type: "submit" });
  const opening = submit(initialAnime);
  const garden = submit(rate(opening, "garden", "1"));
  const relay = submit(rate(garden, "relay", "1"));
  assert.deepEqual(relay.submitted, { signal: "9", garden: "1", relay: "1" });
  assert.deepEqual(animeShortlist(garden), animeShortlist(opening));
  assert.deepEqual(animeShortlist(relay), animeShortlist(opening));
  const atCutoff = submit(rate(relay, "signal", "8"));
  const belowCutoff = submit(rate(relay, "signal", "7"));
  assert.deepEqual(animeShortlist(atCutoff).map(({ id }) => id), ["a", "b", "c"]);
  assert.deepEqual(animeShortlist(belowCutoff).map(({ id }) => id), ["c", "b", "a"]);
});

test("title searches close the current Vaaj clip and ignore prompt words", () => {
  const [solar, valley] = searchTitles("");
  let state = updateFeed(initialFeed, { type: "open", video: valley.video });
  assert.equal(state.selected, valley.video);
  state = updateFeed(state, { type: "search", value: " solar " });
  assert.equal(state.selected, null);
  assert.deepEqual(searchTitles(state.query), [solar]);
  assert.equal(updateFeed(state, { type: "open", video: valley.video }), state);
  state = updateFeed(state, { type: "search", value: "explorer" });
  assert.deepEqual(searchTitles(state.query), []);
  state = updateFeed(state, { type: "search", value: "" });
  assert.deepEqual(searchTitles(state.query), [solar, valley]);
});

test("media recovery preserves the selected clip and ignores events from the other clip", () => {
  const [solar, valley] = searchTitles("");
  let state = updateFeed(initialFeed, { type: "open", video: solar.video });
  state = updateFeed(state, { type: "failed", video: solar.video });
  assert.equal(state.playback, "failed");
  assert.equal(updateFeed(state, { type: "ready", video: solar.video }), state);
  assert.equal(updateFeed(state, { type: "failed", video: valley.video }), state);
  state = updateFeed(state, { type: "retry" });
  state = updateFeed(state, { type: "playing", video: solar.video });
  assert.equal(state.selected, solar.video);
  assert.equal(state.playback, "playing");
  state = updateFeed(state, { type: "close" });
  assert.deepEqual(state, initialFeed);
  assert.ok(canPlayClip(true, false));
  assert.ok(!canPlayClip(false, false));
  assert.ok(!canPlayClip(true, true));
  assert.ok(!shouldPauseClip(true, false, false));
  assert.ok(shouldPauseClip(true, true, false));
  assert.ok(shouldPauseClip(false, false, false));
  assert.ok(shouldPauseClip(true, false, true));
});

test("anime ratings recover from blanks and reject values outside the whole-number scale", () => {
  assert.deepEqual(animeShortlist(initialAnime), []);
  const rate = (value) => updateAnime(initialAnime, { type: "rate", id: "signal", value });
  for (const value of ["", "0", "11", "8.5"]) {
    const next = updateAnime(rate(value), { type: "submit" });
    assert.deepEqual(next.invalid, ["signal"]);
    assert.equal(next.submitted, null);
  }
  const submitted = updateAnime(rate("10"), { type: "submit" });
  assert.deepEqual(submitted.invalid, []);
  assert.equal(submitted.submitted.signal, "10");
});

test("the anime shortlist keeps identities and stable ties after a new rating submission", () => {
  const sorted = (state, value) => animeShortlist(updateAnime(state, { type: "sort", value }));
  const ids = (tiles) => tiles.map(({ id }) => id);
  const initial = updateAnime(initialAnime, { type: "submit" });
  const first = sorted(initial, "rank");
  assert.deepEqual(ids(first), ["a", "b", "c"]);
  assert.deepEqual(ids(sorted(initial, "episodes")), ["b", "a", "c"]);
  assert.deepEqual(ids(sorted(initial, "members")), ["c", "a", "b"]);
  const edited = updateAnime(initial, { type: "rate", id: "signal", value: "6" });
  assert.deepEqual(ids(animeShortlist(edited)), ids(first));
  const resubmitted = updateAnime(edited, { type: "submit" });
  assert.deepEqual(ids(sorted(resubmitted, "episodes")), ["b", "c", "a"]);
  assert.deepEqual(ids(sorted(resubmitted, "rank")), ["c", "b", "a"]);
  for (const tile of sorted(resubmitted, "members")) {
    assert.equal(tile, first.find(({ id }) => id === tile.id));
  }
});
