import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createSearch } from "./addresses.mjs";
import { linkedBuilding, lotLink, searchedBuilding } from "./links.mjs";

const read = (name) => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name, import.meta.url))));
const { P, B } = read("sites.dat");
const search = createSearch(P, read("addresses.json.gz"));
const byRow = new Map(B.map((b) => [b[4], b]));
const street = { roof: false, plain: false };

test("a searched address keeps its building in the link before its card opens", () => {
  // 16 Everett St shares a large lot whose main building is far away.
  const [hit] = search("16 Everett St");
  const matched = searchedBuilding(B, hit);
  const link = lotLink(hit.lot, P[hit.lot][2], street, null, matched);
  assert.equal(link, "#F_759365_2962999~row-17010");
  const [loc, ...modes] = link.slice(1).split("~");
  assert.equal(linkedBuilding(modes, byRow, P.findIndex((p) => p[2] === loc)).building, matched);
});

test("an open card comes before the searched building, and only on the same lot", () => {
  const [hit] = search("16 Everett St");
  const matched = searchedBuilding(B, hit);
  const other = B.find((b) => b[2] === "BLDG" && b[5][0]?.[0] === hit.lot && b !== matched);
  const away = B.find((b) => b[2] === "BLDG" && b[5][0]?.[0] !== undefined && b[5][0][0] !== hit.lot);
  const link = (...buildings) => lotLink(hit.lot, "F", street, ...buildings);
  assert.equal(link(other, matched), "#F~row-" + other[4]);
  assert.equal(link(away, matched), "#F~row-17010");
  assert.equal(link(null, null), "#F");
  assert.equal(lotLink(hit.lot, "F", { roof: true, plain: true }, matched), "#F~roof~geometry~row-17010");
  assert.equal(linkedBuilding(["row-" + away[4]], byRow, hit.lot).building, undefined);
});
