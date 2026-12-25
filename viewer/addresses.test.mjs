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
  // Without the City's list 245 is unknown. 1245 may appear only as a marked neighbor.
  assert.ok(parcelsOnly("245 Cambridge St").every((h) => h.nearby));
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
  assert.ok(lots("184 Test St").every((h) => h.nearby));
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

test("a missing number lists its neighbors, then one missing or added digit", () => {
  const doors = createSearch(
    ["101", "105", "109", "111", "131", "1103", "1030", "13", "903"].map((n, i) => [n + " Test St", "1-" + i, "F_" + i]));
  const hits = doors("103 Test St");
  assert.deepEqual(hits.map((h) => h.label), ["101 Test St", "105 Test St", "109 Test St", "111 Test St", "1103 Test St", "13 Test St"]);
  assert.ok(hits.every((h) => h.nearby));
  // An exact number never brings its neighbors along.
  assert.deepEqual(doors("105 Test St").map((h) => [h.label, h.nearby]), [["105 Test St", undefined]]);
  assert.deepEqual(doors("99999 Test St"), []);
  assert.deepEqual(doors("103 Other St"), []);
  // On the real list. A misspelled street with a missing number also lists neighbors.
  for (const text of ["246 Cambridge St", "246 Cambrige St"]) {
    const found = search(text);
    assert.ok(found.length > 0 && found.every((h) => h.nearby && h.label.endsWith(" Cambridge St")), text);
  }
});

test("a missing number never opens the same number on another street", () => {
  // Pleasant St has no 23 and Park Ave has no 9. Mt Pleasant St and Cottage Park Ave do.
  for (const [text, street, other] of [
    ["23 Pleasant St", " Pleasant St", "23 Mt Pleasant St"],
    ["23 Plesant St", " Pleasant St", "23 Mt Pleasant St"],
    ["9 Park Ave", " Park Ave", "9 Cottage Park Ave"],
    ["7 Broadway", " Broadway", "7 Broadway Ter"],
  ]) {
    const found = search(text);
    assert.ok(found.every((h) => h.nearby), text + " has no exact match");
    // Enter opens the first result, so it must stay on the typed street.
    assert.ok(!found[0].elsewhere, text);
    assert.match(found[0].label, new RegExp("^\\d+\\S*" + street + "$"), text);
    const at = found.findIndex((h) => h.label === other);
    assert.ok(at > 0, other + " is still offered");
    assert.ok(found[at].elsewhere, other + " must be picked, not opened with Enter");
    assert.ok(found.slice(0, at).every((h) => h.label.endsWith(street)), other + " comes last");
  }
  // With no nearby number to offer, the other street is still marked and has to be picked.
  const far = createSearch([["500 Test St", "1-1", "F_1"], ["23 Mt Test St", "1-2", "F_2"]]);
  assert.deepEqual(far("23 Test St").map((h) => [h.label, h.elsewhere]), [["23 Mt Test St", true]]);
  // The other street opens normally when it is the one typed.
  for (const text of ["23 Mt Pleasant St", "23 Mt Plesant St", "9 Cottage Park Ave"])
    assert.ok(!search(text)[0].nearby, text);
  assert.equal(search("31 Pleasant St")[0].label, "31 Pleasant St");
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
