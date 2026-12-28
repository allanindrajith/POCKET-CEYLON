# Pocket Ceylon 7.2.0

A local travel atlas for Sri Lanka. Start at the moving island, choose a district, inspect a miniature and plan a drive or walk. The web and standalone editions carry the same road graph. No account, routing key or native frontend compiler is required.

## Windows quick start

1. Extract the entire ZIP to a normal folder such as `C:\Travel\POCKET-CEYLON`. Keep the supplied HTML next to the launcher.
2. With a recent Chrome or Edge browser, double-click `Pocket-Ceylon-7.2.0.html` for offline discovery, manual planning, saving where browser storage permits and trip playback. The HTML is large. Give the browser time to load it.
3. To run the offline file through a local web server, install Node.js 22.12+ or 24, then run `START-WINDOWS.cmd`. Leave the terminal open. The server listens on loopback, only serves the app and disables geolocation. Stop it with Ctrl+C. `npm start` runs the same server without opening a tab.
4. Saved trips are local to the browser and origin. The hosted site, local server and file may have different storage. Export a private backup before changing devices or URLs.

The [Sinhala instructions](START-HERE-SI.txt), [screenshot gallery](Screenshots.html), [test report](TEST-REPORT.md), [coverage](COVERAGE.md) and [credits](CREDITS.md) are included.

## What's new in 7.2

**Wildlife.** In Destinations, open Wildlife and choose **Natural rhythm** for a sequence of gestures. Select **Drink**, **Ear fan**, **Smell the air**, **Dust bath** or **Rest** to direct the elephant. Watch the calf respond at its own pace. **Rest** keeps small movements such as breathing. Use Pause to freeze the scene. On narrow screens swipe the camera controls along the bottom. The same behaviour menu is available under Wonders.

The twelve animal studies stay in place. Try a leopard turning its head, a deer grazing, a preening macaque or a peacock displaying its feathers. Marine subjects can rise and turn in their patch of water. The forms, markings, movements and landscapes are artistic reconstructions. The walking routes for visitors remain available.

**Waterfalls.** Open Dunhinda and compare its column of water with the separate drops at Ravana. Look at the rock shelf and the pool from different angles. The three flow presets in Destinations and the slider in Wonders change the simulated stream, foam and spray. There are eight named designs and 114 site-specific variations generated from templates. The settings illustrate flow and do not represent current conditions.

**Audio guide.** Tap the headphones in the viewer or **Audio guide** beside a description. Select **Read along** for the English text. The [twelve new local narrations](reports/AUDIO.md) cover Minneriya, Udawalawe, Sri Pada, Mirissa, Dunhinda, Diyaluma, Bambarakanda, Ravana, St. Clair’s, Devon, Bopath and Aberdeen. The nine island-tour chapters are also available at their linked destinations. All 21 recordings are in both editions. A place and its landmark may share a chapter.

Use the time bar, replay, pause and speed controls for the recordings. The speaker icon in Wonders controls ambient sound. Playing the guide stops ambient sound. Other supported entries offer the **Device voice** option if the browser reports an installed English voice. **Guide text** is available where only the script can be shown. The controls follow the EN, SI and TA settings. The narration and reading text are in English. Closing the guide or leaving the scene stops playback.

## Planning and discovery

### See wildlife and waterfalls

Choose **Destinations → Wildlife**. The viewer opens with a Sri Lankan elephant and calf. Pick **Herd**, **Adult** or **Calf**, rotate by dragging and use the wheel or the zoom controls. Choose **Photo** where available to see the associated location. Under **Waterfalls**, try the rock and pool views or change the flow. Select a place in the list for its guide. The wildlife subject and its linked park are separate, so only a real destination can become a stop.

Filters now open a visual gallery. Clear filters to return to the island. Zoom in for local attractions, miniature elephants and waterfalls. The optional **Road map** is available for geography and route planning. Its overview gives priority to the route and limits labels. **Places in view** still gives you the searchable list.

The 3D models are artistic reconstructions. The waterfalls include eight individually designed scenes and seeded variations for the rest of the gallery. A fallback preview supports zooming if a WebGL context is unavailable. Motion can be paused. If your system requests reduced motion, use Play to start the animation.

### Change destination without an old detour

