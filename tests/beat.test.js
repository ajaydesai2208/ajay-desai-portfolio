import test from "node:test";
import assert from "node:assert/strict";
import { beatAt, crossing } from "../src/beat.js";

test("camera reverses without history or overshoot", () => {
  const path = [1400, 940, 615, 290, -600];
  const expected = [0, 0, .5, 1, 1];
  for (const i of [0,1,2,3,4,3,2,1,0]) assert.ok(Math.abs(beatAt(path[i], 1000) - expected[i]) < .0001);
});
test("only a forward crossing cues the score", () => {
  assert.equal(crossing(450,470,1000,1000), true);
  for (const from of [null,0,460,470,500]) assert.equal(crossing(from,470,1000,1000), false);
});
