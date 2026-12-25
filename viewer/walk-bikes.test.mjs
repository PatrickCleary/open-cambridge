import test from "node:test";
import assert from "node:assert/strict";
import { placeRow, roadway, docked, badgeText, bikeGeometry, dockGeometry, pillarGeometry, DOCK_FT } from "./walk-bikes.js";
import { createNavigator } from "./navigation.mjs";

// One street running east along y = 0. Path points are in tenths of a foot.
const nav = createNavigator([["Main St", [-5000, 0, 5000, 0], 2, 1, 2]]);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + " is not " + b);

test("a row runs along its street with the street on its left", () => {
  const north = placeRow(nav, [0, 30], 19), south = placeRow(nav, [0, -30], 19);
  assert.deepEqual(north.at, [0, 30]);
  // Local +z, where the bikes are, is to the right of the heading: away from the street on both sides.
  const right = r => [Math.cos(r.heading), -Math.sin(r.heading)];
  near(right(north)[1], 1);
  near(right(south)[1], -1);
});

// Main St is 40 feet wide, with a 30-foot side street running north from x = 0 to 30.
const road = roadway([[[-5000, -200, 5000, -200, 5000, 200, -5000, 200]], [[0, 0, 300, 0, 300, 3000, 0, 3000]]]);

test("road outlines are read in tenths of a foot, holes included", () => {
  assert.ok(road(-100, 0) && road(15, 250));
  assert.ok(!road(-100, 25) && !road(600, 0));
  const ring = roadway([[[0, 0, 1000, 0, 1000, 1000, 0, 1000], [400, 400, 600, 400, 600, 600, 400, 600]]]);
  assert.ok(ring(10, 10) && !ring(50, 50));
});

test("a row reported in the road moves to the nearest curb and leaves others alone", () => {
  const open = () => false;
  // The curb is at 20 feet and a row is 6 feet deep. The search steps by a foot.
  const { at: [, north] } = placeRow(nav, [-200, 3], 19, open, road), { at: [, south] } = placeRow(nav, [-200, -3], 19, open, road);
  assert.ok(north >= 17 && north <= 18 && south <= -17 && south >= -18, north + " " + south);
  assert.deepEqual(placeRow(nav, [-200, 30], 19, open, road).at, [-200, 30]);
});

test("a row slides clear of a side street", () => {
  const row = placeRow(nav, [-15, 10], 19, () => false, road);
  assert.equal(row.hits, 0);
  assert.ok(row.at[0] + (19 * DOCK_FT) / 2 <= DOCK_FT, "ends before the corner");
});

test("a row slides or turns to stay out of buildings, and never turns into the street", () => {
  const wall = (x, y) => x > 20 && y > 20;   // a building to the east
  const slid = placeRow(nav, [0, 30], 19, wall);
  assert.equal(slid.hits, 0);
  assert.ok(slid.at[0] < 0);
  const alley = (x, y) => Math.abs(x) > 6 && y > 20;   // only a narrow gap between two buildings
  const main = roadway([[[-5000, -200, 5000, -200, 5000, 200, -5000, 200]]]);
  const turned = placeRow(nav, [0, 60], 19, alley, main);
  assert.equal(turned.hits, 0);
  near(Math.abs(Math.cos(turned.heading)), 1);
  const edge = (19 * DOCK_FT) / 2;
  assert.ok(turned.at[1] - edge >= 20 - DOCK_FT);
});

test("a station far from any street still has a place", () => {
  assert.deepEqual(placeRow(nav, [0, 3000], 19).at, [0, 3000]);
});

test("bikes fill the docks, out of service last, and none are drawn without a report", () => {
  const now = Date.now(), s = { capacity: 10, bikes: 6, broken: 2, measured: now };
  assert.deepEqual(docked(s, now), { docks: 10, ready: 6, broken: 2 });
  assert.deepEqual(docked({ ...s, bikes: 9, broken: 4 }, now), { docks: 10, ready: 9, broken: 1 });
  assert.deepEqual(docked({ ...s, measured: null }, now), { docks: 10, ready: 0, broken: 0 });
  assert.equal(badgeText(s, now), "6");
  assert.equal(badgeText({ ...s, bikes: 0 }, now), "0");
  assert.equal(badgeText({ ...s, measured: null }, now), "?");
});

test("bikes, docks and pillars have real-world sizes", () => {
  const size = g => {
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    assert.ok(min.y >= -1e-6);
    return [max.x - min.x, max.y, max.z - min.z];
  };
  const [width, height, length] = size(bikeGeometry("#1769aa"));
  assert.ok(width < DOCK_FT && height > 3.5 && height < 4.5 && length > 5 && length < 6.5, [width, height, length].join());
  assert.equal(size(dockGeometry())[0], DOCK_FT);
  assert.ok(size(pillarGeometry())[1] < 8.5);
});