1. Import [the Matara to Jaffna example](examples/Matara-Jaffna.json) in **My trip → Saved trips**. Open its plan and change **To** to **Colombo**.
2. The new direct drive is about **166.1 km** in this offline road graph. Earlier stops are set aside. **Keep 4 on the way** brings back Star Fort, Mirissa Beach, Galle Fort Lighthouse and Kalutara Bodhiya. The estimate becomes **171.2 km**. **Restore all 5** also includes Galewela Fair and deliberately brings the distance back to 431.2 km. Use Undo to reverse an edit.
3. Existing saved plans keep the stops the author chose. If an older draft shows the large detour, choose **Direct route** or keep the suggested stops in the detour notice. Reversing a journey preserves its stops. Save a copy before editing if you want to keep both plans.

These are offline planning estimates. Route choices, toll settings, custom pins and the direction of travel can change them. Check access, road conditions and current travel times separately.

### Make a photo guide

Open the [four-stop example](examples/Matara-Colombo.json) or the [three-page sample PDF](examples/Matara-Colombo.pdf). **Guide photos** shows which pictures are available for this export. The atlas contains 106 [credited photographs](reports/PHOTOS.md), including area views. Other illustrations are labelled. Add or replace an image with a JPG, PNG or WebP for a listed location. Export **Download guide PDF** before leaving that panel. Replacements stay in memory on the device and are omitted from saved trip data. They will be visible in the PDF you share.

## Ceylon Wonders

Open **Wonders** after **My trip** or select it from the mobile menu. Start a Sri Pada sunrise, turn an elephant family to inspect the calf or filter eight waterfalls by district. There are 48 illustrated places and 12 animated species. Use **Compare**, **My Wonders**, camera postcards and optional ambient effects within the new section. With limited graphics, use the leaf control or the built-in three-angle gallery.

Open [the Wonders guide](WONDERS.md) for controls, links and instructions for extending the catalogue. Read [the scene manifest](reports/wonders-credits.json) for sources and image hashes. The gallery and all live models work locally. On a phone, tap **Interact** to rotate with one finger, then **Scroll page** to browse again.

For development, install Node.js 22.12 or 24, open a terminal in this folder, run `npm ci` and then `npm run dev`. Open the address Vite prints, then choose **Wonders**. For a self-contained copy you can use the supplied HTML immediately.

## Map and guide features from 6.1

- **Find sights beyond your route.** Zoom in on Explore, Destinations or Plan a route. On the island and the 3D route, light labels and small teal dots mark attractions. Dark labels show towns. Drag the map or keep zooming for a different selection.
- **Places in view** lists the attractions inside that part of the map, including places behind labels and in crowded clusters. Use search, district and interest together. Select a name to inspect a place, or its bookmark to save it. In the planner use **Add stop** to change the route. **Fit map** returns to the full journey. The 3D map keeps your zoomed-in area when you add a stop with the same endpoints or switch to Road map and back.
- **Nearby places** in a place model lists attractions within 15 km, ordered by straight-line distance. These distances use the atlas coordinates. The miniature is an illustration. Use Road map to check the actual location.
- **Place model** opens in rotation mode. Drag the model or its name with the left mouse button to rotate and tilt. Use the right button or Shift + left drag to pan. The wheel zooms. The frame icon or **R** restores the original view and drag mode.
- **Download guide PDF** creates an English A4 guide from the selected itinerary. Select a numbered pin or name on the cover to jump to a stop. The PDF outline includes each visit in order. Each card shows its visit window if a schedule is available. **Back to overview** returns to page one. OpenStreetMap links require an internet connection.

## First visit

1. Choose **Start island tour** for a guided introduction. The nine short English audio chapters play locally, with the district and narration shown alongside each scene. You can pause, resume, replay, mute or skip a chapter. The opening respects reduced motion.
2. Choose **Destinations** to explore independently. Pick a district for a short introduction and four featured sights. **District picks** brings together 100 places drawn from the 2,530-sight atlas. These 100 are separate from the previous three featured collections. Try an interest such as **Waterfalls** or search by name.
3. In **Plan a route**, enter **From** and **To**. **Overview** gives you suggestions. Use **My route** to organise visits and **Trip settings** for time and preferences. Zoom into a different area for additional places, even away from the route. Inspect a pin and choose **Add stop** to include it. The route map and the **Place model** have different mouse controls.
4. Choose **Save trip** to keep a named copy. **Reset route** asks before clearing the active plan, including both endpoints, stops, notes, settings and edit history. Your saved copies and bookmarks stay on the device.
5. In **My trip**, manage bookmarks, reopen saved trips or edit the title and notes. Choose **Continue planning** to return to the route editor. With two or more bookmarks, you can build a route from their order.

