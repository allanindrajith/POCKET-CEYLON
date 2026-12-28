# Sources, media and reuse

## 7.2 field guides and 3D assets

The twelve additional MP3s in `public/audio` are AI-narrated English stories produced for Pocket Ceylon. Their scripts and place associations are in `src/fieldNotes.js`. The nine earlier chapters are listed below. A browser may also read a place description with an installed English voice. The hand-built animal forms, gesture sequences, flowing water, spray, canopy and still renders use the project’s own procedural code. The illustrations are interpretations of the subjects.

## Destinations

The 114 local previews under `public/cascades` are procedural scene renders made for this project. The seeded waterfall scenes represent types of cascades. The models do not claim exact dimensions or wildlife sightings. Images under `public/art/pc71-*.webp` are resized photographs with individual terms and author links in the [photo register](reports/PHOTOS.md). Photo crops in the example guide link to their sources and credit terms.

## Ceylon Wonders

The project creates the 60 scene designs, meshes, joint controls, generated markings, textures, lighting, water shaders, particle systems and local sound effects procedurally. The 180 WebP previews come from these scenes. Credit the artwork to **Ceylon Wonders / Pocket Ceylon**. The section uses the existing Three.js and Lucide dependencies and the project’s bundled fonts. Preserve their notices. The foreground narration and environmental sound controls are independent of the map data.

The [scene credit manifest](reports/wonders-credits.json) identifies the reference, scope, model module, camera names, local files and hashes for each scene, regenerated on 28 December 2026. Named facilities are independent from the illustrative animal studies. OSM links are coordinates from the supplied release. The linked official pages, wildlife accounts and directories provide information only. Their unrelated assets remain with their owners.

