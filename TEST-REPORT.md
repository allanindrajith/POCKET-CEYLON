# Pocket Ceylon 7.2.0 release checks

Tested with Node 24, npm, Python Playwright and Chromium 158 on Linux. The browser checks use local data. WebGL ran with ANGLE SwiftShader. The phone viewports emulate mobile touch. The results do not measure frame rate on a specific phone or laptop.

## Results

| Check | Observed result |
| --- | --- |
| Automated tests | 86 passed. These include the offline graph, destination changes, photo references, audio IDs, action transitions and flow changes. |
| Wildlife | 450 pose samples across all 12 species. Each scene had movement, every sampled transform was finite and no animal root moved horizontally. The tracked paw and foot matrices stayed fixed, including those of both elephants. |
| Rendering | Reviewed the 22 main nature and habitat previews and 114 additional waterfall views. Re-rendered all 12 wildlife previews in three views after final shape changes. |
| Audio | Chromium loaded all 21 local MP3s in both builds, totaling about 239 seconds. Playback, pause, resume, replay, seeking, speed, text, Escape and switching between subjects were tested at 1500 × 900 and 390 × 844. A missing file showed text and could be retried. Voice selection was tested with a simulated speech service. Installed voices vary by device. |
| Discovery | Checked Wildlife and Waterfalls, the calf and pool views, manual Drink and Strong flow, mouse rotation, zoom, the photo switch, an extra waterfall, Back and unchanged trip data. Checked the static fallback with WebGL disabled. |
| Wonders | Verified scrolling back to a filtered list, the Badulla filter, comparison, saved items, viewing a park, the walking section, invalid slugs, power saving, interrupted pointer input, lost WebGL context and cleanup. |
| Route and guide | Switching Matara to Jaffna over to Colombo produced a direct estimate of 166.1 km and 171.2 km with four coastal stops. Confirmed Undo, restore and direct route. The photo PDF contained six visits with six map links. Photo replacement and removal worked without storing the visitor’s photo in local storage. |
| Leaving Wonders | The previous route, labels, timeline, 3D camera, Bentota selection, 10 km road scale and PDF content were preserved. Checked pausing and resuming the island story. |
| Offline package | 708 hashed resources. The loopback launcher served the offline HTML byte for byte and excluded the source files. |

## Reproduce the checks

Use an installed Chromium through the CHROMIUM_EXECUTABLE environment variable or install the Chromium browser for Python Playwright. Run from the project folder.

```sh
npm ci
npm test
npm run build
npm run offline
node tests/launcher.mjs
python tests/anchors72.py
python tests/wildlife72.py
python tests/wildlife72.py --offline
python tests/destinations71.py
python tests/destinations71.py --offline --gl
python tests/zoom61.py --offline
python tests/wonders7.py --route
python tests/wonders7.py --fallback --overview --phone
python tests/wonders-input.py
python tests/visitor60.py
python tests/browser.py
```

Use `python tests/render-wonders.py --audit` to inspect geometry on a machine with WebGL. For generated waterfall variants, `python tests/render-wonders.py --cascades --width 480` writes the previews to `reports/render/`. See [Wonders](WONDERS.md) and [the stored results](reports/checks). The 7.1 folder entries refer to the previous version.

## Limitations

These are artistic 3D interpretations. WebGL is needed for live movement. Flow and wildlife behaviours are simulations. The MP3s are English AI narration. Text and optional local speech are provided for other supported entries. Route estimates use the supplied road snapshot. Live traffic and the current conditions at a site are outside the app.

The offline HTML contains the map, models, imagery, voices and fonts. A Vite size warning is expected for this build. On a memory-constrained device use the hosted production build.
