import test from "node:test";
import assert from "node:assert/strict";
import { historyProject } from "../src/sections/projectHistory.js";

test("only Work-owned history can restore a project title", () => {
  for (const hash of ["", "#projects", "#finsight"]) {
    assert.equal(historyProject(hash, { project: "finsight" }), "finsight");
    assert.equal(historyProject(hash, null), undefined);
  }
  assert.equal(historyProject("#contact", {project:"finsight"}), undefined);
  assert.equal(historyProject("#about", {project:"finsight"}), undefined);
});