## Take a guide with you

- Choose **Download guide PDF** in the planner or in **My trip**. Use **PDF** beside a saved trip to export that copy directly. **My trip → Bookmarks → Download places PDF** creates a guide in bookmark order without requiring a route.
- The English A4 guide is generated on this device. A complete routed itinerary includes its road trace, times in Sri Lanka, stops, pictures and map links. The PDF is readable offline. Opening a map or source link uses the internet.
- Notes and private pins are excluded by default. To take a private copy, open the trip, then choose **My trip → Edit → Include notes and private pins** before exporting from that tab. Check the trip title before sharing anything. Direct exports from the saved list omit private details.
- To move a plan to a different device or browser, open the plan, choose **My trip → Edit → JSON** and import it under **My trip → Saved trips → Import trip JSON**. Do this in the old version before changing the HTML filename or server address. Include private information only if you want to keep those details in the backup.

### Try the sample

Import [Matara-Jaffna.json](examples/Matara-Jaffna.json) using **My trip → Saved trips → Import trip JSON**. Open **From the southern forts to Jaffna**. It starts in Matara at 08:00 and calls at Star Fort, Mirissa Beach, Galle Fort Lighthouse, Kalutara Bodhiya and Galewela Fair. The saved example allows five minutes for access at Galewela Fair. Adjust for your visit. Compare the result with the [sample guide](examples/Pocket-Ceylon-Matara-Jaffna.pdf). Its 21:01 arrival is a planning estimate.

## Search and day trips

