# Check a building

[Search the footprint index](https://burhanazeem.github.io/open-cambridge/verify/) · [Check Cambridgepark Drive](https://burhanazeem.github.io/open-cambridge/verify/?q=Cambridgepark%20Dr) · [See the amendment demo matches](https://burhanazeem.github.io/open-cambridge/verify/?filter=demo)

The index lists every city footprint classified as BLDG in the bundled snapshot. This includes a fringe beyond Cambridge. A footprint may be one part of a complex. The city also maps other features such as outbuildings, which remain available in the [complete date table](../data/building-dates.csv). A missing model, older source, difference in peak heights or partial lot overlap is a reason to check. None establishes that a structure is wrong.

## Make a contribution

1. Search by street, parcel, building identifier or `#` followed by a row number. Choose **Map** and compare the highlighted feature with [every lot it intersects](../data/building-parcel-overlaps.csv). A street address can cover several structures. A row is specific to this release.
2. Use **Find related issues** on the building card, or [search existing issues](https://github.com/burhanazeem/open-cambridge/issues) by address or row. It searches open and closed issues for either `row 14508` or `Footprint 14508`, using the selected row number. This includes reports written without the correction form. Row numbers can change across editions, so compare the snapshot, building ID and lot shown on the card with the report. Share what you plan to check if others might want to join. Check a dated source yourself or use **Research help** for a draft with an assistant. Open the source to verify the result. Use **Suggest a correction** to share a finding without writing code. Opening a card does not search GitHub, reserve the building or post anything.
3. For a confirmed dated event, use [site-history.json](../data/site-history.json) as the entry template. Use one entry per row. When a row already has an entry, propose a correction with the previous source and explain the difference. Keep completion, renovation, tenancy and permit dates separate. Give a precise link, a short original description, the section or page and a limitation. Omit residents and owner details.
4. To propose a public change, edit a fork, run `python3 verify/build.py` then `python3 verify/build.py --check` from its root. Check the building on the [map](../baseline.html) and the index using a local HTTP server. Open a pull request with your evidence. The maintainer verifies the source, reviews the join, updates release checksums and publishes. If the identity is unclear, leave the factual layers untouched and describe what would resolve it.

## Link to a building in the street view

Use the primary lot and source row together, as in [35 Harvey Street](../walk.html#F_755715_2970068~row-13583). The format is `walk.html#<primary-lot>~row-<row>`. The walk checks that the building belongs to that lot. A dated record or assessment profile must also agree on the building ID and address before it appears on the card. Recheck these keys when replacing a snapshot.

## Build an application

[buildings.json](buildings.json) contains `columns`, `rows` and SHA-256 checksums of the input files. Use the column names, then join by row **within the same snapshot** and confirm the building ID and parcel. The same ID can represent multiple shapes. Missing values stay empty. The following standard-library example lists Cambridgepark Drive records.

```python
import json
from pathlib import Path
index = json.loads(Path('verify/buildings.json').read_text())
for values in index['rows']:
    b = dict(zip(index['columns'], values))
    if b['street'] == 'Cambridgepark Dr':
        print(b['row'], b['address'], b['model_date'], b['flags'])
```

- `sources` lists the title or event category, URL and date checked for an individual observation in [exterior notes](../walk/tiles/observations.json), [site history](../data/site-history.json) or [individually checked assessor cards](../data/assessment-notes.json). Source-note counts include each footprint once. Bulk GIS attributes alone do not contribute to this count.
- `flags` includes the [model date checks](../BASELINE.md). The 2010 label describes imagery, not the age of the building. The [method](../walk/MESHES.md) distinguishes ID plus shape matches from spatial matches. Wall families are [assessment hints](../walk/FACADES.md). Unknowns are not visual guesses.
- `demo` links matched records in the [amendment prototype](../examples/amendment-bridge/README.md). Some links open an entire street. The example covers several feature types. Only its BLDG matches appear here. The [1916 reconstruction](../journey/README.md) is a separate historical application. Neither contributes simulated values to the present-day database.

The [original parcel review pilot](../START.md) has its own claim process. Building checks do not create reservations or post to GitHub.


## Read the evidence

The optional top-level `notes` object in `buildings.json` maps a footprint row to its detailed site history and assessor descriptions. An entry with `roll` describes a fiscal assessment record. For example, an FY2027 card checked in December 2026 can describe the roof and list a construction year. It has no inspection date unless the source gives one. Fractional story counts are assessment categories. Use measured elevations for heights. Entries with `event_date` distinguish permit issuance, project status and completion. The date checked always refers to the citation.

[Browse assessor profiles](https://burhanazeem.github.io/open-cambridge/verify/?filter=profiles) · [Find permit evidence](https://burhanazeem.github.io/open-cambridge/verify/?filter=permits) · [Search for gambrel roofs](https://burhanazeem.github.io/open-cambridge/verify/?q=gambrel%20roof)
