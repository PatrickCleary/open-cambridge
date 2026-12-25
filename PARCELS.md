# Cambridge parcel inventory • FY2027

This inventory preserves all 12,920 features in the City of Cambridge FY2027 Assessing parcel layer. These include 66 private rights of way, 14 rail rights of way and one water feature identified by the source. A parcel polygon may represent only part of a site. The count cannot establish the number of buildable zoning lots or dwelling units that may be added.

## Source layers

The City of Cambridge, Massachusetts GIS office publishes these layers under the [Open Data Commons Public Domain Dedication and License 1.0](https://opendatacommons.org/licenses/pddl/1.0/). Dates below are the City's last-modified dates. The download date was December 23, 2026.

| Layer | Date | Features | Purpose here |
|---|---|---:|---|
| [FY2027 Assessing parcels](https://www.cambridgema.gov/gis/gisdatadictionary/assessing/fy2027/assessing_parcelsfy2027) | Sep 29, 2026 | 12,920 | Primary keys and parcel polygons |
| [FY2027 CDD land use](https://www.cambridgema.gov/gis/gisdatadictionary/cdd/cdd_landusefy2027) | Jul 28, 2026 | 12,806 | Address, land area, use and residential units |
| [CDD zoning districts](https://www.cambridgema.gov/gis/gisdatadictionary/cdd/cdd_zoningdistricts) | Oct 5, 2026 | 260 | Base district intersections and PUD fields |
| [CDD zoning overlay districts](https://www.cambridgema.gov/gis/gisdatadictionary/cdd/cdd_zoningoverlaydistricts) | Mar 2, 2026 | 53 | Named overlay polygons |

City GIS is a reference for screening. The Assessing Department relies on deeds and accepted plans for land area and taxes. Mapped district intersections are approximate, and later amendments or site-specific regulations may affect a property. See the [City's zoning FAQ](https://www.cambridgema.gov/cdd/zoninganddevelopment/resources/zoningfaq) and confirm the applicable map, ordinance, parcel records and permits before making a site decision.

## Inventory

Open `data/cambridge-parcels-fy2027.csv` as UTF-8. Import identifiers as text, particularly `ml`, `map`, `lot` and `cdd_use_code`, to protect hyphens and leading zeros. A vertical bar separates multiple values. An empty field means no value was supplied or linked.

- Use `parcel_globalid` for joins. Both it and `loc_id` are unique in this snapshot. The raw map-lot field `ml` has 12,853 distinct strings. Nine strings repeat across 76 features. Some strings are placeholders. The independent source fields `map`, `lot`, `poly_type` and `parcel_source` are preserved as delivered.
- `gis_area_sqft` is the planar area of the Assessing feature in square US survey feet, calculated in NAD83 Massachusetts Mainland State Plane (EPSG 2249) including all parts and excluding holes. Rounding to three decimals supports reproducible checks and implies no survey precision.
- `cdd_land_area_sqft` is the separate CDD LAND_AREA field in square feet. 12,758 features have a positive recorded area. Five CDD records carry zero. Neither field is a verified legal lot area. The inventory keeps each field separate.
- `cdd_land_use_join` is `unique_ml` only where an exact map-lot key appears once in each source. This matched 12,763 features. It leaves CDD fields empty for 151 unmatched features and six ambiguous features. The CDD layer contains 43 records without a one-to-one link. The join does not rely on proximity, area or address. Its fields show the CDD address, use code, specific and general use categories and reported residential unit count.
- `cdd_shape_iou_pct` compares the matched parcel polygons as intersection area divided by union area, expressed as a percentage. Seven pairs score below 95%. CDD updates and boundaries differ from Assessing. Existing unit counts attached to a map-lot may need individual reconciliation.
- `largest_base_zone` and `largest_base_zone_pct` show which district code covers the greatest share of the GIS feature and its share of the full feature. `all_base_zones` includes every positive-area intersection by base code, in descending area order. `base_coverage_pct` uses the union of intersected base polygons. Every feature touches a base district over positive area, but 126 have an uncovered area reaching the review threshold.
- `screened_base_zones` includes each code whose combined area reaches the larger of 1 square foot and 0.1% of the feature area. This analyst-selected threshold separates possible mapping slivers for review. It has no legal status. Of 1,637 features touching multiple base codes, 935 have several codes reaching this threshold.
- `pud_field_values` combines nonempty values from both PUD attributes of intersecting base features. `overlay_names` preserves all positive-area matches to the separate overlay layer, including compound source names and small fragments. 1,807 features have an overlay intersection. On 88, every individual overlay intersection falls below the threshold. A blank field can reflect a layer's scope or vintage. Check the ordinance for additional applicable provisions.

## Address search

The CDD layer gives each parcel one address, so other doors on the same lot are missing. The atlas and street viewer also search the City's [Master Addresses List](https://data.cambridgema.gov/d/vup6-kpwv), stored in `data/addresses.csv` under the same license. The parcel inventory above is unchanged.

`python3 addresses.py` links each address to a parcel in `walk/addresses.json.gz` by map-lot only, never by proximity or a similar address. About 50 addresses do not name exactly one numbered parcel. Most of those are parks, kiosks and utility equipment standing in a street. They keep the City's own coordinates and no lot. The script also places the result in the built atlas and walk, so new data needs no rebuild. Use `--check` to verify all of it.

Search suggests a street when its name is misspelled. House numbers must match exactly. When a number does not exist, search lists the nearest real ones, and Enter will not open them.

The City refreshes the list weekly. The [update workflow](.github/workflows/addresses.yml) downloads it every Tuesday, runs the project checks and opens a pull request if anything changed. To do the same by hand run `python3 addresses.py --fetch`.

## Review flags and intersection details

`data/parcel-district-intersections.csv` contains 14,812 base and 2,329 overlay feature intersections with positive area. Each row has the parcel and district GlobalIDs, source layer name, square feet, percent of the entire parcel feature and a per-intersection threshold flag. Pure boundary contacts are omitted. The PUD columns preserve both source fields. The overlay rows preserve the source's overlap designation and article where present. The City maps some overlapping overlay districts as a single named polygon. Do not add base and overlay area percentages together.

| Flag | Reason to review |
|---|---|
| duplicate_ml, nonstandard_ml | Repeated key, or key outside the usual map and lot pattern |
| multipart, row_or_water | Multiple polygon parts or a right-of-way or water designation |
| land_use_unmatched, land_use_ambiguous | No CDD match or more than one possible source record |
| land_use_shape_differs | CDD and Assessing shape overlap score below 95% |
| no_positive_cdd_area, area_diff_over_5pct | CDD area absent or zero, or absolute difference exceeds 5% of positive CDD area |
| multiple_base_zones, base_sliver | Multiple screened district codes, or at least one code below the threshold |
| base_coverage_gap | Uncovered parcel area reaches the threshold |
| pud_fields_present, pud_fields_differ | One or both attributes populated, or the two source fields differ |
| overlay_contact, overlay_slivers_only | Positive overlap, or all overlay fragments below the threshold |

## Rebuild and verify

Use CPython 3.13 and the pinned dependencies in an isolated environment. From the directory containing `build.py`, run

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python build.py
```

The script checks component hashes and reads the four shapefile archives from `sources/`. If an archive is missing it fetches the City download and retains only its five required shapefile components. No property database CSV or owner fields are used. The script stops on a different input digest so that a later source revision cannot silently change this snapshot.

`data/sources.json` records URLs and source checksums. `data/validation.json` records row counts, unmatched keys, geometry checks, review-flag counts and hashes of the generated data files. All four input layers passed geometry validity checks without repair. A second build from fresh downloads produced byte-identical data files on the same system.
