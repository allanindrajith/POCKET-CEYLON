# Local road and address provider

The React project includes the finished provider. Use this page when replacing its data. The application needs no separate service process. No browser key is hidden in this repository.

## Reproduce the graph

The release uses the 23 December 2026 [Geofabrik Sri Lanka PBF](https://download.geofabrik.de/asia/sri-lanka.html) with replication timestamp 2026-12-23T21:21:27Z. Its SHA-256 is `e297c991b362c0f9dc4fbf90b6d0330130d6191026ca19df4b7186994fc7965a`. Keep your own copy for repeatable builds. A distribution mirror can retire older daily extracts. Avoid substituting a recent snapshot while keeping the old date.

Use Python 3.12, Node 24, a 64-bit machine with several GB of memory and available disk space for intermediate records. Run the following PowerShell commands from the project folder. Save an existing release before overwriting the three databases.

```powershell
Set-Location tools
$env:PYTHONUTF8 = "1"
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install osmium==4.4.0 shapely==2.2.0
curl.exe -fL https://download.geofabrik.de/asia/sri-lanka-261223.osm.pbf -o lk.pbf
Get-FileHash lk.pbf -Algorithm SHA256
```

After confirming the snapshot, run the extraction and conversion in the tools directory.

```powershell
.\.venv\Scripts\python.exe collect.py
.\.venv\Scripts\python.exe roads.py
.\.venv\Scripts\python.exe addresses.py
Set-Location ..
npm run sample
```

For the optional independent conversion check, save the Sri Lanka ADM2 GeoJSON as `tools/districts.json`. This is a reference boundary, separate from the route provider.

```powershell
Set-Location tools
curl.exe -fL https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/LKA/ADM2/geoBoundaries-LKA-ADM2.geojson -o districts.json
.\.venv\Scripts\python.exe compare.py
Set-Location ..
npm run report
npm test
npm run build
npm run offline
```

If the main boundary release changes, obtain the referenced 2017 version from the [geoBoundaries archive](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/LKA/ADM2/geoBoundaries-LKA-ADM2-all.zip). For a different road snapshot, update the date in `roads.py`, interface and exports, regenerate the sample and comparison reports, then review changed geometry, weights and time regressions. Update the editorial catalogue, settlement list and credits separately. The extraction process deliberately leaves human-curated records intact.

## Provider design

- `collect.py` uses osmium to collect road ways, common restrictions, barriers, candidate names and selected geographic features. It writes intermediate newline-delimited files. `roads.py` builds the routing topology and vector basemap. `addresses.py` selects tagged public-facing establishments with mapped street numbers.
- `public/roads.bin` is gzip-compressed. A little-endian uint32 gives the length of a UTF-8 JSON header containing node count, edge count, coordinate count, edition and forbidden transitions. Edges contain delta-encoded endpoint IDs, modes, speed, point count and delta-encoded E5 geometry. The high nibble of the mode is the class. The low bits select forward car travel, reverse car travel, walking and toll restrictions respectively. Signed deltas use zigzag variable-length integers.
- `public/basemap.bin` stores compressed vector geometry and street labels. `public/addresses.bin` stores selected address strings and coordinates. The renderer uses the road vertices, geographic data and local settlement names. There is no public map tile download or network autocomplete.
- The graph for this edition has 945,774 junctions and shape breakpoints, 1,055,145 edge records, 3,452,116 retained coordinate samples and 157 encoded transition exclusions. The worker uses connected-component checks, a local grid and time-weighted Dijkstra searches. The car profile handles common directional flags. The walking profile is bidirectional, uses 4.4 km/h by default and 2.5 km/h on mapped steps. Major road and hill-zone speeds are estimates. Toll avoidance includes motorways.
- A quoted visit includes its stop allowance exactly once. The vehicle comparison can use a named via point. For suggestions, the provider evaluates a leg from both ends, then the whole itinerary is recomputed when the traveller commits a stop. A short pedestrian search can estimate the walk to a pin and back. A five-minute transfer is a modelling assumption, never a claim of parking availability. Special approaches can have editorial estimates. The longitude and latitude of a user pin are retained separately from the network match.
- The graph excludes unconnected components and does not model every turn, conditional restriction, entrance, footpath, level crossing, stair count, temporary closure, boat crossing or local permit. Near a complex junction a shortest-path estimate can differ from a full turn-state router. The corridor shortlists up to 85 places and chooses a closest encounter for repeated geometry. A trip can include repeat visits added manually. The application is intended for previewing journeys. Use a current navigation source and confirm access locally before departure.

The derived databases are distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## Rebuild the 3.0 directory and district layer

Retain the 2.0 reference files in this directory for stable IDs. Generate the raw road, `sights.nd` and `towns.nd` files as above with the same PBF and supply `tools/districts.json`. Run the following commands from the repository root in order.

```powershell
$env:PYTHONUTF8 = "1"
.\tools\.venv\Scripts\python.exe tools/facilities.py tools
.\tools\.venv\Scripts\python.exe tools/expand.py tools
.\tools\.venv\Scripts\python.exe tools/outlines.py tools
.\tools\.venv\Scripts\python.exe tools/additions42.py
.\tools\.venv\Scripts\python.exe tools/neighbourhoods.py tools/lk.pbf
npm run connections
npm run scenes -- --render
.\tools\.venv\Scripts\python.exe tools/cards.py
npm run sample
.\tools\.venv\Scripts\python.exe tools/compare.py tools
npm run report
npm test
npm run build
npm run offline
```

- `seed.json` holds the original editorial guides and `settlements.json` the older settlement references. The earlier IDs are kept for imports, including those hidden to prevent duplicate listings. The new lists exclude ambiguous unassigned settlements, explicit private or closed tags and a set of generic or spurious labels. Places are checked for repeated feature IDs, exact coordinate pairs and near-matching names. Real-world duplicates or misclassifications can still occur.
- The new layers come from named OSM features. Nodes use the supplied position. Closed facility outlines use a representative interior point and open ways a midpoint. Other sight ways come from the collector’s representative coordinates. These are feature references. Entrances require their own checking. Areas are editorial groupings with at least five eligible sights in one district. Their centres use actual settlement data. Simplified outlines depict the 2017 reference boundaries only at regional scales. A point up to about 385 m off the simplified source coast can use its nearest district. See the exception list in the report.
- `towns.json` stores compact records ordered by name, E5 longitude, E5 latitude, type, Sinhala, Tamil, OSM reference, district and hidden flag. Settlement labels and other facilities are separate categories in the UI. Local search uses English, mapped local names, curated aliases and district context.
- `connections.json` is a string of two-bit flags in area, sight, settlement and service order. Bit 1 indicates a mainland driving match within 650 m. Bit 2 indicates a walking match within 270 m. All flags are compared with the graph during unit testing. Personal and address pins use stricter limits of 210 m or 130 m. The release audit uses the same rules. A vertex match alone does not guarantee arrival.
- After editing or adding features, retain their IDs in the next directory source. To regenerate future versions, review any IDs that have disappeared or changed and retain a mapping for saved trips. Always check field access and imagery rights independently.
