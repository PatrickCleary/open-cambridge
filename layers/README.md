# How the layers fit together

Start with a place and a date. A resident looking at Harvard Square should be able to hide a train, a proposed bus route, or the evening light and still inspect the same dated map. The [layer catalog](catalog.json) records what each part depends on. It is an index for contributors. The Central Square overlay uses a local snapshot. It works without contacting a live transit service.

- **Published** entries point to current files. The [source register](../data/source-dates.csv) and [model dates](../data/building-dates.csv) describe their evidence. Dates vary within the 2026 map.
- **Probe** means an offline experiment. The MBTA reader below keeps a separate station and stop graph.
- **Planned** entries are design notes. Surveyed tracks and tunnels, terrain, timetables, live positions and vehicle playback are future work.

[Use the city in another engine](SCENES.md). The optional scene exporter links each 3D volume to its footprint and parcel overlaps. The walk, a planning study and a game can each use a different rendering of the same records.

## Central Square at street level

[Inspect the corridor](../baseline.html#transit=1&air=0&lots=0) along Massachusetts Avenue from Pearl Street to Bigelow Street. Six road segments link seven intersections. Use the City node numbers to trace the route. The City left the direction code blank on `Massach_Ave_18`, between Essex Street and the Prospect Street junction.

The City mapped [six subway headhouses](https://www.cambridgema.gov/GIS/gisdatadictionary/Trans/TRANS_SubwayHeadhouses) and [six nearby bus shelters](https://www.cambridgema.gov/GIS/gisdatadictionary/Trans/TRANS_BusShelters) in this selection. Its basemap used aerial photography from April 12 and 22, 2018. Later layer edits give no capture date for each structure. Verify present conditions before modeling a roof or placing a doorway. Only two shelters have a City stop ID. The [MassGIS Red Line](https://www.mass.gov/info-details/massgis-data-mbta-rapid-transit) gives approximate underground alignment from the November 2025 edition. Depth and individual track positions remain unknown.

[Carl Barron Plaza reopened on October 2, 2026](https://csindie.com/a-party-reopens-carl-barron-plaza-in-central-square-after-three-years-of-construction/) at 632 Massachusetts Avenue. The City [reconfigured stops around the plaza](https://www.cambridgema.gov/news/2026/09/cambridgetocelebrateopeningofreimaginedcarlbarronplazaincentralsquar) with custom shelters and real-time bus information. The 2018 outlines remain on the map for comparison. We have no confirmed match between individual shelters then and now.

The [corridor geometry](../data/central-transit.json) is independent of the station graph. It includes each source URL, snapshot digest and date meaning. Each coordinate holds local east and north in US survey feet rounded to one decimal place. To recover EPSG:2249 coordinates, add 761000 to east and 2963000 to north. For an update, transform City longitude and latitude with longitude first, subtract that origin once, then round. Heights use the City's `TOP_GL` in feet above local ground. Areas use the unrounded rings in EPSG:26986. Check geometry and location before carrying an object ID between snapshots.

## A real test at Harvard

The MBTA schedule feed checked on December 23, 2026 Eastern was Winter 2027 version D, stamped December 22. Its stated coverage ran from December 15, 2026 through April 3, 2027. That interval describes the feed. It cannot date a tunnel survey or establish that a particular trip ran.

| Relative level | What the feed lists at Harvard |
| --- | --- |
| 0 | Four street entrances |
| −0.5 | Lobby nodes |
| −1 | Six upper bus berths, the Alewife platform, landings and other nodes |
| −1.5 | Lobby nodes |
| −2 | Three lower bus berths, the Ashmont/Braintree platform and other nodes |

Two places at −1 can have different level IDs. Neither an equal index nor coincident coordinates demonstrate a connection. Follow the recorded pathways and their direction flags. Keep the parent station, original level ID and even fractional indices. A level index gives relative order within that station. For a physical depth in feet we need a separate survey, datum and date.

The Cambridge selection returned six parent stations, 32 entrances and 259 bus boarding records, including individual berths. These are records, not a count of routes or buses in service. Twenty internal nodes at Central lacked complete coordinates. They still participate in the graph. A missing location stays unknown. Never place it at the station centroid or treat a missing pathway file as proof that no path exists. This experiment does not establish accessible routes.

## Reproduce the check

Run from the repository root with Python 3.13. The tests use the local corridor snapshot and synthetic schedule examples. They need no downloads or extra packages.

```sh
python3 layers/check.py
python3 -m unittest layers.test_layers layers.test_central
```

For a real feed, use the [MBTA schedule ZIP](https://cdn.mbta.com/MBTA_GTFS.zip) or consult the [archive index](https://cdn.mbta.com/archive/archived_feeds.txt). Keep inputs and generated records outside the repository. The reader prints a summary by default. The second command prints a graph for local inspection.

```sh
python3 layers/mbta.py /path/to/MBTA_GTFS.zip
python3 layers/mbta.py /path/to/MBTA_GTFS.zip --graph
```

The checked ZIP had SHA-256 `bee8924689aa0f81f77815fd9b16ffbd524f3a926d42748fa6d3310929fffa28`. The current URL changes. Compare the digest and the feed version before comparing counts. The reader uses the MBTA municipality tag and includes related station records. It retains separate boundary connections. This selection can miss untagged standalone stops. For cross-city service, keep complete trips across the municipal boundary and clip only the displayed view.

## Trains on the map

Trains have two views. They never mix, and neither uses a timetable.

| View | What it shows | What it cannot show |
| --- | --- | --- |
| [Live](../baseline.html#place=city&rail=live&air=0) | Positions the MBTA reports for Red, Green D and E, Fitchburg and Lowell trains near Cambridge. The parcel map draws each report where it was made; reports older than two minutes are hollow. | Where on the track a train is. Selecting Live makes the browser ask `api-v3.mbta.com` every 15 seconds, without a key, until another view is chosen. |
| [History](../baseline.html#place=city&rail=history&ry=1912&air=0) | Lines and stations open in a chosen year, and that year's events, from [dated records](rail_history_records.json). The slider includes event years, both endpoints and the exact year in a shared link. | Older alignments. Today's service shapes stand in for them. Estimated stations are dashed. |

Hover over a train or station, or select it, for its card. A live train's card names its fleet class when the reported car number falls in a class's range in the [fleet records](../data/train-fleet.json): builder, years, length, power and sources. These records come from the Railwayback fleet data. Some cite an unofficial enthusiast roster and say so.

### In 3D and underground

The [street view](../walk.html?trains=1) has two options under **Display**. **Live trains** draws each train the MBTA reports. It contacts the same service, only while the option is on. The MBTA reports one point per train, so the cars are laid behind that point along the nearest service shape of the train's route, in the direction of its reported bearing, and they glide toward each new report. Each car uses Railwayback's profile: underframe, body, line-color stripe, glass band with pillars, and roof, with a nose on the end cars. Sizes and colors come from the fleet records: 21.3-meter Red Line cars, 21.9-meter Green Line Type 9 cars, and commuter trains of a 21.6-meter locomotive and 25.9-meter coaches. No photographs, logos or car numbers are drawn. **Underground (X-ray)** shows Red Line cars under the street at an estimated depth, through the ground, with a faint tunnel line and a line up to the street from each car. On elevated stretches, such as the Lechmere viaduct and the Longfellow Bridge approach, cars ride at an estimated height on a plain gray deck with posts. The deck is schematic: neither structure is modeled.

The [depth record](../data/rail-depth.json) marks each vertex of a service shape with its grade from the MassGIS MBTA rapid transit layer (edition 2025-11, the same file `central-transit.json` cites). Grade 7 is underground subway and grade 4 is elevated. The schedule feed gives every station level a relative index but no elevation, so depth is an estimate. For each platform, the builder follows walkways and stairs up to a street-level node and sums the recorded step counts. Escalators and elevators record none, so they are skipped. Steps times an assumed 7-inch riser give the platform's rise. An assumed platform height above the rails, 4 feet on the Red Line and 8 inches on the Green Line, gives the rails. Elevated platforms count steps up instead of down: Charles/MGH 44 (about 22 feet to the rails), Science Park 53 and Lechmere 54 (about 31 feet). Between platforms the estimate is interpolated, and it falls to zero where the grade changes, at a portal or a ramp. A platform just past the end of a clipped shape, such as Charles/MGH, still counts, measured from that end.

| Platform | Steps to the street | Estimated depth of the rails |
| --- | ---: | ---: |
| Alewife | 53 | 35 ft |
| Porter, Alewife platform | 200 | 121 ft |
| Porter, Ashmont/Braintree platform | 178 | 108 ft |
| Harvard, Alewife platform | 48 | 32 ft |
| Harvard, Ashmont/Braintree platform | 73 | 47 ft |
| Central | 33 to 40 | 23 to 27 ft |
| Kendall/MIT | 28 to 32 | 20 to 23 ft |

A tunnel between stations need not follow a straight line in depth. Use a published profile or survey to replace the interpolation. Keep its datum and date.

### Shapes, history and sources

The [service shapes](../data/service-shapes.json) record the feed version, its SHA-256, the service date they were in use and the City boundary used for clipping. Lines are kept within 800 feet of the boundary so a train can be seen entering and leaving. No trips or times are kept. The Red Line runs underground through most of Cambridge. Its drawn position is the service shape, not a tunnel centerline.

The [history records](rail_history_records.json), also [as a readable page](RAIL-HISTORY.md), were first assembled for Railwayback and then checked against primary and contemporary sources: Boston Elevated Railway and Boston Transit Commission annual reports, almanacs and directories of the period, The Harvard Crimson, The Tech and MBTA notices. Each source lists its kind, a short quote and the date it was checked. Wikipedia remains only where no primary source was found, marked secondary. Dates the sources imply rather than print, such as "last Saturday", say so. A closing year counts as closed, so a station listed as 1912 to 1967 appears through 1966. The file also lists what is not yet covered, including the Harvard Branch Railroad, the Grand Junction and the street railways.

Rebuild from a local feed, the [City boundary](https://github.com/cambridgegis/cambridgegis_data/tree/main/Boundary/City_Boundary) (PDDL 1.0) and the MassGIS rapid transit ZIP. Keep the inputs outside the repository.

```sh
python3 -m layers.shapes /path/to/MBTA_GTFS.zip /path/to/BOUNDARY_CityBoundary.geojson --write data/service-shapes.json
python3 -m layers.history /path/to/MBTA_GTFS.zip /path/to/BOUNDARY_CityBoundary.geojson --write data/rail-history.json
python3 -m layers.underground /path/to/MBTA_GTFS.zip /path/to/mbta_rapid_transit.zip --write data/rail-depth.json
python3 -m unittest layers.test_shapes layers.test_underground
node --test viewer/rail.test.mjs viewer/walk-trains.test.mjs
```

The default service date is the first Wednesday in the feed. Pass `--date YYYY-MM-DD` for another day inside the feed's coverage. The checked feed was Winter 2027 version D, published December 24, 2026, SHA-256 `9f5e3a6b599dfb446a2491711e000ac7cba736e47a892de255cdd7afcc126e01`. The projection to EPSG:2249 uses the standard library and matches City centerline vertices to 0.1 foot.

## Buses on the map

The **Buses** layer on the [parcel map](../baseline.html#place=city&bus=all&air=0) shows the 26 MBTA bus routes with at least one stop in Cambridge: 70 route variants and 247 stops in the checked feed. The MBTA calls each variant of a route in one direction a route pattern, and its typicality says whether it is the usual service, a regular deviation or atypical. Usual service is drawn solid; deviations and atypical variants are dashed. Choose a route, such as [route 1](../baseline.html#place=city&bus=1&air=0), to see each of its variants: where it heads, the days of the week it runs and how many of its stops fall in Cambridge. Stops show when zoomed in. Hover over a stop for its MBTA stop ID and routes.

Live buses are the points the MBTA reports for these routes, within 400 feet of a route path. The browser asks `api-v3.mbta.com` every 15 seconds, without a key, only while the layer is on. Each bus is drawn at twice its real size (a 40 by 8.5 foot bus, drawn 80 by 17), so it grows as you zoom in, and is labeled with its route once it is large enough to read; reports older than two minutes are hollow. A bus within 150 feet of one of its route's paths is moved onto the nearest, preferring variants in its reported direction, and turned along it in its direction of travel, so it never lies across its street. A bus farther from its own route, such as one deadheading or on a detour, goes on the nearest path of any route, turned the way its bearing points. A bus's card gives its reported time, bus number and status, and the variant it is most likely running. That variant is inferred from the reported direction and the nearest path: the MBTA reports a point, not a variant.

In the [street view](../walk.html?buses=1), **Live buses** under **Display** draws each reported bus as a plain 40-foot bus, 8.5 feet wide, turned to its reported bearing, with its route number on a yellow badge above the roof. It glides toward each new report. Reports older than two minutes are left out, as for trains. Each bus is moved from its reported point to the nearest City street centerline, the streets the walk follows, and offset 6 feet into the right-hand lane for its reported direction. At a corner it keeps to the street that runs the way the bus is heading, and it always points along the street it is drawn on. It stays on a street while it glides, so it never cuts a corner through a building. A bus reported more than 60 feet from any street, such as in a garage or a busway inside a station, is not drawn. The lane is an assumption, not a report. The shape reuses the train car profile; the yellow band is the MBTA's bus color, not a livery.

The [bus record](../data/bus-routes.json) keeps no trips or times. Days come from the feed's weekly calendar for each variant and ignore one-off exceptions such as holidays. Detours (typicality 4) and rail replacement shuttles are left out. Paths are service shapes clipped to the City boundary plus 800 feet: drawing aids, not surveyed lanes. Rebuild from the same local feed and boundary:

```sh
python3 -m layers.bus /path/to/MBTA_GTFS.zip /path/to/BOUNDARY_CityBoundary.geojson --write data/bus-routes.json
python3 -m unittest layers.test_bus
node --test viewer/bus.test.mjs viewer/walk-buses.test.mjs
```

## Bike share stations

The **Bike share** layer on the [parcel map](../baseline.html#place=city&bikes=1&air=0) shows the stations the feed lists in Cambridge. Each is a ring filled by its share of bikes to open docks, with its number of bikes inside once zoomed in. Hover over a station, or select it, for its bikes, electric bikes, open docks and the time it reported.

Places and counts both come from the public [Bluebikes GBFS feed](https://gbfs.lyft.com/gbfs/2.3/bos/en/station_status.json), read by the browser without a key and only while the layer is on: counts every minute, which is how often the feed changes, and the station list once an hour. No copy is kept here, so there is nothing to rebuild when a station moves. The [data license](https://bluebikes.com/data-license-agreement) allows use inside a project like this one. It does not allow publishing the data as a dataset of its own, or using the Bluebikes name or logo as a brand. This project is not affiliated with Bluebikes.

Some stations stop reporting for hours, and the feed then lists all their bikes as out of service. A station with no report in the last hour is a dashed gray ring with no count, never an empty station. Stations just across the line in Somerville, Arlington or Boston are left out.

In the [street view](../walk.html?bikes=1), **Bike share stations** under **Display** draws each station near you as a row of docks holding as many bikes as it reports, with the count on a badge. Bikes out of service are gray. The feed gives one point per station, so the rest is assumed: the row runs along the nearest City street, docks are 2.5 feet apart, and bikes fill from the pillar end. A row reported in the roadway moves to the nearest curb. Where a building or a side street is in the way, it slides up to 45 feet or turns to fit.

```sh
node --test viewer/bikes.test.mjs viewer/walk-bikes.test.mjs
```

## Build the next layer

| Question | Evidence and implementation |
| --- | --- |
| Where is the ground? | The viewer uses a level surface. [City XY](../STREETS.md) uses EPSG:2249, with a local origin and US survey feet. Street files store tenths of a foot. [Building models](../walk/MESHES.md) retain ground elevations in NAVD88 feet. Keep a future terrain survey's datum, units and acquisition date explicit. Preserve heights above local ground separately. |
| Where is the infrastructure? | Save original WGS84 stop coordinates. Transform them to the common grid only at the boundary with the map. A crossing of a road and rail line need not be a junction. For the Longfellow Bridge, distinguish water, bridge deck, tracks, tunnel portals and adjacent streets. Use measured profiles for slopes and clearances. Leave unknown stretches unmeasured. |
| What runs here? | [GTFS Schedule](https://gtfs.org/documentation/schedule/reference/) provides routes, trips, calendars, stop sequences and service shapes. Retain each direction, branch, service date, agency time zone and times beyond 24:00. A service shape can guide a line drawing. It cannot establish a surveyed track centerline, elevation or bus lane. |
| Where was a vehicle? | Keep [GTFS Realtime](https://gtfs.org/documentation/realtime/reference/) vehicle measurements, predictions and alerts separate. Record vehicle measurement time, feed generation and retrieval independently. Handle missing or stale observations explicitly. Preserve the raw position separately from any route match. |
| What should people see? | Show the source time and distinguish measured, estimated, scheduled and hypothetical motion. A cab ride can interpolate for continuity. A reroute or new stop belongs to a scenario with a named base release. Hiding all of these must leave measured geometry and parcel totals unchanged. |

### One repository now

Keep raw provider IDs scoped to their provider, entity type and release. A station, an entrance, a street feature and a parcel can all occupy the same area. Link them through separate evidence-backed relationships. Keep unresolved matches and changes over time. Do not use a map label or a coordinate as an identity.

Use this repository for the catalog, reader, tests and documentation. If a live service later needs separate deployment, publish a versioned data file or feed with a schema version, source revision, timestamps, coordinate reference, units, coverage and checksum for each snapshot. Pin the release in the map. Keep the viewer independent of the producer's source tree. The base map should open even when the service is unavailable.

See the [MBTA field reference](https://github.com/mbta/gtfs-documentation/blob/master/reference/gtfs.md) for its stop, pathway and level conventions.
