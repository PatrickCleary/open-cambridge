# The Foundry at 101 Rogers Street

[Open the street view](https://burhanazeem.github.io/open-cambridge/walk.html#F_768942_2958957) or search Walk for **The Foundry**. Click the entrance to read the building history. Switch between **Illustrated** and **Geometry** from the same spot to compare the renovated frontage with the City's April 2018 model.

## What the drawing shows

[The facade generator](../viewer/foundry.mjs) fits the Rogers Street gable and wings to the existing mesh in local US survey feet. It draws brick arches, steel window grids, the sign, a gold entrance surround, two lamps and a paved approach. Their dimensions, colors and lighting are visual estimates. The illustration keeps the rest of the City mesh and all mapped street trees. It omits the projecting vestibule and the single fence run crossing the approach (3124). If the tile is unavailable or the building match changes, Walk falls back to the ordinary rendering.

The City's geometry, parcels and walking collision boundaries stay unchanged. Free walking stops at the mapped vestibule near the edge of the illustrated forecourt. The drawing cannot establish clearances, accessible routes or current site conditions.

## References

- [Cambridge Historical Commission, 2023 Preservation Awards, page 3](https://www.cambridgema.gov/-/media/files/historicalcommission/pdf/awards_2023_slides_sm.pdf#page=3). The angled photograph shows the gable, window layout and lower wings.
- [TSNE, Work and Event Space](https://tsne.org/work-and-event-space/), [front view of the Foundry](https://tsne.org/wp-content/uploads/2023/10/image-the-foundry.jpg). Reference for the lettering, gold surround, lamps and approach.
- Both references were checked December 25, 2026. Exposure dates are unknown. The app draws its own materials and includes no photo files.
- For the underlying history see the [entrance and address record](../evidence/records/foundry-bent-rogers.json) and [September 2022 occupancy record](../evidence/records/foundry-occupancy.json).

## Placement and limits

[Snapshot cambridge-2026-12-23, row 14586](https://burhanazeem.github.io/open-cambridge/baseline.html#lot=F_768942_2958957&row=14586&dates=1) identifies building 569-3. The primary parcel is 27-82 (F_768942_2958957, 99.51% footprint share). The small overlap with 27-81 (F_768717_2959007, 0.32%) remains on record. The [CyberCity 3D model](tiles/models.csv) from WSP aerial imagery is CAM_95HEU-RLGGW-WE5V9 in tile G-3, dated April 12, 2018. Its 54.8 ft peak differs from the footprint layer's 47.6 ft. Both values are preserved.

Run `node --test viewer/foundry.test.mjs` to check the site match, vestibule triangles and fence. When replacing the source mesh, recheck placement and compare both modes at street and rooftop level before reusing this drawing.
