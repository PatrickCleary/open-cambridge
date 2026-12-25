# A tour of Open Cambridge

[Back to the project](README.md) · [Open the map](https://burhanazeem.github.io/open-cambridge/)

## Central Square at dusk

[Look down Mass Ave](https://burhanazeem.github.io/open-cambridge/tour/), then drag toward the shops on Prospect Street. Pause to inspect the bank, street signs and shop windows. People and Cars switch the illustrative activity on or off. Quality starts on Auto. The [camera study](tour/README.md) explains the street model and the [photograph inventory](tour/photos/README.md) gives dates and credits.

## Inside the snapshot

Open Cambridge starts with a dated map of Cambridge, Massachusetts. Search 12,920 parcel polygons, explore 18,234 footprint features, or compare the 2026 city imagery with the 1916 Bromley atlas and five earlier aerial layers. [Read the date guide](BASELINE.md) and [check a possible date conflict](https://burhanazeem.github.io/open-cambridge/baseline.html#lot=F_768934_2957450&row=17471&dates=1). The volunteer pilot has 20 questions about land area, footprints and district boundaries.

[Explore the layers at 112 Berkshire Street](https://burhanazeem.github.io/open-cambridge/#lots). The same address connects an assessing parcel, a dated building model, mapped street features, an illustrated facade and an evening walk. See [how the layers fit together](DESIGN.md#one-block-at-a-time).

[Follow the Red Line under Central Square](https://burhanazeem.github.io/open-cambridge/baseline.html#transit=1&air=0&lots=0). Select a subway structure or bus shelter on Mass Ave, then turn on 2026 imagery to check what changed since the 2018 survey imagery. The underground line shows an approximate alignment. [How the layers fit together](layers/README.md) also covers station levels at Harvard. Timetables and live vehicles remain future work.

[See which buildings have sources](https://burhanazeem.github.io/open-cambridge/baseline.html#evidence=1&place=city&air=0&lots=0). Select a dot for an assessment profile, a square for dated history or a diamond for an exterior observation. Choose **Check this building** to investigate the same footprint.

[Walk to 35 Harvey Street](https://burhanazeem.github.io/open-cambridge/walk.html?textures=1&grade=film&light=golden#F_755715_2970068~row-13583). The city recorded a renovation in 2024. Open the source in the building card to see what changed since the city made the 2010 model. The facade in the walk is an illustration.

## Build with the map

[Find a building to check](https://burhanazeem.github.io/open-cambridge/verify/) and copy a research prompt for that footprint. The [review index](verify/README.md) links the city records to dated sources and flags missing models. Two examples show different uses for this foundation. The [amendment demo bridge](examples/amendment-bridge/README.md) connects an existing street study to individual footprints. The [1916 street scenes](journey/README.md) reconstruct views from period sources and include a separate 3D building study. Neither application changes the city records.

[Examine 315 Kendall Street](https://burhanazeem.github.io/open-cambridge/verify/?q=%2317977). The assessor reports a 16-story building with metal and glass exterior walls. The city model has no matching shape in this snapshot. The [assessor profiles](data/assessment-notes.json) preserve those descriptions separately from measured geometry and [dated site changes](data/site-history.json).

[Download a 3D block](https://burhanazeem.github.io/open-cambridge/examples/berkshire/7_3.glb) or [export any neighborhood for a game or simulation](layers/SCENES.md). The exporter makes 256 m tiles in metres with individual building volumes, parcel links, street surfaces and source dates. A small Three.js example loads nearby tiles as the camera moves. The detailed walk and the civic map work independently of this export.

## Try the street study

[Hampshire and Prospect](https://burhanazeem.github.io/open-cambridge/streets.html) combines mapped street features with counts from April 26, 2023. [Compare the 2026 design](https://burhanazeem.github.io/open-cambridge/streets.html#view=plan&design=1&noLeft=1) and inspect which historical movements it affects. [Assumptions, sources and limitations](walk/STREETS-PILOT.md) explain the illustrative playback.

## Visit Harvard Yard and MIT

[Stand in Harvard Yard](https://burhanazeem.github.io/open-cambridge/campus/?site=harvard) · [Orbit the Stata Center](https://burhanazeem.github.io/open-cambridge/campus/?site=mit) · [Look beneath Stata](https://burhanazeem.github.io/open-cambridge/campus/?site=mit&view=tunnels)

Switch between the courtyard, street and roof, or drag to orbit. In Tunnels, select a building number to zoom to its connection. Fade the building shell to compare the passages with the towers above. The alignment follows [MIT’s pedestrian map](https://web.mit.edu/facilities/maps/mit_Tunnel_map.pdf). Depth, width and finishes are illustrative. The map cannot establish current access.

Both landmarks are also in the illustrated city walk. Search for Widener or Stata, or open the campus view from a selected building. Geometry retains the original city models. See the [sources and build instructions](viewer/campus/README.md).

## Walk the city

[![Eye-level view along Berkshire Street](walk/preview.jpg)](https://burhanazeem.github.io/open-cambridge/walk.html)

Start on [Berkshire Street](https://burhanazeem.github.io/open-cambridge/walk.html), [look down on Oxford Street](https://burhanazeem.github.io/open-cambridge/walk.html#F_759905_2964162~roof~geometry) or [visit Kendall Square](https://burhanazeem.github.io/open-cambridge/walk.html#F_767721_2957281). In the parcel atlas, choose **Street view** or **Rooftops** to explore the selected site. The online viewer loads nearby model tiles as you move.

- **Walk** follows the mapped street centerline. Drag to look around or enable mouse capture in **Display** (Esc releases it), use WASD to move freely relative to the camera, press **Turn** for a junction or tap the little map to move. The search box accepts an address, map–lot or location ID. **Street photo** opens a nearby Google Maps panorama in a separate tab. Its position and date may differ.
- **Sunlight** in Illustrated mode lets you change the light without moving the camera. Compare [morning](https://burhanazeem.github.io/open-cambridge/walk.html?light=morning#F_766939_2960510), [spring mist](https://burhanazeem.github.io/open-cambridge/walk.html?light=springAfterRain#F_766939_2960510), [blue hour](https://burhanazeem.github.io/open-cambridge/walk.html?light=blueHourEmber#F_766939_2960510) and [golden hour](https://burhanazeem.github.io/open-cambridge/walk.html?light=golden#F_766939_2960510) at 112 Berkshire Street. Try the [storefront at 561 Cambridge Street](https://burhanazeem.github.io/open-cambridge/walk.html?light=golden#F_768146_2960837) or [the view above Brattle Street](https://burhanazeem.github.io/open-cambridge/walk.html?light=golden#F_757123_2962624~roof). Links retain the light preset and selected parcel. Sun angles, haze and tree shadows are artistic choices. They cannot establish the shadows cast on a given date or support a zoning shadow study.
- **Detailed street surfaces** under **?** switches pavement detail on and off in Illustrated mode. Compare the curbs at 561 Cambridge Street in [low sun](https://burhanazeem.github.io/open-cambridge/walk.html?light=golden#F_768146_2960837) with the [simpler view](https://burhanazeem.github.io/open-cambridge/walk.html?light=golden&surfaces=basic#F_768146_2960837). Asphalt and sidewalk finishes are generated, and the soft shading follows mapped curbs and building footprints. Check Geometry for the underlying shapes.
- **[Try the brick and clapboard finishes on Cambridge Street](https://burhanazeem.github.io/open-cambridge/walk.html?textures=1&grade=film&light=springAfterRain#F_768936_2960722)** or [visit Berkshire Street at blue hour](https://burhanazeem.github.io/open-cambridge/walk.html?light=blueHourEmber&grade=film#F_766939_2960510). Street view starts with Spring mist, Film contrast and detailed brick and clapboard. [Open the original daylight view](https://burhanazeem.github.io/open-cambridge/walk.html?light=day&textures=0&grade=off). Select **?** to switch Film contrast and Brick and clapboard detail on or off independently. The extra wall colors are illustrative. They appear on close-up procedural surfaces. The detailed pilot facades keep their original windows and finishes. Geometry bypasses both effects.
- **After rain** is an optional evening view of [Berkshire Street](https://burhanazeem.github.io/open-cambridge/walk.html?light=rain#F_766939_2960510) or [Cambridge Street](https://burhanazeem.github.io/open-cambridge/walk.html?light=rain#F_768146_2960837). Press **Walk** to hide the menus while you stroll and **Pause** to bring them back. The city supplies the streetlight locations. Fixture shapes, window lights, weather and reflections are illustrative. The wet pavement uses an extra low-resolution rendering pass. Choose Daylight or Geometry to turn it off.
- **Rooftops** lets you orbit the selected building. The orange outline marks its assessing parcel. Select a building to see the largest parcel overlap and compare heights, model vintage and footprint agreement. Select **Parcel details** for the full crosswalk. A shared site can have multiple buildings or parcels.
- **Geometry** distinguishes municipal roof and wall models in gray-blue from simple footprint volumes in sand. [See the local geometry](https://burhanazeem.github.io/open-cambridge/walk.html#F_766939_2960510~roof~geometry). We matched 13,567 of 18,234 mapped features, including 12,523 of 14,206 main building features. Of the matched shapes, 11,706 date to 2010. Ground is level. The model cannot establish existing conditions or legal heights.
- **Illustrated** includes 304 building studies from the Walk Cambridge demo along Berkshire, Oxford, Linnaean and Cambridge streets. Two additional campus studies show Widener Library and the Stata Center. Elsewhere it decorates city shapes with procedural finishes. There are 9,576 links to at least one [assessor exterior or date field](walk/FACADES.md). The [street coverage report](COVERAGE.md) separates the original studies from 13,060 other buildings with generated window details. The Geometry setting turns off decorative detail, shadows and atmospheric haze. Windows, entrances, colors, tree shapes and shadows are illustrative. Even on the pilot streets, use Geometry to check the underlying municipal match.

Read [how we matched the city's 3D models](walk/MESHES.md) and [where street features come from](STREETS.md). For example, at 112 Berkshire the footprint record reports 40.9 ft and the 2010 model peaks at 35 ft. The viewer flags gaps of at least 5 ft. Verify a discrepancy with a dated plan or field observation before relying on it.

## Explore the atlas

Open [the live map](https://burhanazeem.github.io/open-cambridge/Cambridge.html) or download [the offline HTML](https://raw.githubusercontent.com/burhanazeem/open-cambridge/main/Cambridge.html) and open it in a current browser with WebGL 2. The city fits in this one offline file. Zoom, switch between 2D and 3D, or search for a street, map–lot or location ID. Choose **Review** and **2D** to see where a contributor could help. The area layer uses the city land-use table. The map also shows the measured area of each assessing polygon.

**Try 112 Berkshire St.** The city land-use record lists 7,472 square feet. The parcel shape measures 7,316.924 square feet in the local projection. Those values are useful for different purposes. The [worked review](examples/112-berkshire-area.json) leaves the zoning lot area unresolved. A plan or deed would be more useful here than another reading of the same map.

## What you can do today

- [Inspect the parcel table](data/cambridge-parcels-fy2027.csv) and [read the field definitions](PARCELS.md). There are 12,920 source polygons and 12,758 unique matches with positive land area. Import identifiers as text.
- [See every positive district overlap](data/parcel-district-intersections.csv). Colors show grouped base districts or one review flag per parcel. Very small intersections are common. The CSV preserves them.
- [Check the building crosswalk](data/building-parcel-overlaps.csv). Join by source row within this snapshot. Identifiers can repeat. Every positive overlap is retained, including tiny fractions rounded to zero for display. Of 18,234 drawable features, 1,709 overlap two or more parcels by at least 5% of footprint area each. 1,074 lack an overlap, including features in the surrounding fringe. A spatial match alone cannot establish ownership or zoning lot membership.
- [Pick a review](data/pilot.csv), use the matching file under [tasks](tasks/) or download a new one from any parcel. The last column links to a task when appended to the atlas filename, for example `Cambridge.html#F_766939_2960510~area`. See [how to contribute](CONTRIBUTING.md).
- [Plan a zoning comparison](DESIGN.md). The current atlas has no approved zoning lot crosswalk or ordinance engine. It does not determine legal capacity or predict construction.

## Volunteer pilot

The first ten tasks are near Berkshire Street. The other ten are near Memorial Drive and Magazine Street. This deliberately varied sample includes routine parcel checks, shared footprints, split districts and overlays. It cannot estimate the prevalence of errors across Cambridge.

Each pilot question has a GitHub issue. The first valid claim lasts one day. The queue helper skips active claims and proposed reviews pending human verification. Submit one source-backed finding at a time. No credentials or software installs are needed to browse the atlas or read the public assignments.

[Check one parcel](START.md) or [help with a different part of the map](CONTRIBUTING.md).