- **Find places** opens search on the island. On a keyboard press **/**. Try `Sembuwatta`, `සෙම්බුවත්ත` or `sigirya`. Arrow keys highlight an option. A spelling hint opens only when selected. **Saved** keeps your bookmarks within reach.
- **Island finds** shows [150 new mapped places](reports/ISLAND-FINDS.csv) across all 25 districts. Browse from the search window or Destinations. Use the district and interest filters together. The earlier **New guides** and **Highlights** collections are still available.
- **Day trips** includes 15 editable drives. Try **Forts of the south**, tap Star Fort to drop it and compare the updated distance and time. A road gap measures straight-line separation from the matched road. Allowances for reaching sights are estimates. Open the trip in the planner to change endpoints, reorder stops, save or play the journey.
- For a trip already in progress, confirm replacement only if you want the new draft. Save important plans first. If you use the direct HTML, a different filename can mean separate browser storage. Export from your previous version and import in this one.
- The new records carry map references. Some features are remote, protected or visible only from outside. Public access and actual entrances remain unverified. When there is no nearby network match in the selected mode, the guide explains why route buttons are disabled.
- For developers, the current catalogue and edition numbers live in `src/atlas/data.json`. See `src/atlas/dayTrips.js` to edit drives, `src/atlas/finds.js` for field notes, and `src/atlas/Quick.jsx` for the search and trip dialog. Run `python tests/discovery50.py` after building both targets to exercise the new flows.

## Changing a journey

Choose **Plan a route** and open **Matara → Colombo**. Select **Edit** on the route summary. Press the two arrows once to reverse the trip, including any scheduled stops. The fields, route header, direction and A/B markers change together. The current road, suggestions and estimated arrival recalculate on this device.

To replace a town, select a search result, or type the full name and press **Done**, **Tab** or **Enter**. Click or tap a particular result for a street or a name shared by several places. **Cancel** or **Esc** discards an unresolved search. **Undo** restores the previous committed edit. Confirming an exact dropped point and including private pins in a saved trip still have their own controls.

The suggested name of a sample drive follows its endpoints. Your own trip title stays as entered. A saved trip is updated only when you choose **Save trip**. The current draft is kept separately.

## Moving the map

| View | Mouse | Touch |
| --- | --- | --- |
| Plan a route, 3D | Left or middle drag moves the map. Right drag turns and tilts. The wheel zooms at the pointer. | Drag to move or select Rotate map to turn. Pinch to zoom. |
| Explore, Destinations and **Place model** in any view | Left drag turns and tilts. Right drag or Shift + left drag moves the camera. Scroll to zoom. | Drag to turn and tilt. Pinch to zoom. |
| Road map | Drag to move. Scroll over a point to zoom. The planner also supports double-click zoom. | Drag and pinch. |

Use **Reset view**, **Fit map** or **Reset town** to return to the initial framing. On a focused map, press **R** to reset and **+** or **−** to zoom. Arrow keys move a road map, turn the island or a town, and follow the chosen mode on the 3D route.

## Finding a place quickly

**Destinations → Highlights** lists 181 editorial picks from all 25 districts. Use the photo arrows or swipe a pair, then tap a card for the full guide and a rotatable model. **New guides** shows 105 additions, including 81 newly mapped points and 24 places that previously appeared only in the planner. Their saved IDs are unchanged. The two collections can overlap.

Use Filters for the district, theme and visit length. In the planner open the map beside either endpoint and change the type to Island finds, Highlights or New guides. Use the same location picker for a stop. The 21,598 selectable records include 2,530 sights, 189 areas and other towns or services. Routes depend on mapped connectivity. The count includes places such as islands that need separate transfers.

## The map in Plan a route

**3D route** opens above the trip editor. The gold highlight marks the active suggestion. A and B are the endpoints. Numbers identify visits already in the plan. Where labels overlap, open **Places in view** to find attractions in that area.

**Road map** keeps the current journey and switches to the local geographic map. Use this for street geometry and road access. On a suggested stop, **Place model** opens its illustrated miniature. Including a stop requires **Add stop**. Back to route leaves the itinerary as it was.

**Compare a proposed stop.** Choose Matara and Trincomalee. Use Add stop to select Kalutara Bodhiya and Galewela Fair in that order. Select Galle Face Green in the suggested places and choose 3D route. The before and after times reflect the current departure and visit lengths. Confirming the change inserts Galle Face Green between Kalutara Bodhiya and Galewela Fair. Preview journey follows the saved order. The test fixture creates this starting draft in an isolated browser. It does not change a traveller’s own trips.

## Trips to try

**Find a place.** Open Destinations and search for `Petta street`, `Pita Kotuwa` or `පිටකොටුව`. Press Enter. Choose Main Street or another actual market street. Save a place. Back returns to Pettah. Choose All, then Galle Face Green and Add stop. The bookmark and the visit are separate. The Colombo guide also offers three walks, a shorter walking option and a link to the official guide directory.

**Build a journey.** Open Plan a route. Choose Matara, then Colombo. No optional stops are selected. Try Coastal via Galle to compare a separate computed corridor. Fastest available restores the original policy. Explore stops in 3D opens the suggested places. Choose Galle Fort Lighthouse and adjust visit length. The solid route shows the proposal. Dashes indicate changed parts of the original drive. Add stop, then inspect Hikkaduwa Beach. Preview journey follows the committed trip. Drag the timeline or press Play. Switch to 3D for terrain and use Follow me for a closer view. Saved trips keep the plan and recalculate against the bundled graph when opened.

**A second route.** Pick Matara and Nuwara Eliya. Compare Via Ella. Try Nature and 45 minutes. Open a place from Along the way. Longer and uncertain visits are shown separately. Matale is a separate town. Reversing the journey also reverses stop order. Edit, lock, move and remove visits in My route. Departure, deadline, interest and days are under Trip settings.

## Choosing a precise start or destination

Pocket Ceylon 7.2.0 makes no device location request and uses no IP lookup. A town name selects a mapped town point. It cannot establish where you are standing.

1. In Plan a route, select **Pin start** or **Pin destination**. Zoom to the street, tap it, or pan to a known point and choose Use map centre. Arrow keys and Enter are supported on the pin map.
2. To start closer, use the map icon beside From or To. Search for your nearest town, choose a result and then use **Pin nearby**. You can also enter decimal latitude, longitude in the search field. Choose **Nearby** to browse the radius around a named result.
3. Inspect the marker and the proposed road connection. Use **Move pin** for a correction. If several approaches are shown, select the correct side or road and confirm it. The point and the road connection are separate. A road match alone cannot establish legal or walking access.
4. Choose **Use this point**. Closing the picker without confirming preserves the earlier endpoints. Previously saved device readings appear as Saved pin for compatibility. Review or replace them before setting out.

Directions links open a third-party provider only on request. Check the points included before opening or sharing them.

- The app keeps settings, named plans and bookmarks in browser storage. A new private point stays out of the automatic draft by default. Edit the route to opt in to remembering exact points. Named saves ask when private points are present and persistence was not enabled. Export defaults to excluding private pins and notes. Review trip names and any free text. Check the include option to create a full private backup. An anonymous copy with a redacted endpoint needs a new start or destination.
- Existing private origins from the previous release remain saved with their draft. Uncheck the remember option or replace the point to remove it from the automatic draft. Manage separately saved copies in My trip. Clearing site storage removes all local data. Back up first. The version 2 JSON importer remains supported. The classic Colombo bookmark still means Lotus Tower. Area bookmarks use a separate versioned list.

## Install and run from source

Open PowerShell in the extracted directory containing `package.json`. Use Node.js 22.12+ or 24 with npm. The package lock is included. Internet is needed for the initial package install unless cached.

```powershell
node --version
npm ci
npm run dev
```

Use the URL printed by Vite. To verify a production build, stop the previous process with Ctrl+C and run the following.

```powershell
npm run build
npm run preview
```

In another terminal, adapt the port to Vite's output.

```powershell
curl.exe -I http://localhost:4173/roads.bin
curl.exe -I http://localhost:4173/streets.bin
curl.exe -I http://localhost:4173/relief.bin
curl.exe -I http://localhost:4173/atlas.bin
curl.exe -I http://localhost:4173/basemap.bin
```

Serve the complete `dist` at the domain root over HTTPS. Serve binary files unchanged. Do not mark the internally compressed binary as an HTTP gzip stream unless you understand server content encoding. Keep blob workers, embedded fonts and same-origin assets available. The web build fetches local data on demand. Use the separate HTML for guaranteed offline startup. Rebuild it after source or asset changes.

```powershell
npm run connections
npm test
npm run report
npm run build
npm run offline
node tests/launcher.mjs
```

## Browser tests

After building both editions, run `python tests/destinations71.py` against the web build. Run `python tests/destinations71.py --offline --gl` for the packed edition with software WebGL. The script creates a temporary browser profile, edits the Matara example, inspects downloaded PDFs, verifies camera controls and tests desktop and phone layouts. To regenerate additional waterfall thumbnails, run `python tests/render-wonders.py --cascades --width 410 --output public/cascades`. See [the release checks](TEST-REPORT.md) for details.

Tests use a separate Python toolchain and a local Chromium browser. No Python installation is required to run or develop the frontend. For browser QA with Python 3.12, install Playwright once.

```powershell
py -3.12 -m pip install playwright
py -3.12 -m playwright install chromium ffmpeg
py -3.12 tests/zoom61.py
py -3.12 tests/zoom61.py --offline
py -3.12 tests/zoom61.py --gl --model-only
py -3.12 tests/visitor60.py
py -3.12 tests/visitor60.py --offline
py -3.12 tests/discovery50.py
py -3.12 tests/endpoints421.py --shots
py -3.12 tests/endpoints421.py --offline
py -3.12 tests/editor-layout421.py
py -3.12 tests/mouse42.py --shots
py -3.12 tests/mouse42.py --offline
py -3.12 tests/collections42.py
py -3.12 tests/smoke42.py
py -3.12 tests/browser.py
py -3.12 tests/extended.py
py -3.12 tests/layout.py
py -3.12 tests/locations.py
py -3.12 tests/location-layout.py
py -3.12 tests/journey4.py --shots
py -3.12 tests/relief41.py --desktop --shots
py -3.12 tests/relief41.py --phone --offline --shots
py -3.12 tests/relief41.py --desktop --gpu --quick
py -3.12 tests/pin41.py --shots
py -3.12 tests/cities41.py
py -3.12 tests/film41.py
py -3.12 tests/reverse4.py
py -3.12 tests/scenes4.py --shots
py -3.12 tests/record.py
```

For an installed compatible browser set `$env:CHROMIUM_EXECUTABLE` to its executable. Use `$env:ATLAS_URL = "http://127.0.0.1:5173"` while dev is running, then `py -3.12 tests/inspect4.py`. Repeat with the preview URL. Clear the variable for other tests with `Remove-Item Env:ATLAS_URL`. The journey test supports `--desktop` or `--phone`. Phone loads the local HTML with networking off. Tests use mock public coordinates, including Matara. A synthetic browser fix does not measure a phone's actual sensor.

## Data, scenes and changing the atlas

- The scripts in `src/narration.js` and `src/fieldNotes.js` match the 21 tracks in `public/audio`. Keep the destination mappings, text and recordings together. `src/atlas/districtPicks.json` and `src/atlas/districts.js` control the district recommendations and introductions.
- `src/atlas/zoom.js` ranks nearby sights and places labels at the current scale. `src/atlas/guidePdf.js` lays out the guide. `src/atlas/pdfFile.js` writes the PDF including its text layer and web links.

- [New and updated records](reports/ADDITIONS.csv) lists sources, changes and short English guides. `tools/additions42.json` contains the 4.2 changes and `tools/additions42.py` applies them once or validates an existing updated inventory. It requires the 4.1 base IDs. `src/atlas/picks.json` contains the ordered Highlights IDs. `src/atlas/discovery.js` supplies the same filters to Explore and the route planner.
- `src/atlas/endpoints.js` resolves typed names and updates both directions in one edit. `Planner.jsx` keeps unfinished searches separate from the selected trip. Only the new route can supply arrival estimates after an edit.
- `src/world/input.js` owns pointer capture, click suppression, wheel normalization and pinch gestures for the four map renderers. Adjust the movement thresholds there. Set camera scale and orientation in the corresponding renderer.

- `src/atlas/raised.js` creates the raised island, nearby illustrated scenery and route overlay references. `Relief.jsx` manages rendering, camera, hand gestures, the vehicle and label placement. `src/atelier.css` contains the planner styles. `public/atlas.bin` is the pre-built surface. Regenerate it from `public/basemap.bin` and `public/relief.bin` with `py -3.12 tools/atlas-mesh.py` after installing numpy, scipy and Shapely 2. Only this optional regeneration step requires those Python packages.
- The raised map simplifies the display polyline for the current scale. Driving and walking estimates still come from the original routing graph. Elevation is exaggerated for readability. The local models are illustrations. A route line is a planning aid, not live turn-by-turn guidance.


- The production graph is local and ready for arbitrary supported pairs. `src/atlas/service.js` runs `graph.js` in a worker. `MapView.jsx` draws the vector map. Geographic x and y are longitude and latitude multiplied by 100,000. Island coordinates are independent model units.
- Named destinations use road vertices or explicit entrances. Private pins can use projected partial edges and alternate matches. Candidate projection filters by travel leg and actual network travel is compared. The committed trip is rerouted in full. This is an estimate, with no live traffic, transit, closures, ferry scheduling, fee or weather service. Check entrances and permitted access locally.
- `plans.js` supplies scheduling, budgets, redaction and import. `state.js` owns history, drafts, saved plans and revision checks. `Journey.jsx` owns comparison and discovery. `Scene.jsx` uses retained models or local mesh generation. `registry.json` maps each area and sight to its assets. `reports/scenes.json` stores full camera, bounds, source and anchor metadata. The geometry is an illustration. A 3D pin for a service or personal starting point represents context only.
- Update `src/atlas/data.json`, `towns.json`, aliases, guide copy and source records without reusing IDs. [Graph and data rebuild instructions](tools/README.md) cover the optional Geofabrik and district inputs. Regenerate road matches after catalogue changes. `npm run sample` generates reference points. Run `tools/compare.py` with the matching raw inputs before refreshing the report.
- Prebuilt assets are included. Run `npm run scenes` to regenerate the registry and validate meshes using the current recipes. Regenerating relief, roads or thumbnails is optional. For full regeneration from the project root, set `$Data` to a directory with the matching `lk.pbf`, `districts.json` and `roads.nd` from the optional graph process. The terrain importer downloads source elevation PNGs, independently of the app.

```powershell
$Data = "C:\Travel\atlas-inputs"
$env:PYTHONUTF8 = "1"
py -3.12 -m pip install numpy scipy pillow osmium "shapely>=2"
py -3.12 tools/additions42.py
py -3.12 tools/relief.py "$Data\terrain"
py -3.12 tools/neighbourhoods.py "$Data\sri-lanka-261225.osm.pbf"
py -3.12 tools/island-coast.py "$Data\districts.json"
py -3.12 tools/atlas-mesh.py
node scripts/bake-towns.mjs
npm run connections
npm run scenes -- --render
py -3.12 tools/cards.py
npm run sample
py -3.12 tools/compare.py "$Data"
npm run report
npm test
npm run build
npm run offline
```

The standalone packer uses catalogue, registry and studio manifests, checks the required resources and writes the asset hashes into `reports/offline-hashes.json`. A missing asset is a build error. For failed loads, retry the map, check static paths, permit Web Workers and open the browser console. Keep the ZIP's supplied HTML if you only need to use the app.

