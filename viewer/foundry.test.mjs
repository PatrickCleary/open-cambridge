import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { foundryDoor, foundryLot, foundryRow, isFoundry, oldFence, oldVestibule } from "./foundry.mjs";

const read = path => readFileSync(new URL("../walk/" + path, import.meta.url));

test("the illustrated entrance is specific to one dated mesh and address", () => {
  const { P, B } = JSON.parse(gunzipSync(read("sites.dat")));
  const b = B.find(row => row[4] === foundryRow);
  const parcel = P[b[5][0][0]];
  assert.equal(parcel[2], foundryLot);
  b.address = parcel[0];
  assert.ok(isFoundry(b));
  assert.ok(!isFoundry(null));
  for (const change of [{ 0: "other" }, { 4: 0 }, { 2: "OUTBLDG" }, { address: "90 Binney St" },
    { 6: null }, { 6: ["2026-01-01", 98, "id+overlap", "G-3"] }, { 6: { ...b[6], 3: "G-4" } }]) {
    assert.ok(!isFoundry({ ...b, ...change }));
  }
});

test("only the projecting vestibule is trimmed out of the illustrated tile", () => {
  const data = read("tiles/G-3.bin");
  let offset = 4;
  for (let i = 0; i < data.readUInt32LE(0); i++) {
    const row = data.readUInt32LE(offset);
    const count = data.readUInt32LE(offset + 8);
    const faces = data.readUInt32LE(offset + 12);
    offset += 16;
    if (row !== foundryRow) {
      offset += 12 * (count + faces);
      continue;
    }
    const removed = [];
    for (let v = 0; v < count; v++, offset += 12) {
      if (oldVestibule([data.readFloatLE(offset), data.readFloatLE(offset + 4)])) removed.push(v);
    }
    assert.deepEqual(removed, [51, 52, 53, 54, 55]);
    assert.equal(oldVestibule(foundryDoor), false);
    let trimmed = 0;
    for (let i = 0; i < faces; i++, offset += 12) {
      if ([0, 4, 8].some(k => removed.includes(data.readUInt32LE(offset + k)))) trimmed++;
    }
    assert.equal(trimmed, 13);
    return;
  }
  assert.fail("Recheck the entrance against the current City tile");
});

test("the approach clears exactly one old fence and leaves other runs alone", () => {
  const { fences, walls } = JSON.parse(gunzipSync(read("ancillaries.json.gz")));
  const selected = [...fences, ...walls].filter(([id, kind, , path]) => oldFence(id, kind, path));
  assert.deepEqual(selected.map(([id]) => id), [3124]);
  assert.ok(!oldFence(3124, "FENCE", [0, 0, 1, 1]));
});
