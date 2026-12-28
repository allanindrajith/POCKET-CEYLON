# Ceylon Wonders

### Destinations and Wonders

The filtered Destinations gallery can display a close-up using the same model builders. A separate viewer owns its camera, controls, animation clock and WebGL resources. The planner stores a place ID. The Wonders gallery retains its own selection, collections and comparisons. The additional procedural cascades appear under Destinations. A photo switch is available when a credited image is linked.

### Wildlife, falls and speech in 7.2

**Natural rhythm** alternates between stationary gestures. Choose an individual action to override the sequence, **Rest** to settle or Pause to hold a pose. `behaviour.js` keeps the outgoing gesture’s clock running through a short blend. The adult and calf have independent timing. The body and foot contacts are anchored. The local variations for swimming, browsing, sniffing and displaying use the same controls in both galleries.

**Flow** adjusts the falling sheets and the foam at the foot of each drop. `rapids.js` accumulates the flow time as the setting changes. `grove.js` adds layers of canopy to selected habitats. The procedural scene scales and simulated water are illustrative.

**Audio guide** starts the spoken guide. The speaker starts ambient sound. Switching between these stops the previous sound. The English scripts, linked destinations and device-voice fallback live in `src/fieldNotes.js` and `src/AudioGuide.jsx`. Narration starts only on request.

### A first look

Open **Wonders** after **My trip**. On a phone open the menu first. The landing view is Sri Pada at dawn. **Watch the sunrise** takes about 25 seconds. The track, lamps, changing light and triangular shadow illustrate the experience. The time slider is independent of the rest of the atlas. Drag the scene to leave the guided camera immediately.

Choose **Elephants**, then try **Calf** and **Drink**. **Explore the animal** opens the field notes. **Where to observe** separates wild habitats from managed care. Zoo links open independent habitat illustrations. Check current collections with the facility.

Try **Waterfalls → District → Badulla**. Choose Dunhinda or Diyaluma, explore the three camera positions and adjust the simulated flow. **Compare** two cards to see differences. Use **Back to gallery** to return to the same results. The walking previews follow model paths for 25 seconds. Check access and wayfinding locally.

### Interaction

| Action | Mouse or keyboard | Phone |
| --- | --- | --- |
| Rotate and tilt | Left drag, including from a numbered marker, or use arrows with the model focused | Tap Interact and drag with one finger |
| Pan | Shift plus left drag, right drag or Shift plus arrows | Move two fingers together |
| Zoom | Wheel over model, + or − | Pinch or use + and − |
| Reset camera | R or the curved arrow | Curved arrow |
| Pause or play | Space when canvas has focus, or play button | Play button |
| Leave full screen | Escape or collapse button | Collapse button |
| Return to page scrolling | Scroll outside the scene | Scroll page button |

Use the leaf control to reduce rendering cost. Sound starts off. Tap the speaker to listen to synthetic water, wind or surf. It stops on leaving a scene. The camera button downloads the current view as a landscape or portrait JPEG, without the controls. The image stays on the device. With WebGL unavailable, use the three annotated gallery views and the field notes, then choose **Retry 3D** if graphics support becomes available.

### Data and isolation

There are 48 places, including one independent walk, and 12 species. A calf belongs to the elephant scene. A scene can appear in several categories. The **Marine life** filter is part of the wildlife catalogue. **Elephants** also shows two parks with documented wild elephants. All scenes are illustrated reconstructions. Estimated visit times come from the 6.1 atlas. Unknown or changing conditions have no live status. English, Sinhala and Tamil names are searchable. Longer descriptions, nature notes and external source material use English.

The app reads public catalogue fields in `src/wonders/catalog.js`. The rest of the Wonders renderer has its own cameras, animations, mesh constructors, scoped controls and local state. Its only persistent keys are `pc-wonders-v1:stars` and `pc-wonders-v1:last`. A temporary session list works if browser storage fails. The atlas history manager owns navigation. Use Back to return to the route, road map or place model. Returning to an island narration keeps it paused until the visitor explicitly resumes.

Direct links include `#wonders`, `#wonders/sri-pada`, `#wonders/elephant`, `#wonders/dunhinda` and `#wonders/pekoe-trail`. The core experience runs offline. External reference links need a connection.

### Author another scene

1. Add a unique row to the field catalogue in `src/wonders/catalog.js`. The fields are slug, read-only reference, group number, English name, Sinhala name, Tamil name, summary and two field notes. Reuse an atlas key solely as a geographic reference, or supply an independent district and authoritative source for an entry with reference `-`. Species use an account or taxon identifier. Review the search terms, district, classification, habitat, visit estimate, relationships and sources. Keep Little Adam’s Peak distinct from Sri Pada.
2. Build original local geometry and motion in the appropriate scene module. These are the assets for the live viewer. For a new cascade add an entry to `falls` in `highlands.js`. For another landscape, register the slug in its collection in `land.js` and supply an individual layout. For a new animal, extend `species` and create its own rig in `animals.js`. Each constructor receives its own studio. Set `s.frames` with target x/y/z, distance, azimuth and elevation in radians, plus numeric `s.marks` matching each note. A walk supplies `s.guide(f)` over the interval 0 to 1. Register local motion callbacks with `s.animate` and include a smaller geometry budget when `s.eco` is true. No changes to the atlas graph, map or player are required.
3. With dependencies installed, run `node scripts/wonders.mjs --paths-only`. To generate three views of one model use `python tests/render-wonders.py --output public/wonders your-slug`, replacing the last argument with the actual slug. This local QA utility needs Python Playwright, Chromium and WebGL 2. It launches Vite on loopback and closes it afterwards. Omitting the slug renders the full set. Inspect front, side and reverse, as well as presets, extent and animation in the app.
4. Update credits, source review date and collection count assertions as appropriate. Run `node scripts/wonders.mjs` to write the asset and credit manifests. Run `npm test`, `npm run build`, `npm run offline` and `node tests/launcher.mjs`. The packer rejects missing assets, a stale path manifest and incomplete hashes. See TEST-REPORT.md for browser checks.

