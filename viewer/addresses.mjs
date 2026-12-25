// Address search for the atlas and street viewer. House numbers match whole, so 245 never
// finds 1245. MiniSearch corrects misspelled street names. It never sees a house number.
// A number that does not exist lists its neighbors, marked nearby so Enter will not open one.
import MiniSearch from "minisearch";

export const norm = (s) =>
  s
    .toLowerCase()
    .replace(/street\b/g, "st")
    .replace(/avenue\b/g, "ave")
    .replace(/road\b/g, "rd")
    .replace(/massachusetts\b/g, "mass")
    .replace(/[^a-z0-9]/g, "");
const NONE = 9;
// "25-1/2", "25 1/2" and "25.5" are the same door. Keep a half distinct from a range ending in 12.
const suffixKey = (s) => s.toLowerCase().replace(/1\/2|\.5/g, "half").replace(/[^a-z0-9]/g, "");

// Split "183-185 Cambridge St" into number 183, suffix "-185" and street "Cambridge St".
export function splitAddress(text) {
  const s = text.trim().replace(/^rear\s+(?=\d)/i, "");
  const m = /^(\d+)(\S*(?:\s+1\/2)?)\s+(\D.*)$/.exec(s) || /^(\d+)()([a-z]{2}.*)$/i.exec(s);
  if (!m) return { number: null, suffix: "", street: s };
  return { number: Number(m[1]), suffix: m[2].trim(), street: m[3] };
}

function streetKeys(street) {
  const words = street.split(/\s+/);
  // Accept a later word, such as Auburn for Mt Auburn St, and a half-typed Massachusetts.
  return words.flatMap((_, i) => {
    const rest = words.slice(i).join(" ");
    return [norm(rest), rest.toLowerCase().replace(/[^a-z0-9]/g, "")];
  });
}

function entry(label, lot, building, parcel, point = null) {
  const { number, suffix, street } = splitAddress(label);
  const end = parcel && number !== null && /^[a-z]?-(\d+)[a-z]?$/i.exec(suffix);
  return {
    label, lot, building, parcel, point, number,
    text: norm(label),
    suffix: suffixKey(suffix),
    streets: streetKeys(street),
    // Only the parcel list writes ranges. In the address list 50-4 means door 4 at number 50.
    end: end && Number(end[1]) > number ? Number(end[1]) : null,
  };
}

function rankNumber(e, q) {
  const at = e.number === null ? -1 : e.streets.findIndex((s) => s.startsWith(q.key));
  if (at < 0) return NONE;
  // Pleasant St comes before Mt Pleasant St, which only matches from its second word.
  const later = at < 2 ? 0 : 3;
  if (e.number === q.number && e.suffix === q.suffix) return later;
  if (q.suffix) return NONE;
  if (e.number === q.number || e.end === q.number) return later + 1;
  const inside = e.end && q.number > e.number && q.number < e.end && (q.number - e.number) % 2 === 0;
  return inside ? later + 2 : NONE;
}

// List every address the City links to each lot, by loc_id, in street and number order.
export function addressesByLot(addresses) {
  const lots = new Map();
  for (const [label, loc] of addresses) {
    if (!loc) continue;
    if (!lots.has(loc)) lots.set(loc, new Set());
    lots.get(loc).add(label);
  }
  const street = (label) => splitAddress(label).street;
  for (const [loc, labels] of lots)
    lots.set(loc, [...labels].sort((a, b) =>
      street(a).localeCompare(street(b)) || a.localeCompare(b, "en", { numeric: true })));
  return lots;
}

// A small link that opens the lot's remaining addresses in a tooltip. The card already
// shows the parcel label, so leave that one out.
export function addressList(labels = [], parcelLabel = "", escape) {
  const rest = labels.filter((label) => norm(label) !== norm(parcelLabel));
  if (!rest.length) return "";
  const title = rest.length + (parcelLabel ? " other" : "") + (rest.length === 1 ? " address" : " addresses");
  return '<button type="button" class="addressLink" popovertarget="addressTip">' + title + "</button>" +
    '<div id="addressTip" popover>' + rest.map((label) => "<div>" + escape(label) + "</div>").join("") + "</div>";
}

// Open the tooltip beside its link and inside the window. The browser closes it on Escape or an outside click.
export function placeAddressTip() {
  document.addEventListener("toggle", (e) => {
    if (e.target.id !== "addressTip" || e.newState !== "open") return;
    const tip = e.target, link = tip.previousElementSibling.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(link.left, innerWidth - tip.offsetWidth - 8)) + "px";
    tip.style.top = Math.max(8, Math.min(link.bottom + 4, innerHeight - tip.offsetHeight - 8)) + "px";
  }, true);
}

// Suggest real street names for a misspelled one, best first. A street that exists, or
// the start of one, needs no correction even if the house number is missing from it.
function streetSpeller(entries) {
  const names = new Map();
  for (const e of entries) {
    const { street } = splitAddress(e.label);
    if (street && !names.has(norm(street))) names.set(norm(street), { street, keys: e.streets });
  }
  const streets = [...names.values()];
  const short = { street: "st", avenue: "ave", road: "rd" };
  const index = new MiniSearch({
    idField: "street",
    fields: ["street"],
    // Keep Massachusetts whole here, so a misspelling is compared with the full word.
    processTerm: (t) => short[t.toLowerCase()] ?? t.toLowerCase(),
  });
  index.addAll(streets);
  return (typed) => {
    const key = norm(typed);
    if (key.length < 4 || /\d/.test(typed) || streets.some((s) => s.keys.some((k) => k.startsWith(key)))) return [];
    // Short words such as St, Ave and Elm must be exact. Try one slip in a word before two.
    // Swapped letters, as in Harvrad, count as two.
    const within = (slips) => index.search(typed, {
      combineWith: "AND",
      prefix: (t) => t.length > 3,
      fuzzy: (t) => (t.length < 4 ? false : t.length < 5 ? 1 : slips),
    });
    const one = within(1);
    return (one.length ? one : within(2)).slice(0, 5).map((hit) => hit.id);
  };
}

