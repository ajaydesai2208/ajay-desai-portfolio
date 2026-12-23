import assert from "node:assert/strict";
import test from "node:test";
import { around, attitude, axis, docking, recoil } from "../src/sections/flightMotion.js";

test("the latch holds, releases before separation and permits a second approach", () => {
  const dock = docking();
  const locked = { approach: 1, alignment: 1, closure: 1, capture: 1 };
  for (let i = 0; i < 500; i++) dock(0, .02);
  assert.deepEqual(dock(20, .02), locked);
  assert.deepEqual(dock(86, 0), locked);
  const opening = dock(86, .05);
  assert.ok(opening.capture > 0 && opening.capture < 1);
  assert.equal(opening.closure, 1);
  for (let i = 0; i < 6; i++) dock(86, .05);
  const retreat = dock(86, .05);
  assert.equal(retreat.capture, 0);
  assert.equal(retreat.alignment, 1);
  assert.ok(retreat.closure < 1 && retreat.closure > 0);
  assert.ok(dock(0, .05).closure > retreat.closure);
  for (let i = 0; i < 60; i++) dock(0, .05);
  assert.deepEqual(dock(0, .05), locked);
  for (let i = 0; i < 30; i++) dock(86, .05);
  assert.equal(dock(86, .05).approach, 0);
});

test("motion coasts through reversal and stays bounded after large jumps", () => {
  for (const width of [390, 1440]) {
    const x = axis();
    const follow = target => x.follow(target, 1 / 60, 11, width * 1.18);
    follow(0);
    const start = follow(width);
    assert.ok(follow(0) > start);
    for (let i = 0; i < 120; i++) follow(0);
    assert.ok(Math.abs(follow(0)) < .01);
    assert.ok(follow(width * 10) < width * .02);
  }
});

test("yaw takes the short path across the angle seam", () => {
  const heading = Math.PI - .01;
  const next = around(.01 - Math.PI, heading);
  assert.ok(Math.abs(next - heading - .02) < 1e-8);
});

test("an idle visit releases automatically for a complete orbit before reacquisition", () => {
  const advance = docking();
  const at = Array.from({ length: 6000 }, () => advance(0, .01));
  assert.equal(at[900].capture, 1);
  assert.ok(at.slice(1800, 5400).every(sample => sample.approach === 0));
  assert.ok(at[5900].approach > 0);
});

test("yaw limits angular acceleration even on a full reversal", () => {
  const yaw = axis();
  yaw.follow(0, 0, 8, 3.4);
  for (let frame = 0; frame < 120; frame++) {
    const speed = yaw.speed;
    yaw.follow(frame < 30 ? 3 : -1, 1 / 60, 8, 3.4, 0, 15);
    assert.ok(Math.abs(yaw.speed - speed) <= .250001);
    assert.ok(Math.abs(yaw.speed) <= 3.4);
  }
});

test("jets coast, brake in the opposite direction and shut off at contact", () => {
  const controls = attitude();
  const step = (turn, vy, lock = 0) => controls(.02, 0, turn, 0, vy, 100, lock, lock);
  const start = step(1, 80);
  assert.ok(start.torque > 0 && start.lateral > 0);
  for (let i = 0; i < 30; i++) step(1, 80);
  const coast = step(1, 80);
  assert.ok(coast.torque < .001 && coast.lateral < .001 && coast.roll > 0);
  const brake = step(0, 0);
  assert.ok(brake.torque < 0 && brake.lateral < 0 && brake.roll > 0);
  const locked = step(0, -100, 1);
  assert.ok(!locked.torque && !locked.lateral && !locked.roll);
  assert.ok(attitude()(.02, Math.PI / 2, 0, 80, 0, 100, 0, 0).lateral < 0);
});

test("the station reacts once to contact and stays settled through release", () => {
  const move = recoil();
  assert.equal(move(.01, .02), 0);
  assert.ok(move(.1, .1) > 0);
  assert.ok(move(.6, .3) < 0);
  assert.ok(!move(1, .7));
  assert.ok(!move(.5, .1));
  assert.ok(!move(0, .1));
});