## Road graph, basemap and geography

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The included OSM-derived data is available under [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The vector background, routing graph, map snippets, local address index, settlements and map-based feature register were built from a [Geofabrik Sri Lanka extract](https://download.geofabrik.de/asia/sri-lanka.html) dated 23 December 2026. The graph and map files are the machine-readable derivative databases. [Build instructions](tools/README.md) document the transformations. Keep the attribution on maps and exports.

The district comparison used [geoBoundaries gbOpen LKA ADM2](https://www.geoboundaries.org/api/current/gbOpen/LKA/ADM2/), boundary ID LKA-ADM2-46371173, 2017 reference year. Its reported source is OpenStreetMap and Wambacher, ODbL 1.0. See the [archived layer](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/LKA/ADM2/geoBoundaries-LKA-ADM2-all.zip). District context is also available from the [Department of Census and Statistics](https://www.statistics.gov.lk/Population/StaticalInformation/DistrictAtlases).

The local renderer draws its own map from vector data. It makes no request to OSM tile servers or the public Nominatim service. [Tile usage policy](https://operations.osmfoundation.org/policies/tiles/) and [geocoder usage policy](https://operations.osmfoundation.org/policies/nominatim/) are available for maintainers.

## 6.0 visitor guides

The nine English tour scripts and captions in `src/narration.js` use the atlas and the classic tour references below. The corresponding local MP3 tracks are AI-narrated. They contain speech only. The 100 district selections reuse the existing mapped feature register. Each full itinerary credits OpenStreetMap and identifies the photographs and illustrations used on its pages. The illustrated terrain and suggested timings are for planning.

## 5.0 additions

The [Island finds register](reports/ISLAND-FINDS.csv) and regenerated neighbourhood geometry use © OpenStreetMap contributors, ODbL 1.0, from the [Geofabrik Sri Lanka extract for 25 December 2026](https://download.geofabrik.de/asia/sri-lanka/sri-lanka-261225.osm.pbf). SHA-256 `884c10c29ad6dc6068dc8868a672059137c3de6f44b19e34f73396e79b71313b`. The 23 December road graph and basemap remain in place.

New records were screened against existing source IDs, names and coordinates. Point records use the mapped point. Selected shoreline, pier, dam and reserve records use a mapped boundary vertex weighted toward the existing road graph. The selected vertex is a feature reference. An entrance, permission or the condition of a road requires separate confirmation. Bearings and areas are for exploration. Nearby features can lie on opposite sides of a barrier. Site models and the small landscape details are illustrations. The trip covers reuse the credited images from this project.

## Visitor information

The [feature register](reports/places.csv) contains a source per place. Most are OSM node or way links. A small number are linked encyclopaedia records. These references identify features. They cannot certify entry permission, current closures, fees or accessibility. The short editorial notes, visit lengths and timing allowances are planning suggestions.

- [Sri Lanka Tourism on Colombo](https://www.srilanka.travel/cruise-tourism/ports/colombo) and [Galle Face Green](https://www.srilanka.travel/attractions/galle-face-green)
- [Urban Development Authority Colombo plan, Pettah Bazaar, printed page 58](https://www.uda.gov.lk/attachments/dev-plans-2021-2030/colombo_eng.pdf#page=80)
- [Matara Star Fort, Ruhunu Tourist Bureau](https://southernsrilanka.lk/destination/matara-star-fort)
- [Gregory Lake](https://www.srilanka.travel/attractions/gregory-lake), [Hakgala Botanical Gardens](https://tourism.cp.gov.lk/en/destination/nuwara-eliya-district/hakgala-botanical-gardens) and [district visitor information](https://www.nuwaraeliyadist.lk/en/places)
- [Sri Lanka Tourism guide directory](https://www.srilanka.travel/tourist-guides). The application supplies a link and selection guidance. It does not store guide profiles or make bookings.
- The classic tour refers to [Sigiriya](https://www.srilanka.travel/places/sigiriya), [Anuradhapura](https://www.srilanka.travel/places/anuradhapura), [Yala](https://www.srilanka.travel/places/yala), [Galle Fort](https://www.srilanka.travel/attractions/galle-fort), [Sri Dalada Maligawa](https://www.srilanka.travel/attractions/sri-dalada-maligawa-temple-of-the-tooth) and [Trincomalee](https://www.srilanka.travel/cruise-tourism/ports/trinco).
- The sunset approximation follows the [NOAA solar calculations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) using the Sri Lanka UTC offset of +05:30. It excludes terrain, clouds and individual local horizons.

## Photographs and illustrations

All 106 Wikimedia Commons photographs have a [file, creator, licence and original link](reports/PHOTOS.md). The corresponding array under `credits` in `src/atlas/data.json` is also included in the standalone edition. Each file retains its own stated licence, including attribution, share-alike, public domain, CC0 or Free Art terms as appropriate. Check the original file page before using one outside this project. Images are resized for the atlas. Photographs have not been taken from the tourism reference pages. A photograph from the neighbourhood is labelled as such on the full guide.

The original project supplies the island, stylised scenery, animated meshes, logo, generated scenic illustrations, ocean texture, reef and classic cards. Three original illustrated town scenes, marker artwork, vector styles and cartographic cards were created for this upgrade. None is a current street photograph or satellite feed. The atlas renders the same data as a two-dimensional geographic map where a scene is unavailable.

DM Sans, Fraunces, Noto Sans Sinhala and Noto Sans Tamil are embedded locally. Their licence notices are in `public/fonts`. The runtime uses React, React DOM, Three.js and Lucide React. Build tools include Vite and its React plugin. Redistributable notices for the browser dependencies are in `reports/software`.

## Version 3.0 geographic layers

The district outlines, additional sightseeing features and the categorized directory derive from the OSM and geoBoundaries sources credited above. The geographic database remains available under ODbL 1.0. See [the planner register](reports/planner.csv) for map links and [the build guide](tools/README.md) for transformations. The directory contains no ratings, contact data or booking information. Names can be out of date. The location screenshots use a synthetic browser reading at a public town coordinate.

Geolocation implementation references include [watchPosition](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition), [accuracy](https://developer.mozilla.org/en-US/docs/Web/API/GeolocationCoordinates/accuracy), [location errors](https://developer.mozilla.org/en-US/docs/Web/API/GeolocationPositionError/code) and [secure contexts](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts). All travel calculations use the local graph.

## Version 4.0 miniatures and terrain

The atlas uses local terrain samples from [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) in the Mapzen Terrarium format. Credit to Mapzen and the [source contributors](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), including NASA SRTM. See the source notice for the [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) attribution and individual data terms. The build resamples terrain, quantises elevations, clips the coast and exaggerates relief for illustration. The Delft correction uses the Jaffna boundary credited above.

The OSM credit and ODbL terms above also apply to the derived coastal masks, feature anchors, road samples and the mapped components of the scene data. The human-written scene models, procedural illustrations, route views and recording illustrate the atlas. Building silhouettes, scale, colours, objects and camera positions are interpretive. They do not establish legal entry or present-day conditions. The model register links each view to its atlas record. Source links for individual place stories are in the guides and the editorial source files. Retain the separate [photo credit register](reports/PHOTOS.md) with screenshot or video reuse.


## Version 4.2 route view

Pocket Ceylon's raised island, water treatment, gold route overlay, pop-up models and Galle Face Green miniature are original procedural illustrations. The included `public/atlas.bin` is derived from the same OpenStreetMap coastline and Mapzen elevation sources credited above, with simplification and smoothing for display. The coastline data remain under ODbL. The mesh builder is `tools/atlas-mesh.py`. Model scale, vegetation, architecture details and colours are artistic interpretations. The underlying roads use the unchanged routing network.

The screenshots and optional walkthrough show the running application and the illustrative interface. Existing licensed photographs retain their own terms and author credits in [the photo register](reports/PHOTOS.md). Travel times are offline model estimates.

## New records and art in 4.2

The [update register](reports/ADDITIONS.csv) lists the source for each addition and both revised park approaches. The 105 new guides include 24 existing planner locations promoted in place. The six coastal records with non-OSM references identify a beach location. Confirm the actual public approach locally. Mapped gates and street access do not establish permission or present-day conditions.

[Central Bank of Sri Lanka](https://www.cbsl.gov.lk/sites/default/files/cbslweb_images/publications/museum_guide_e.pdf), [Northern Province Tourism](https://tourismnorth.lk/destinations/show/duraiyappah-stadium) and [Pearl Bay](https://www.thepearlbay.com/) provide additional background on the museum and sporting venues. The discovery cards use the existing licensed image inventory. All new venue, tea estate, station, clock tower and stadium models are original procedural illustrations around the mapped point. Their colours, scales, building profiles and details are artistic. The local street, building and coastline records were rebuilt from the 23 December 2026 OpenStreetMap extract.
