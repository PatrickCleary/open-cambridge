# Open Cambridge

We're recreating Cambridge, Massachusetts, block by block, as it looks today and as it looked in the past. Start with a street you know. Does the corner store have the right windows? Is the bus stop on the right side of the road?

[**Take the 3D tour**](https://burhanazeem.github.io/open-cambridge/tour/) · [**Walk the city**](https://burhanazeem.github.io/open-cambridge/walk.html) · [**Compare Central Square in 1916 and today**](https://burhanazeem.github.io/open-cambridge/journey/central/?split=50) · [**Explore the map**](https://burhanazeem.github.io/open-cambridge/baseline.html)

Start at the [Stata Center](https://burhanazeem.github.io/open-cambridge/walk.html#place=mit) or the [Harvard Square kiosk](https://burhanazeem.github.io/open-cambridge/walk.html#place=harvard). [Choose a turn or add another place](walk/PLACES.md).

[![Open Cambridge citywide atlas](preview.png)](https://burhanazeem.github.io/open-cambridge/Cambridge.html)

## Help get a block right

- **Spotted a mistake?** [Point it out](https://github.com/burhanazeem/open-cambridge/issues/new?template=evidence.md). A place, a date and a source or [photo you took](evidence/README.md) can be enough. No coding required.
- **Want a first task?** [Pick a small one](https://github.com/burhanazeem/open-cambridge/issues?q=is%3Aissue+is%3Aopen+label%3Astarter) or [check a building](https://burhanazeem.github.io/open-cambridge/verify/).
- **Starting something?** [See who's working on what](https://github.com/burhanazeem/open-cambridge/issues?q=is%3Aissue+is%3Aopen+-label%3Aparcel-review+sort%3Aupdated-desc) and [post your plan](https://github.com/burhanazeem/open-cambridge/issues/new?template=working-on.md). Start right away. Nobody owns a block.
- **Looking for collaborators?** [Join Discord](https://discord.gg/WgdGwAdEnG), [discuss an idea](https://github.com/burhanazeem/open-cambridge/discussions) or [propose a project](https://github.com/burhanazeem/open-cambridge/issues/new?template=proposal-for-project.md).

Buildings, storefronts and street geometry come first. Historic Harvard, the T, bus routes, traffic signals and zoning each need their own dated evidence. Every factual change should let another person check the original source. We keep measurements, interpretations and illustrative details separate.

[How to contribute](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Evidence library](evidence/README.md) · [Build an app](BUILD.md) · [Coding agent guide](AGENTS.md)

## Explore the data

This independent volunteer project uses a December 23, 2026 snapshot with 12,920 parcel polygons and 18,234 footprint features. Individual layers have different [source dates](BASELINE.md). An older model can show a building that has since changed.

[Take the full tour](TOUR.md) · [Download parcel data](data/cambridge-parcels-fy2027.csv) · [Layer catalog](layers/catalog.json) · [Try a sample block](https://burhanazeem.github.io/open-cambridge/examples/berkshire/) · [Parcel pilot](START.md)

## Try it locally

Run these commands in a fresh checkout with Python 3.13. The example and the checks use only the standard library. No accounts or package installation required.

```sh
python3 check_project.py
python3 -m layers.records --row 6156
python3 -m http.server 8000 --bind 127.0.0.1
```

[Open the local block](http://127.0.0.1:8000/examples/berkshire/) or [explore the local site](http://127.0.0.1:8000/). Stop the server with Ctrl+C. The block runs locally. Some map layers on the larger site use external services.

## Rebuild the snapshot

<details>
<summary>Build commands and viewer notes</summary>

To regenerate the main atlas and walk, use the following sequence. It writes generated files, including the intermediate atlas.b64 and buildings.json that a fresh checkout lacks. Run in an unpacked copy. The contributor checks use Python 3.13 and Node 24. Python and npm package installation require internet access. The finished atlas works offline.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
npm ci --prefix viewer --ignore-scripts
python3 build.py
python3 buildings.py
python3 atlas.py
python3 check_streets.py
python3 walk/check_meshes.py
python3 street_build.py
python3 walk/check_facades.py
python3 walk/check_porches.py
python3 check_project.py --viewer
```

Run `python3 atlas.py --ui-only` after changing the viewer if the intermediate atlas and pilot files exist. The 20 task files in this snapshot were downloaded from the viewer. Refresh those files explicitly if the underlying data or prompts change. Several counts and example locations in the viewer refer to this specific release.

To run the street viewer locally, serve the project root with `python3 -m http.server 8000 --bind 127.0.0.1` and open [walk.html](http://127.0.0.1:8000/walk.html). It requires HTTP, WebGL 2 and support for gzip via DecompressionStream. The atlas HTML remains self-contained. Its Street view and Rooftops links use the public site when opened from a local file.

After the first full build, edit the street viewer and run `python3 street_build.py`. The command combines the generated atlas with the included model registry and exterior hints, then bundles the browser code. Separate [street](STREETS.md) and [3D](walk/MESHES.md) instructions cover source refreshes. The demo study in [pilot.js](viewer/pilot.js) is a curated input. Its 123 detailed models and remaining simplified forms can differ from the city mesh layer. Four pilot outlines omit interior rings. Only the source layers enter parcel calculations.

</details>

## How the drawing works

Calculations use the full original geometries in EPSG 2249. The overview atlas draws simplified flat-topped masses from the footprint and positive TOP_GL values, all on one ground plane. Heights are absent on 250 features. They appear flat. The map uses a local origin of 761000, 2963000 US survey feet and rounds coordinates to tenths of a foot for rendering. Shading is illustrative. Neither shadow positions nor flat roofs should be used for measurement. Square labels and street labels are navigation aids.

## Sources and reuse

See [parcel metadata](PARCELS.md) and [building metadata](buildings.md). Additional Cambridge GIS layers include [street centerlines](https://www.cambridgema.gov/gis/gisdatadictionary/trans/trans_centerlines) dated October 29, 2026, and [water bodies](https://www.cambridgema.gov/gis/gisdatadictionary/hydro/hydro_waterbodies) dated July 27, 2021. The viewer uses street label points on named lines over 75 feet long and excludes wetland polygons from open water. The build omits an empty centerline. The seven original atlas layers carry the [Open Data Commons PDDL 1.0](https://opendatacommons.org/licenses/pddl/1.0/). This is an independent analysis. No City endorsement is implied. No owner data is necessary to use the atlas.

The [MIT license](LICENSE) applies to original project code. The [seven camera studies](tour/) include a Central Square scene with [separate photo and render credits](tour/photos/README.md) and [CC0 vehicle models](tour/traffic/README.md). The bundled Earcut library carries the [ISC license](viewer/EARCUT-LICENSE). Three.js uses the [MIT license](viewer/THREE-LICENSE), as does [MiniSearch](viewer/MINISEARCH-LICENSE). The street navigation, facade texture, window, cornice and storefront modules were developed with Claude Duet. Source data retain their own terms. The [City of Cambridge GIS 3D collection](https://www.cambridgema.gov/gis/3d/3ddata) includes work by CyberCity 3D and Harvard Planning. See the [individual model credits](walk/tiles/models.csv) and [reuse notes](walk/MESHES.md). Check reuse rights separately before adding photos, survey scans or detailed 3D assets.
