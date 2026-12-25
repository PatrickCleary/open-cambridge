import test from "node:test";
import assert from "node:assert/strict";
import { parseStations, reporting, bikeCard, bikeFeed, bikesLayer, STATIONS_URL, SILENT_MS, BIKES_EVERY_MS } from "./bikes.js";
import { LIVE_EVERY_MS } from "./rail.js";

const now = Date.now();
const place = (id, more) => ({ station_id: id, name: "Station " + id, lon: -71.1, lat: 42.37, region_id: "8", capacity: 19, ...more });
const report = (id, more) => ({ station_id: id, num_bikes_available: 7, num_ebikes_available: 2, num_bikes_disabled: 1,
  num_docks_available: 11, is_installed: 1, is_renting: 1, is_returning: 1, last_reported: Math.floor(now / 1000) - 120, ...more });
const parse = (places, reports) => parseStations({ data: { stations: places } }, { data: { stations: reports } });

test("stations join their counts, in Cambridge and in service only", () => {
  const stations = parse([place("a"), place("boston", { region_id: "10" }), place("gone"), place("quiet")],
    [report("a"), report("boston"), report("gone", { is_installed: 0 })]);
  assert.deepEqual(stations.map(s => s.id), ["a", "quiet"]);
  const [a, quiet] = stations;
  assert.deepEqual([a.bikes, a.ebikes, a.broken, a.docks, a.capacity], [7, 2, 1, 11, 19]);
  assert.ok(a.at.every(Number.isFinite));
  assert.equal(reporting(quiet, now), false, "no report is not a count of zero");
});

test("a card gives bikes, electric bikes, open docks and the report time", () => {
  const [s] = parse([place("a")], [report("a")]);
  const card = bikeCard(s, now);
  assert.equal(card.title, "Station a");
  assert.match(card.lines[0], /^7 bikes \(2 electric\) · 11 open docks · /);
  assert.deepEqual(card.lines.slice(1), ["1 bike out of service"]);
  const [one] = parse([place("a")], [report("a", { num_bikes_available: 1, num_ebikes_available: 0, num_bikes_disabled: 0,
    num_docks_available: 1, is_renting: 0, is_returning: 0 })]);
  assert.match(bikeCard(one, now).lines[0], /^1 bike · 1 open dock · /);
  assert.deepEqual(bikeCard(one, now).lines.slice(1), ["Not renting now", "Not taking returns now"]);
});

test("a station that stopped reporting shows no count, not zero bikes", () => {
  const old = Math.floor((now - SILENT_MS) / 1000) - 60;
  const [s] = parse([place("a")], [report("a", { num_bikes_available: 0, num_bikes_disabled: 13, last_reported: old })]);
  assert.equal(reporting(s, now), false);
  const text = bikeCard(s, now).lines.join(" ");
  assert.match(text, /^No count since /);
  assert.doesNotMatch(text, /0 bikes|out of service/);
  // The feed's placeholder for a station that never reported is one day after 1970.
  const [never] = parse([place("a")], [report("a", { last_reported: 86400 })]);
  assert.equal(bikeCard(never, now).lines[0], "No current count");
});

test("counts are read every minute, places once, and a failed read keeps places without counts", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const asked = [], updates = [];
  let fail = false;
  const feed = bikeFeed((stations, error) => updates.push([stations, error]), async url => {
    asked.push(url === STATIONS_URL ? "places" : "counts");
    if (fail) throw Error("offline");
    return { data: { stations: [url === STATIONS_URL ? place("a") : report("a")] } };
  });
  await feed.start();
  assert.deepEqual(asked, ["places", "counts"]);
  assert.equal(updates[0][0][0].bikes, 7);
  fail = true;
  t.mock.timers.tick(BIKES_EVERY_MS - 1);
  await settle();
  assert.equal(asked.length, 2);
  t.mock.timers.tick(1);
  await settle();
  assert.deepEqual(asked, ["places", "counts", "counts"]);
  assert.equal(updates[1][1], "offline");
  assert.deepEqual(updates[1][0][0].at, updates[0][0][0].at);
  assert.equal(reporting(updates[1][0][0]), false);
  fail = false;
  t.mock.timers.tick(LIVE_EVERY_MS);   // sooner after a failure
  await settle();
  assert.equal(updates[2][1], null);
  assert.equal(reporting(updates[2][0][0]), true);
  feed.stop();
  t.mock.timers.tick(BIKES_EVERY_MS * 2);
  await settle();
  assert.equal(asked.length, 4, "nothing is requested once hidden");
});

test("the map finds the nearest station under the pointer and totals only known counts", () => {
  const layer = bikesLayer(), noop = () => {};
  const [a, b, silent] = parse([place("a"), place("b"), place("c")], [report("a"), report("b"), report("c", { last_reported: 86400 })]);
  a.at = [0, 0];
  b.at = [60, 0];
  silent.at = [500, 0];
  Object.assign(layer.state, { stations: [a, b, silent], at: now });
  assert.equal(layer.details(), "3 stations · 14 bikes · 22 open docks · 1 not reporting");
  const ctx = new Proxy({}, { get: () => noop, set: () => true });
  layer.draw(ctx, 1000, 1000, 0, 0, 0.3);
  assert.equal(layer.hit(503, 500).card.title, "Station a");
  assert.equal(layer.hit(515, 500).card.title, "Station b");
  assert.equal(layer.hit(580, 500), null);
});
