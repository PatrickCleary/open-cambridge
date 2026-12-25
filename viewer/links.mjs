// Links to a lot in the street viewer, such as #F_759365_2962999~row-17010.
// Building rows are [id, height, kind, , row, [[lot, ...], ...]].
export const onLot = (building, lot) => building?.[2] === "BLDG" && building[5][0]?.[0] === lot;

// The building a search result names. Building IDs repeat, so only accept one on this lot.
export const searchedBuilding = (buildings, { building, lot }) =>
  (building && buildings.find((b) => b[0] === building && onLot(b, lot))) || undefined;

// Name the first of these buildings that stands on the lot. A large lot can hold many, and
// without a row the link opens the lot's main building.
export function lotLink(lot, loc, { roof, plain }, ...buildings) {
  const building = buildings.find((b) => onLot(b, lot));
  return "#" + loc + (roof ? "~roof" : "") + (plain ? "~geometry" : "") + (building ? "~row-" + building[4] : "");
}

// The building a link names, or undefined when the row is absent or on another lot.
export function linkedBuilding(modes, byRow, lot) {
  const token = modes.find((mode) => /^row-[1-9][0-9]*$/.test(mode));
  const building = token && byRow.get(Number(token.slice(4)));
  return { token, building: lot >= 0 && onLot(building, lot) ? building : undefined };
}