// Whether one number is the other with a single digit missing, such as 103 and 1103.
function digitApart(a, b) {
  const [short, long] = [String(a), String(b)].sort((x, y) => x.length - y.length);
  return long.length === short.length + 1 && [...long].some((_, i) => long.slice(0, i) + long.slice(i + 1) === short);
}
// A repeated digit is the likelier slip. 1103 repeats the 1 in 103.
const sameDigits = (a, b) => String(a).replace(/(.)\1+/g, "$1") === String(b).replace(/(.)\1+/g, "$1");

// parcels: [address, map-lot, loc_id, ...]. addresses: [address, loc_id, building_id], or
// [address, "", building_id, x, y] for a door without a lot. Those results have a point and no lot.
export function createSearch(parcels, addresses = []) {
  const byLoc = new Map(parcels.map((p, i) => [p[2], i]));
  const entries = parcels.map((p, i) => entry(p[0], i, null, true));
  for (const [label, loc, building, x, y] of addresses)
    if (!loc) entries.push(entry(label, null, building || null, false, [x, y]));
    else if (byLoc.has(loc)) entries.push(entry(label, byLoc.get(loc), building || null, false));
  const lots = parcels.map((p) => [p[1].toLowerCase(), norm(p[1]), norm(p[2])]);

  const spell = streetSpeller(entries);

  function find(text, limit) {
    const typed = text.split(",")[0].trim();
    const query = norm(typed);
    if (!query) return [];
    const { number, suffix, street } = splitAddress(typed);
    const q = { number, suffix: suffixKey(suffix), key: norm(street) };
    const digits = /^\d+$/.test(typed);
    const rank = (e) => {
      if (number !== null && q.key) return rankNumber(e, q);
      const [ml, mlKey, loc] = e.parcel ? lots[e.lot] : ["", "", ""];
      if (ml && ml === typed.toLowerCase()) return 0;
      if (digits && e.number === Number(typed)) return 1;
      if (e.text === query || (mlKey && mlKey === query) || (loc && loc === query)) return 1;
      if (e.text.startsWith(query) || mlKey.startsWith(query) || loc.startsWith(query)) return 3;
      // A query that opens with a digit is a house number or a lot. Never match it mid-number.
      return !/^\d/.test(query) && e.text.includes(query) ? 4 : NONE;
    };
    const seen = new Set();
    return entries
      .map((e) => ({ e, r: rank(e) }))
      .filter((h) => h.r < NONE)
      .sort((a, b) =>
        a.r - b.r ||
        // A lot carries more of the record than a bare point with the same address.
        Boolean(a.e.point) - Boolean(b.e.point) ||
        // Prefer the City's own door number when it is asked for, and the parcel label otherwise.
        (number !== null && q.key ? a.e.parcel - b.e.parcel : b.e.parcel - a.e.parcel) ||
        a.e.label.localeCompare(b.e.label, "en", { numeric: true }))
      .filter(({ e }) => e.point || (!seen.has(e.lot) && seen.add(e.lot)))
      .slice(0, limit)
      .map(({ e }) => ({ lot: e.lot, label: e.label, building: e.building, point: e.point }));
  }
  // Real doors for a number that is not on the street. Up to four neighbors, nearest first,
  // then up to two that are one missing or added digit away.
  function neighbors(number, street) {
    const key = norm(street);
    if (key.length < 3) return [];
    const onStreet = entries.filter((e) => e.number !== null && e.streets.some((s) => s.startsWith(key)));
    const closest = (test) => {
      const found = onStreet.filter(test);
      return found.length ? found : null;
    };
    // Prefer the street exactly as typed, then one that starts that way, then a later word.
    const doors = closest((e) => e.streets[0] === key || e.streets[1] === key)
      ?? closest((e) => e.streets[0].startsWith(key) || e.streets[1].startsWith(key)) ?? onStreet;
    const gap = (e) => Math.abs(e.number - number);
    const pick = (list, count, chosen) => {
      for (const e of list) {
        if (count === 0) break;
        if (chosen.some((c) => c.number === e.number && c.streets[0] === e.streets[0])) continue;
        chosen.push(e);
        count--;
      }
      return chosen;
    };
    // At the same number, prefer a lot to a bare point and a plain number to 245-A.
    const order = (a, b) => gap(a) - gap(b) || a.number - b.number ||
      Boolean(a.point) - Boolean(b.point) || a.suffix.length - b.suffix.length;
    const near = pick(doors.filter((e) => gap(e) <= 100).sort(order), 4, []);
    const slips = doors.filter((e) => digitApart(e.number, number)).sort((a, b) =>
      sameDigits(b.number, number) - sameDigits(a.number, number) || order(a, b));
    return pick(slips, 2, near)
      .map((e) => ({ lot: e.lot, label: e.label, building: e.building, point: e.point, nearby: true }));
  }
  return function search(text, limit = 30) {
    const hits = find(text, limit);
    if (hits.length) return hits;
    const typed = text.split(",")[0].trim();
    const { number, suffix, street } = splitAddress(typed);
    const door = number === null ? "" : number + suffix + " ";
    const names = spell(street);
    const corrected = names
      .flatMap((name) => find(door + name, limit))
      .slice(0, limit)
      .map((hit) => ({ ...hit, corrected: true }));
    return corrected.length || number === null ? corrected : neighbors(number, names[0] ?? street);
  };
}
