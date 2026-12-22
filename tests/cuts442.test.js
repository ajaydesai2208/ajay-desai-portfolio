import test from "node:test";
import assert from "node:assert/strict";
import { contour, materialPair } from "../src/sections/cutMaterials.js";

const route = "finsight finquant lapchat legal feedback vaaj fridge findash flight files chat anime".split(" ");

test("each adjacent cut, including wraparound, returns the same anchors in reverse", () => {
  for (const [i, from] of route.entries()) {
    const to = route[(i + 1) % route.length];
    const pair = materialPair(from, to);
    assert.deepEqual(pair.map(([slug]) => slug), [from, to]);
    assert.deepEqual(materialPair(to, from), [...pair].reverse());
    for (const [, , , selector] of pair) assert.ok(selector?.trim());
  }
});

test("chooser jumps, unknown fragments and reselection have no invented material pair", () => {
  for (const [i, from] of route.entries()) {
    for (const [j, to] of route.entries()) {
      if (![1, route.length - 1].includes(Math.abs(i - j))) {
        assert.equal(materialPair(from, to), undefined);
      }
    }
    assert.equal(materialPair("unknown", from), undefined);
  }
});


test("the cut follows the stage when scroll or viewport origin changes", () => {
  const pose = (x, y, shape) => contour(shape,
    { left: x + 20, top: y + 30, width: 96, height: 60 },
    { left: x, top: y, width: 320 });
  for (const shape of ["ticket", "disc", "envelope", "paper"]) {
    const points = pose(0, 0, shape);
    assert.equal(points.length, 12);
    assert.deepEqual(points, pose(415, -840, shape));
    assert.ok(points.every(([x, y]) => x >= 20 && x <= 116 && y >= 30 && y <= 90));
  }
  assert.notDeepEqual(pose(0, 0, "paper"), pose(0, 0, "ticket"));
});
