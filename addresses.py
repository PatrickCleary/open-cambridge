"""Link the City's Master Addresses List to parcels for the street viewer's search."""
import argparse
from collections import Counter
import csv
import gzip
import json
from math import cos, pi, radians, sin, sqrt, tan, log
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
SOURCE = "https://data.cambridgema.gov/resource/vup6-kpwv.csv"
FIELDS = ["address_id", "full_addr", "maplot", "building_id", "type", "latitude", "longitude"]
TABLE = ROOT / "data/addresses.csv"
PARCELS = ROOT / "data/cambridge-parcels-fy2027.csv"
OUTPUT = ROOT / "walk/addresses.json.gz"


# NAD83 Massachusetts Mainland State Plane (EPSG 2249), US survey feet.
ORIGIN = (761000, 2963000)  # Same local origin as atlas.py
AXIS, FLAT, FOOT = 6378137.0, 1 / 298.257222101, 1200 / 3937
ECC = sqrt(2 * FLAT - FLAT ** 2)


def _t(lat):
    return tan(pi / 4 - lat / 2) / ((1 - ECC * sin(lat)) / (1 + ECC * sin(lat))) ** (ECC / 2)


def _m(lat):
    return cos(lat) / sqrt(1 - (ECC * sin(lat)) ** 2)


SOUTH, NORTH, BASE = radians(41 + 43 / 60), radians(42 + 41 / 60), radians(41)
CONE = log(_m(SOUTH) / _m(NORTH)) / log(_t(SOUTH) / _t(NORTH))
SCALE = AXIS * _m(SOUTH) / (CONE * _t(SOUTH) ** CONE)


def local(lat, lon):
    """Convert degrees to feet east and north of the viewer's origin."""
    r, turn = SCALE * _t(radians(lat)) ** CONE, CONE * radians(lon + 71.5)
    x = (200000 + r * sin(turn)) / FOOT
    y = (750000 + SCALE * _t(BASE) ** CONE - r * cos(turn)) / FOOT
    return round(x - ORIGIN[0], 1), round(y - ORIGIN[1], 1)


def rows(path):
    with path.open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def fetch():
    query = urlencode({"$select": ",".join(FIELDS), "$order": "address_id", "$limit": 100000})
    with urlopen(f"{SOURCE}?{query}", timeout=90) as res:
        found = list(csv.DictReader(res.read().decode("utf-8-sig").splitlines()))
    if len(found) < 20000 or list(found[0]) != FIELDS:
        raise SystemExit("The address list changed shape. Review the source before updating.")
    found.sort(key=lambda r: int(r["address_id"]))
    with TABLE.open("w", encoding="utf-8", newline="") as stream:
        out = csv.DictWriter(stream, FIELDS, lineterminator="\n")
        out.writeheader()
        out.writerows(found)


def link(addresses, parcels):
    """Link an address to a lot only when its map-lot names exactly one parcel.

    Placeholder codes such as --RR mark railroad land, not a numbered lot. Every
    other address keeps the City's own point and no lot. Most stand in a street."""
    count = Counter(p["ml"] for p in parcels)
    lots = {p["ml"]: p["loc_id"] for p in parcels
            if count[p["ml"]] == 1 and "nonstandard_ml" not in p["flags"].split("|")}
    linked = [[a["full_addr"], lots[a["maplot"]], a["building_id"]]
              for a in addresses if a["maplot"] in lots]
    points = [[a["full_addr"], "", a["building_id"], *local(float(a["latitude"]), float(a["longitude"]))]
              for a in addresses if a["maplot"] not in lots and a["latitude"] and a["longitude"]]
    return linked, points, len(addresses) - len(linked) - len(points)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", action="store_true", help="Download a new edition of data/addresses.csv first")
    parser.add_argument("--check", action="store_true", help="Compare the viewer file with the tables. Write nothing")
    args = parser.parse_args()
    if args.fetch and args.check:
        parser.error("Choose --fetch or --check")
    if args.fetch:
        fetch()
    linked, points, skipped = link(rows(TABLE), rows(PARCELS))
    if args.check:
        if json.loads(gzip.decompress(OUTPUT.read_bytes())) != linked + points:
            raise SystemExit("walk/addresses.json.gz is stale. Run python3 addresses.py")
    else:
        raw = json.dumps(linked + points, separators=(",", ":"), ensure_ascii=False).encode()
        OUTPUT.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
    print(f"{len(linked)} addresses linked to a parcel, {len(points)} placed by point, {skipped} without a location.")


if __name__ == "__main__":
    main()
