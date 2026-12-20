import test from "node:test";
import assert from "node:assert/strict";
import { searchClips } from "../src/flight/feed.js";
import { myProjects, experiences } from "../src/constants/index.js";

test("clip search uses updated titles, ignores prompt text and resets without mutating fixtures", () => {
  assert.equal(searchClips("  solaR", "").length, 1);
  assert.equal(searchClips("solar", "Nightfall").length, 0);
  assert.equal(searchClips("night", "Nightfall")[0].title, "Nightfall");
  assert.deepEqual(searchClips("river", ""), []);
  assert.equal(searchClips("", "  ")[0].title, "Solar drift");
  assert.equal(searchClips("", "").length, 2);
});
test("every portfolio destination is unique and legal research links to the Syracuse role", () => {
  const links = new Set(myProjects.map(project => project.href));
  assert.equal(links.size, myProjects.length);
  assert.ok(links.has("#" + experiences.find(item => item.job === "Syracuse University").anchor));
  for (const repo of ["vaaj", "lapchat", "AI_Investment_Agent", "FinsightAI", "feedback-insights"]) {
    assert.ok(links.has("https://github.com/ajaydesai2208/" + repo));
  }
});
