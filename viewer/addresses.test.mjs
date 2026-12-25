import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { addressesByLot, addressList, createSearch, splitAddress } from "./addresses.mjs";

const read = (name) => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name, import.meta.url))));
const { P, B } = read("sites.dat");
const addresses = read("addresses.json.gz");
const search = createSearch(P, addresses);
const parcelsOnly = createSearch(P);
const first = (text) => {
  const hit = search(text)[0];
  return hit && [hit.label, P[hit.lot][1]];
};

test("a house number never matches inside a longer one", () => {
  assert.deepEqual(parcelsOnly("245 Cambridge St"), []);
  assert.deepEqual(first("245 Cambridge St"), ["245 Cambridge St", "21-110"]);
  assert.deepEqual(first("1245 Cambridge St"), ["1245 Cambridge St", "83-67"]);
  for (const text of ["245 Cambridge St", "245 cam", "245cambridge", "5 Western Ave"])
    for (const hit of search(text)) assert.match(hit.label, new RegExp("^" + parseInt(text) + "(?!\\d)"));
  assert.deepEqual(search("99999 Cambridge St"), []);
});

test("every linked address finds its own lot first", () => {
  const lot = new Map(P.map((p, i) => [p[2], i]));
  const expected = new Map();
  for (const [label, loc] of addresses.filter((a) => a[1]))
    expected.set(label, (expected.get(label) ?? new Set()).add(lot.get(loc)));
  // An even sample keeps the suite quick.
  const names = [...expected.keys()].filter((_, i) => i % 40 === 0);
  const missed = names.filter((name) => !expected.get(name).has(search(name)[0]?.lot));
  assert.deepEqual(missed, []);
});

test("full mailing addresses and spelled-out streets work", () => {
  assert.deepEqual(first("245 Cambridge Street, Cambridge, MA 02141"), ["245 Cambridge St", "21-110"]);
  assert.equal(first("350 massachu")[0], "350 Massachusetts Ave");
  assert.equal(first("727 Memorial Dr")[0], "727 Memorial Dr");
});

test("a street name outranks a longer one that ends the same way", () => {
  assert.equal(first("31 Pleasant St")[0], "31 Pleasant St");
  assert.equal(first("22 Park Ave")[0], "22 Park Ave");
  assert.equal(first("31 Mt Pleasant St")[0], "31 Mt Pleasant St");
});

test("ranges, halves and letters keep their meaning", () => {
  assert.deepEqual(splitAddress("183-185 Cambridge St"), { number: 183, suffix: "-185", street: "Cambridge St" });
  assert.deepEqual(splitAddress("25 1/2 Gore St"), { number: 25, suffix: "1/2", street: "Gore St" });
  const lots = createSearch([
    ["183-187 Test St", "1-1", "F_1"], ["25-1/2 Test St", "1-2", "F_2"],
    ["25-35 Test St", "1-3", "F_3"], ["350R Test St", "1-4", "F_4"],
  ], [["185 Test St", "F_4", ""]]);
  const label = (text) => lots(text).map((h) => h.label);
  assert.deepEqual(label("185 Test St"), ["185 Test St", "183-187 Test St"]);
  assert.deepEqual(label("187 Test St"), ["183-187 Test St"]);
  assert.deepEqual(label("184 Test St"), []);
  assert.deepEqual(label("25 1/2 Test St"), ["25-1/2 Test St"]);
  assert.deepEqual(label("350 Test St"), ["350R Test St"]);
});

test("a misspelled street is corrected and the house number stays exact", () => {
  const typos = {
    "245 Cambrige St": "245 Cambridge St", "245 Cambridgde Street": "245 Cambridge St",
    "350 Massachusets Ave": "350 Massachusetts Ave", "112 Berkshre St": "112 Berkshire St",
    "105 Bratle St": "105 Brattle St", "727 Memorail Dr": "727 Memorial Dr", "66 Oxfrod St": "66 Oxford St",
  };
  for (const [typed, label] of Object.entries(typos)) {
    const hits = search(typed);
    assert.equal(hits[0]?.label, label, typed);
    assert.ok(hits.every((h) => h.corrected && splitAddress(h.label).number === parseInt(typed)), typed);
  }
  // The street is spelled correctly or can be corrected, but the door does not exist.
  assert.deepEqual(search("246 Cambridge St"), []);
  assert.deepEqual(search("246 Cambrige St"), []);
  // Exact matches are never marked as corrections.
  assert.ok(search("245 Cambridge St").every((h) => !h.corrected));
  assert.match(search("Cambrige St")[0].label, /Cambridge St$/);
  assert.deepEqual(search("zzzzzz St"), []);
});

test("a lot lists every City address once, in order", () => {
  const doors = addressesByLot(addresses);
  const loc = P.find((p) => p[1] === "21-110")[2];
  assert.deepEqual(doors.get(loc), ["241 Cambridge St", "245 Cambridge St"]);
  assert.equal(doors.has(""), false);
  assert.equal([...doors.values()].flat().length, new Set(addresses.filter((a) => a[1]).map((a) => a[0] + a[1])).size);
  const same = (s) => s;
  assert.equal(addressList(["1 Test Street"], "1 Test St", same), "");
  assert.equal(addressList(undefined, "1 Test St", same), "");
  assert.match(addressList(["1 A St", "3 A St"], "1 A St", same), />1 other address</);
  assert.match(addressList(["1 A St", "3 A St", "5 A St"], "1 A St", same), />2 other addresses</);
  assert.match(addressList(["1 A St", "3 A St"], "", same), />2 addresses</);
});

test("doors without a lot open at the City's point", () => {
  const points = addresses.filter((a) => !a[1]);
  assert.ok(points.length > 0);
  for (const [label, , , x, y] of points) {
    const hit = search(label).find((h) => h.point);
    assert.deepEqual([hit.label, hit.lot, hit.point], [label, null, [x, y]]);
  }
  assert.deepEqual(search("17 Forest St")[0].label, "17 Forest St");
  // The parcel wins when the same address also has a lot.
  assert.equal(P[search("1 Harvard Sq")[0].lot][1], "159-2");
  assert.equal(P[search("10 Cameron Ave")[0].lot][1], "183-7");
});

test("streets, map-lots and parcel IDs still work", () => {
  assert.ok(search("cambridge st").length === 30);
  assert.equal(P[search("21-110")[0].lot][1], "21-110");
  assert.equal(P[search("F_769669_2960571")[0].lot][1], "21-110");
  assert.deepEqual(search(""), []);
  assert.deepEqual(search("no such street"), []);
});

test("building IDs in the address list stand on the linked lot", () => {
  const { building, lot } = search("245 Cambridge St")[0];
  assert.ok(B.some((b) => b[0] === building && b[5][0]?.[0] === lot));
});
