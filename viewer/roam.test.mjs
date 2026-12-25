import test from "node:test";
import assert from "node:assert/strict";
import { alongPath, bearing, createWalls, look, rejoin } from "./roam.mjs";
import { placeFor, promenade } from "./places.mjs";

const close = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, a + " ≠ " + b));
const keys = (...k) => new Set(k);
const block = (ring, kind = "BLDG") => ({
  2: kind, 3: [[ring.map((v) => v * 10)]],
  box: [0, 1].map((k) => Math.min(...ring.filter((_, i) => i % 2 === k)))
    .concat([0, 1].map((k) => Math.max(...ring.filter((_, i) => i % 2 === k)))),
});
const square = [10, -20, 50, -20, 50, 20, 10, 20];

test("WASD follows the camera at any heading", () => {
  close(bearing(keys("w"), 0), [0, 1]);
  close(bearing(keys("w"), Math.PI / 2), [1, 0]);
  close(bearing(keys("w"), Math.PI), [0, -1]);
  close(bearing(keys("s"), Math.PI / 2), [-1, 0]);
  close(bearing(keys("d"), 0), [1, 0]);
  close(bearing(keys("a"), Math.PI), [1, 0]);
  close(bearing(keys("w", "d"), 0), [Math.SQRT1_2, Math.SQRT1_2]);
  close(bearing(keys("ArrowUp"), Math.PI / 2), [1, 0]);
  assert.equal(bearing(keys("w", "s"), 1), null);
  assert.equal(bearing(keys("ArrowLeft"), 1), null);
});

test("captured mouse travel turns with the hand and stops at the pitch limits", () => {
  const view = { yaw: 0, tilt: 0 };
  assert.ok(look(view, 100, 0).yaw > 0);
  assert.ok(look(view, 0, -100).tilt > 0);
  assert.equal(look(view, 0, -1e5).tilt, 1.32);
  assert.equal(look(view, 0, 1e5).tilt, -1.05);
});

test("walls stop a walker, let them slide and cannot be skipped at speed", () => {
  const walls = createWalls([block(square)]);
  close(walls.move(0, 0, 5, 0), [5, 0]);
  close(walls.move(0, 0, 100, 0), [8, 0]);
  const slid = walls.move(0, 0, 14, 10);
  close(slid, [8, 10]);
  const past = walls.move(8, 0, 1, 40);
  assert.ok(past[1] > 38);
  assert.ok(!walls.inside(...past));
});

test("walkers can leave a footprint, and overhead walkways never block", () => {
  close(createWalls([block(square)]).move(30, 0, -25, 0), [5, 0]);
  close(createWalls([block(square, "OVHD-WALKWAY")]).move(0, 0, 60, 0), [60, 0]);
});

test("a guided path runs whichever way the camera points", () => {
  const path = promenade(placeFor("hampshire")),
    { yaw } = path.sample(20);
  assert.equal(alongPath(path, 20, bearing(keys("w"), yaw)), 1);
  assert.equal(alongPath(path, 20, bearing(keys("w"), yaw + Math.PI)), -1);
  assert.equal(alongPath(path, 20, bearing(keys("s"), yaw)), -1);
});

test("returning to Walk never steps through a building to reach a clear street", () => {
  const walls = createWalls([block(square)]), rail = { x: 0, y: 0 };
  for (const step of [100, 1]) {
    let foot = [60, 0];
    for (let i = 0; i < 10; i++) {
      const result = rejoin(walls, foot, rail, step);
      assert.equal(result.feet, 0);
      assert.ok(result.foot[0] >= 52 - 1e-6);
      foot = result.foot;
    }
    assert.equal(rejoin(walls, foot, rail, step).blocked, true);
  }
  assert.deepEqual(rejoin(walls, [3, 4], rail, -28), { foot: null, feet: -23 });
});

test("forward and reverse stay consistent through Central Square's first bend", () => {
  const path = promenade(placeFor("central"));
  for (let d = 0; d <= path.length; d += 0.5) {
    const { yaw } = path.sample(d);
    assert.equal(alongPath(path, d, bearing(keys("w"), yaw)), 1);
    assert.equal(alongPath(path, d, bearing(keys("s"), yaw)), -1);
    assert.equal(alongPath(path, d, bearing(keys("w"), yaw + Math.PI)), -1);
  }
});
