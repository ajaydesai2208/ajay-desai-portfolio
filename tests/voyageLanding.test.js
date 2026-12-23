import assert from "node:assert/strict";
import test from "node:test";
import { axis, orbit, passage } from "../src/sections/flightMotion.js";

test("the banking courier clears the phone reading column and viewport edge", () => {
  for (const width of [320, 375, 390, 430]) {
    const gutter = width * .06;
    const { edge, span, pitch } = passage(gutter);
    assert.ok(span >= 25);
    assert.equal(pitch, 1);
    const bank = .36 * .32 + .05;
    const radius = span * 1.17 * (.5 * Math.sin(bank) + .16 * Math.cos(bank));
    assert.ok(edge - span * .022 > radius);
    assert.ok(gutter - edge - span * .044 > radius);
  }
});

test("free flight stays within the final panorama and clear of station and EVA", () => {
  for (const [width, height] of [[320, 240], [390, 346], [768, 440], [1440, 396], [1920, 475]]) {
    for (let seed = 0; seed < Math.PI * 2; seed += .3) {
      for (let t = 0; t < 54; t += .1) {
        const { x, y, size } = orbit(t, width, height, seed);
        const radius = size / 2;
        assert.ok(y > radius && y + radius < height);
        assert.ok(x - radius > width * (width < 760 ? .38 : .34));
        assert.ok(x + radius < width * .78);
      }
    }
  }
});

test("the captured ship registers to a moving port and releases from its last position", () => {
  const x = axis();
  x.follow(300, .02, 11, 500);
  for (const port of [302, 306, 308, 335]) {
    assert.equal(x.follow(port, .02, 35, 500, 1), port);
  }
  assert.equal(x.follow(335, .02, 11, 500), 335);
  const released = x.follow(400, .02, 11, 500);
  assert.ok(released > 335 && released < 345);
});
